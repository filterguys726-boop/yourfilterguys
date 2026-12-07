"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const inputStyle = "focus-ring block min-h-11 w-full rounded-md border border-[#667d96] bg-[#101d30] px-3 py-2 text-base text-white placeholder:text-[#acbdd0]";

export function PartRequestForm() {
  const [notice, setNotice] = useState<{ message: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/part-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data))
      });
      const result = await response.json() as { message?: string };
      setNotice({ ok: response.ok, message: result.message ?? "Please try again." });
      if (response.ok) form.reset();
    } catch {
      setNotice({ ok: false, message: "We couldn’t connect. Please try again or contact us directly." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[800px] px-4 py-6 sm:px-8">
      <h2 id="request-a-part" className="text-2xl font-black tracking-tight">REQUEST A PART</h2>
      <p className="mt-2 text-sm text-slate-200">Tell us what you need and how to reach you.</p>
      <form method="post" action="/api/part-requests" className="mt-4 grid gap-3" onSubmit={submit}>
        <label className="grid gap-1.5 text-sm font-bold">
          Email or phone number
          <input name="contact" type="text" autoCapitalize="none" spellCheck={false} className={inputStyle} placeholder="Enter either one" maxLength={254} required />
        </label>
        <label className="block text-sm font-bold">
          Full VIN <span className="font-normal text-slate-300">(optional)</span>
          <input name="vin" type="text" autoCapitalize="characters" spellCheck={false} className={inputStyle + " mt-1.5"} placeholder="17-character VIN" maxLength={17} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold">
          What part are you looking for?
          <textarea name="part" rows={2} className={inputStyle} placeholder="Example: Detroit DD15 water pump" minLength={2} maxLength={1000} required />
        </label>
        <div hidden aria-hidden="true">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <button type="submit" disabled={busy} className="focus-ring min-h-11 justify-self-start rounded-md bg-[#f5bf36] px-4 text-sm font-black text-[#0b1220] hover:bg-amber-300 disabled:opacity-70">
          {busy ? "Sending…" : "Send Part Request"}
        </button>
        <p className="text-xs text-slate-300">We’ll use your details to reply to this request. <Link href="/privacy" className="underline">Privacy policy</Link></p>
        {notice && (
          <p role={notice.ok ? "status" : "alert"} className={"text-sm " + (notice.ok ? "text-green-200" : "text-amber-200")}>
            {notice.message} {!notice.ok && <Link className="underline" href="/contact">Contact us</Link>}
          </p>
        )}
      </form>
    </div>
  );
}
