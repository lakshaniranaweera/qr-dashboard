# Event Agreement Tracker

A real-time agreement submission system with a live LED-wall dashboard. Perfect for events where attendees need to submit agreements via code cards, and organizers need to see live status on a big display.

## What It Does

Three surfaces work together:

- **User Page** (`/user`) — Attendees enter their 3-digit code and submit an agreement. Mobile-friendly.
- **Admin Panel** (`/admin`) — Organizers manage users, edit the agreement text, and toggle the agreement modal on the LED wall display.
- **LED Wall Dashboard** (`/dashboard`) — A full-screen display showing all attendees' names in color-coded tiles: **red** = pending, **green** = submitted. Auto-rotates through pages every 5 seconds. Updates live as users submit.

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4, TypeScript
- **Backend:** Supabase (PostgreSQL + Auth)
- **Realtime:** Supabase Realtime (WebSocket for instant updates)
- **Deployment:** Any Node.js host (Vercel, Railway, etc.)

## Features

✅ **Real-time Updates** — Tiles flip red→green instantly when users submit  
✅ **Live Dashboard Overlay** — Agreement modal appears on the wall without interrupting the slideshow  
✅ **Automatic Code Assignment** — Admin adds a user; the system assigns `001`, `002`, etc. automatically  
✅ **Responsive Layout** — Dashboard adapts to any wide screen (tested at 4:1 aspect ratio)  
✅ **Offline Recovery** — If the dashboard loses connection, it auto-heals by re-fetching state  
✅ **Admin-Controlled Content** — Organizers can edit the agreement text live  

## Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd qr-dashboard
npm install
```

### 2. Set Up Supabase

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Copy the **Project URL** and **Publishable Key** (from Project Settings → API)
3. Fill in `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

### 3. Run the Schema

1. Open your Supabase project → **SQL Editor**
2. Create a new query and paste the entire contents of `supabase/schema.sql`
3. Run it (▶ button)
4. Verify in **Database → Replication** that both `users` and `settings` tables are listed under `supabase_realtime`

### 4. Create Admin Account

1. In Supabase → **Authentication → Users** → **Add user**
2. Enter email and password, check **Auto confirm user**
3. This is your login for `/admin`

### 5. Run Locally

```bash
npm run dev
```

Open:
- http://localhost:3000 — home page with links
- http://localhost:3000/admin — admin login (use the email/password from step 4)
- http://localhost:3000/user — attendee submission page
- http://localhost:3000/dashboard — the LED wall display

## How to Use

### For Event Organizers (Admin)

1. **Add Users:** Go to `/admin`, sign in, and add attendee names in the form. Each gets a unique 3-digit code.
2. **Print Code Cards:** Show the attendees their codes (e.g., `001`, `002`, etc.)
3. **Edit Agreement:** Update the text in the agreement textarea and click **Save agreement**
4. **Show on Wall:** When ready, click the prominent **Show Agreement** button. The agreement modal will appear on the dashboard in real-time. Click again to hide it.
5. **Monitor Status:** Watch the green/red tile count at the bottom of the dashboard.

### For Attendees (User Page)

1. **Enter Code:** Go to `/user` on a mobile device or kiosk
2. **Read Agreement:** Your name and the agreement text will appear
3. **Submit:** Click **I Agree — Submit**
4. **Confirmation:** You'll see a checkmark confirming submission

### Monitoring (Dashboard)

1. Open `/dashboard` on the LED wall display or a large monitor
2. The grid shows 60 names at a time
3. **Red tile** = hasn't submitted yet
4. **Green tile** = submitted
5. Every 5 seconds, the page auto-advances (if you have 100+ users)
6. **Submitted count** appears in the bottom-left corner
7. When admin clicks **Show Agreement**, a modal overlays the dashboard; the slideshow keeps running behind it

## File Structure

