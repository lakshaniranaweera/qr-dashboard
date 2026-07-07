-- Run this whole file in the Supabase SQL Editor.
-- Then manually: Authentication -> Users -> Add user (email + password, auto-confirm)
-- to create the single admin account.

-- ===== Tables =====
create table public.users (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         text not null,
  submitted    boolean not null default false,
  submitted_at timestamptz
);

create table public.settings (
  id             int primary key default 1 check (id = 1),  -- enforced single row
  agreement_text text not null default 'Agreement text goes here.',
  show_agreement boolean not null default false,
  updated_at     timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- ===== Sequential code assignment (001, 002, ...) =====
-- Codes are never reused after a delete, so a printed code can't point at
-- someone else later.
create sequence public.user_code_seq start 1;

create or replace function public.assign_code() returns trigger
language plpgsql as $$
begin
  new.code := lpad(nextval('public.user_code_seq')::text, 3, '0');
  return new;
end $$;

create trigger trg_assign_code
  before insert on public.users
  for each row when (new.code is null or new.code = '')
  execute function public.assign_code();

-- ===== RLS =====
alter table public.users enable row level security;
alter table public.settings enable row level security;

-- Public read: dashboard + code lookup need name/submitted; user page needs agreement text
create policy "public read users"    on public.users    for select using (true);
create policy "public read settings" on public.settings for select using (true);

-- Only the authenticated admin can mutate
create policy "admin insert users" on public.users for insert to authenticated with check (true);
create policy "admin update users" on public.users for update to authenticated using (true);
create policy "admin delete users" on public.users for delete to authenticated using (true);
create policy "admin update settings" on public.settings for update to authenticated using (true);

-- ===== Anonymous submission via SECURITY DEFINER RPC =====
-- Deliberately NO anon UPDATE policy on users. The only write an anonymous
-- visitor can perform is flipping their own row to submitted=true via this
-- idempotent function.
create or replace function public.submit_agreement(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
begin
  select * into v_user from public.users where code = p_code;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_user.submitted then
    return jsonb_build_object('status', 'already_submitted', 'name', v_user.name);
  end if;
  update public.users set submitted = true, submitted_at = now() where id = v_user.id;
  return jsonb_build_object('status', 'ok', 'name', v_user.name);
end $$;

revoke all on function public.submit_agreement(text) from public;
grant execute on function public.submit_agreement(text) to anon, authenticated;

-- ===== Realtime publication =====
alter publication supabase_realtime add table public.users;
alter publication supabase_realtime add table public.settings;

-- ===== Optional: seed test users for local verification =====
-- insert into public.users (name, code)
--   select 'Person ' || i, '' from generate_series(1, 130) i;
