"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AppUser, Settings } from "@/lib/types";
import AgreementModal from "@/components/agreement-modal";

const PAGE_SIZE = 60;

function sortByCode(users: AppUser[]) {
  return [...users].sort((a, b) => a.code.localeCompare(b.code));
}

export default function DashboardClient({
  initialUsers,
  initialSettings,
}: {
  initialUsers: AppUser[];
  initialSettings: Settings;
}) {
  const [users, setUsers] = useState<AppUser[]>(initialUsers);
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [page, setPage] = useState(0);

  // Realtime: tile flips, admin CRUD, and the agreement overlay toggle.
  // On every (re)SUBSCRIBED we refetch a full snapshot so events missed
  // during a websocket drop are healed automatically.
  useEffect(() => {
    const supabase = createClient();

    const resync = () => {
      supabase
        .from("users")
        .select("*")
        .order("code")
        .then(({ data }) => {
          if (data) setUsers(data as AppUser[]);
        });
      supabase
        .from("settings")
        .select("*")
        .eq("id", 1)
        .single()
        .then(({ data }) => {
          if (data) setSettings(data as Settings);
        });
    };

    const channel = supabase
      .channel("dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        (payload) => {
          setUsers((prev) => {
            if (payload.eventType === "INSERT")
              return sortByCode([...prev, payload.new as AppUser]);
            if (payload.eventType === "UPDATE")
              return prev.map((u) =>
                u.id === (payload.new as AppUser).id
                  ? (payload.new as AppUser)
                  : u
              );
            return prev.filter(
              (u) => u.id !== (payload.old as { id: string }).id
            );
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "settings" },
        (payload) => {
          setSettings(payload.new as Settings);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") resync();
      });

    // Belt-and-braces snapshot for an all-day display.
    const fallback = setInterval(resync, 60_000);

    return () => {
      clearInterval(fallback);
      void supabase.removeChannel(channel);
    };
  }, []);

  // Slideshow timer — depends only on totalPages so realtime updates never
  // reset or interrupt the paging rhythm.
  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  useEffect(() => {
    if (totalPages <= 1) return;
    const t = setInterval(
      () => setPage((p) => (p + 1) % totalPages),
      5000
    );
    return () => clearInterval(t);
  }, [totalPages]);

  const safePage = Math.min(page, totalPages - 1);
  const visible = users.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );
  const submittedCount = users.filter((u) => u.submitted).length;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <div
        className="grid h-full w-full gap-[0.6vw] p-[0.8vw] pb-[2.2vw]"
        style={{
          gridTemplateColumns: "repeat(15, minmax(0, 1fr))",
          gridTemplateRows: "repeat(4, minmax(0, 1fr))",
        }}
      >
        {visible.map((u) => (
          <div
            key={u.id}
            className={`tile ${u.submitted ? "tile-green" : "tile-red"}`}
          >
            <span className="tile-name">{u.name}</span>
          </div>
        ))}
      </div>

      {/* Footer: progress + page dots */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-[1vw] pb-[0.4vw] text-[1vw] font-semibold text-white/70">
        <span>
          {submittedCount} / {users.length} submitted
        </span>
        <div className="flex gap-[0.4vw]">
          {Array.from({ length: totalPages }, (_, i) => (
            <span
              key={i}
              className={`h-[0.5vw] w-[0.5vw] rounded-full ${
                i === safePage ? "bg-white" : "bg-white/30"
              }`}
            />
          ))}
        </div>
      </div>

      {settings.show_agreement && (
        <AgreementModal text={settings.agreement_text} />
      )}
    </div>
  );
}