```
app/
  login/page.tsx              # Admin login
  admin/
    layout.tsx                # Auth guard for /admin routes
    page.tsx                  # Admin dashboard (CRUD users, edit agreement, toggle modal)
    sign-out-button.tsx       # Sign out button component
  user/page.tsx               # Attendee submission page (2-step flow)
  dashboard/
    page.tsx                  # Server-side initial fetch
    dashboard-client.tsx      # Client-side grid, slideshow, realtime
  page.tsx                    # Home page with links
  layout.tsx                  # Root layout
  globals.css                 # Tailwind + dashboard tile styles

lib/
  types.ts                    # TypeScript types (AppUser, Settings)
  supabase/
    client.ts                 # Browser Supabase client
    server.ts                 # Server Supabase client (SSR)

components/
  agreement-modal.tsx         # Modal overlay for dashboard

supabase/
  schema.sql                  # Database schema (tables, RLS, realtime setup)

.env.local                    # Env vars (gitignored)
```

## Database Schema

### `users` table

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key |
| `code` | text | Unique 3-digit code (auto-assigned: 001, 002, ...) |
| `name` | text | Attendee name |
| `submitted` | boolean | Has the attendee submitted? |
| `submitted_at` | timestamptz | When they submitted (null if pending) |

### `settings` table

| Column | Type | Notes |
|---|---|---|
| `id` | int | Always 1 (single-row table) |
| `agreement_text` | text | The agreement content (admin-editable) |
| `show_agreement` | boolean | Should the modal appear on the dashboard? |
| `updated_at` | timestamptz | Last update timestamp |

## Security

- **Admin Page:** Protected by Supabase Auth (email/password login)
- **User Submissions:** Anonymous, code-based (codes are not secrets — they're like lottery tickets handed out)
- **Database Access:** RLS (Row-Level Security) ensures:
  - Public can only read user names and status
  - Only authenticated admins can add/edit/delete users
  - Anonymous users can only submit via a safe database function
  - No data exposed that shouldn't be

## Testing the System

### With Test Data

1. In Supabase → **SQL Editor**, run this:
   ```sql
   insert into public.users (name, code)
     select 'Test User ' || i, '' from generate_series(1, 130) i;
   ```
   This creates 130 test users with auto-assigned codes (3 pages worth for the dashboard).

2. Open `/dashboard` and `/user` in two browser windows
3. In `/user`, enter code `001` and submit → watch the tile flip green on the dashboard

### Checking Real-time Delivery

If tiles aren't updating live on the dashboard:

1. In Supabase → **Database → Replication**
2. Check that `users` and `settings` are listed under `supabase_realtime`
3. If they're missing, add them (click the toggle next to each table)

## Troubleshooting

### Dashboard page is blank or shows an error

- Check `.env.local` has the correct `NEXT_PUBLIC_SUPABASE_URL` and key
- Run `npm run dev` and check the terminal for errors
- Open browser console (F12) and look for network errors to Supabase

### Tiles don't update when I submit an agreement

- Confirm the schema SQL ran without errors (check Supabase **SQL Editor** logs)
- Verify `users` and `settings` are in Supabase → **Database → Replication**
- Check browser console (F12) for WebSocket errors

### Admin login won't work

- Confirm the user exists in Supabase → **Authentication → Users**
- Check it's marked **Auto confirmed** (no email verification required)
- Clear browser cookies and try again

### `npm run dev` fails to start

- Ensure Node.js 18+ is installed: `node --version`
- Delete `node_modules` and `.next`, then re-run `npm install && npm run dev`

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import the repo into Vercel
3. Add env vars: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy

### Other Platforms (Railway, Render, etc.)

1. Build: `npm run build`
2. Start: `npm start`
3. Set env vars as above

## Notes for Event Day

- **Keep the dashboard tab open** — don't close it or put the computer to sleep
- **Use fullscreen mode** (F11) on the LED wall display for best visuals
- **Test with a few real attendees** before going live with all 500+
- **Have a backup kiosk** with `/user` in case the primary one disconnects

## Contributing

This is a one-off event tool — if you find bugs or have improvements, feel free to file an issue or PR.

## License

MIT

---

**Questions?** Check the browser console (F12) for errors, or review `supabase/schema.sql` to understand the data model.
