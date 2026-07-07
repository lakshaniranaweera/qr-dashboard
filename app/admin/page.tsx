"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AppUser, Settings } from "@/lib/types";

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [agreementDraft, setAgreementDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [usersRes, settingsRes] = await Promise.all([
        supabase.from("users").select("*").order("code"),
        supabase.from("settings").select("*").eq("id", 1).single(),
      ]);
      if (cancelled) return;
      if (usersRes.error || settingsRes.error) {
        setError(usersRes.error?.message ?? settingsRes.error?.message ?? null);
        return;
      }
      setUsers(usersRes.data as AppUser[]);
      setSettings(settingsRes.data as Settings);
      setAgreementDraft((settingsRes.data as Settings).agreement_text);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setError(null);
    // code: '' lets the DB trigger assign the next sequential code
    const { data, error } = await supabase
      .from("users")
      .insert({ name, code: "" })
      .select()
      .single();
    if (error) {
      setError(error.message);
      return;
    }
    setUsers((prev) =>
      [...prev, data as AppUser].sort((a, b) => a.code.localeCompare(b.code))
    );
    setNewName("");
  }

  async function saveEdit(id: string) {
    const name = editName.trim();
    if (!name) return;
    const { error } = await supabase.from("users").update({ name }).eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, name } : u)));
    setEditingId(null);
  }

  async function deleteUser(user: AppUser) {
    if (!confirm(`Delete ${user.name} (code ${user.code})?`)) return;
    const { error } = await supabase.from("users").delete().eq("id", user.id);
    if (error) {
      setError(error.message);
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
  }

  async function toggleSubmitted(user: AppUser) {
    const submitted = !user.submitted;
    const { error } = await supabase
      .from("users")
      .update({ submitted, submitted_at: submitted ? new Date().toISOString() : null })
      .eq("id", user.id);
    if (error) {
      setError(error.message);
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, submitted } : u))
    );
  }

  async function saveAgreement() {
    setSaving(true);
    const { error } = await supabase
      .from("settings")
      .update({ agreement_text: agreementDraft, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSettings((s) => (s ? { ...s, agreement_text: agreementDraft } : s));
  }

  async function toggleShowAgreement() {
    if (!settings) return;
    const show_agreement = !settings.show_agreement;
    setSettings({ ...settings, show_agreement }); // optimistic
    const { error } = await supabase
      .from("settings")
      .update({ show_agreement, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      setSettings({ ...settings }); // revert
      setError(error.message);
    }
  }

  const submittedCount = users.filter((u) => u.submitted).length;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {error && (
        <div className="rounded-lg bg-red-100 px-4 py-2 text-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Show Agreement toggle */}
      <section className="rounded-xl bg-white p-6 shadow dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Dashboard Agreement Overlay
            </h2>
            <p className="text-sm text-zinc-500">
              Shows the agreement on the LED wall in front of the slideshow.
            </p>
          </div>
          <button
            onClick={toggleShowAgreement}
            disabled={!settings}
            className={`rounded-lg px-6 py-3 text-lg font-semibold text-white transition-colors disabled:opacity-50 ${
              settings?.show_agreement
                ? "bg-red-600 hover:bg-red-700"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {settings?.show_agreement ? "Hide Agreement" : "Show Agreement"}
          </button>
        </div>
      </section>

      {/* Agreement editor */}
      <section className="rounded-xl bg-white p-6 shadow dark:bg-zinc-900">
        <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Agreement Text
        </h2>
        <textarea
          value={agreementDraft}
          onChange={(e) => setAgreementDraft(e.target.value)}
          rows={8}
          className="w-full rounded-lg border border-zinc-300 p-3 text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
        />
        <button
          onClick={saveAgreement}
          disabled={saving || !settings || agreementDraft === settings.agreement_text}
          className="mt-3 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save agreement"}
        </button>
      </section>

      {/* Users */}
      <section className="rounded-xl bg-white p-6 shadow dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Users
          </h2>
          <span className="text-sm text-zinc-500">
            {submittedCount} / {users.length} submitted
          </span>
        </div>

        <form onSubmit={addUser} className="mb-4 flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New user name"
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700"
          >
            Add
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-zinc-100 dark:border-zinc-800/50"
                >
                  <td className="py-2 pr-4 font-mono font-semibold text-zinc-900 dark:text-zinc-50">
                    {user.code}
                  </td>
                  <td className="py-2 pr-4 text-zinc-900 dark:text-zinc-50">
                    {editingId === user.id ? (
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(user.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        autoFocus
                        className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
                      />
                    ) : (
                      user.name
                    )}
                  </td>
                  <td className="py-2 pr-4">
                    <button
                      onClick={() => toggleSubmitted(user)}
                      title="Click to toggle"
                      className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                        user.submitted
                          ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                          : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                      }`}
                    >
                      {user.submitted ? "Submitted" : "Pending"}
                    </button>
                  </td>
                  <td className="py-2">
                    {editingId === user.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(user.id)}
                          className="text-blue-600 hover:underline"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-zinc-500 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingId(user.id);
                            setEditName(user.name);
                          }}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteUser(user)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-zinc-400">
                    No users yet — add one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
