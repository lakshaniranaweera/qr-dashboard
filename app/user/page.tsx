"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Step =
  | { kind: "code" }
  | { kind: "agreement"; code: string; name: string; text: string }
  | { kind: "done"; name: string }
  | { kind: "already"; name: string };

export default function UserPage() {
  const supabase = useMemo(() => createClient(), []);
  const [step, setStep] = useState<Step>({ kind: "code" });
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookupCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const code = codeInput.trim().padStart(3, "0");
    if (!/^\d{3}$/.test(code)) {
      setError("Please enter your 3-digit code.");
      return;
    }
    setLoading(true);
    const [userRes, settingsRes] = await Promise.all([
      supabase
        .from("users")
        .select("name, submitted")
        .eq("code", code)
        .maybeSingle(),
      supabase.from("settings").select("agreement_text").eq("id", 1).single(),
    ]);
    setLoading(false);
    if (userRes.error || settingsRes.error) {
      setError("Something went wrong. Please try again.");
      return;
    }
    if (!userRes.data) {
      setError("Code not found — please check your card.");
      return;
    }
    if (userRes.data.submitted) {
      setStep({ kind: "already", name: userRes.data.name });
      return;
    }
    setStep({
      kind: "agreement",
      code,
      name: userRes.data.name,
      text: settingsRes.data.agreement_text,
    });
  }

  async function submitAgreement() {
    if (step.kind !== "agreement") return;
    setError(null);
    setLoading(true);
    const { data, error } = await supabase.rpc("submit_agreement", {
      p_code: step.code,
    });
    setLoading(false);
    if (error) {
      setError("Something went wrong. Please try again.");
      return;
    }
    const result = data as { status: string; name?: string };
    if (result.status === "ok") {
      setStep({ kind: "done", name: result.name ?? step.name });
    } else if (result.status === "already_submitted") {
      setStep({ kind: "already", name: result.name ?? step.name });
    } else {
      setError("Code not found — please check your card.");
      setStep({ kind: "code" });
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-100 p-4 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg dark:bg-zinc-900">
        {step.kind === "code" && (
          <form onSubmit={lookupCode} className="space-y-4">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Enter your code
            </h1>
            <p className="text-sm text-zinc-500">
              Type the 3-digit code from your card (e.g. 001).
            </p>
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              autoFocus
              value={codeInput}
              onChange={(e) =>
                setCodeInput(e.target.value.replace(/\D/g, ""))
              }
              placeholder="001"
              className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-center font-mono text-3xl tracking-[0.5em] text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading || codeInput.length === 0}
              className="w-full rounded-lg bg-blue-600 py-3 text-lg font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Checking..." : "Continue"}
            </button>
          </form>
        )}

        {step.kind === "agreement" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Hello, {step.name}
            </h1>
            <p className="text-sm text-zinc-500">
              Please read the agreement below and submit.
            </p>
            <div className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {step.text}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              onClick={submitAgreement}
              disabled={loading}
              className="w-full rounded-lg bg-green-600 py-3 text-lg font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Submitting..." : "I Agree — Submit"}
            </button>
          </div>
        )}

        {step.kind === "done" && (
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-4xl dark:bg-green-950">
              ✓
            </div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Thank you, {step.name}!
            </h1>
            <p className="text-zinc-500">Your agreement has been recorded.</p>
          </div>
        )}

        {step.kind === "already" && (
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-4xl dark:bg-green-950">
              ✓
            </div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Already submitted
            </h1>
            <p className="text-zinc-500">
              Thank you, {step.name} — your agreement was already recorded.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
