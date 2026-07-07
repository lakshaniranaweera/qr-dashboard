import { createClient } from "@/lib/supabase/server";
import type { AppUser, Settings } from "@/lib/types";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const [{ data: users }, { data: settings }] = await Promise.all([
    supabase.from("users").select("*").order("code"),
    supabase.from("settings").select("*").eq("id", 1).single(),
  ]);

  return (
    <DashboardClient
      initialUsers={(users ?? []) as AppUser[]}
      initialSettings={
        (settings as Settings) ?? {
          id: 1,
          agreement_text: "",
          show_agreement: false,
          updated_at: "",
        }
      }
    />
  );
}
