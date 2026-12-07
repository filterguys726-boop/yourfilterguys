import type { Metadata } from "next";
import { AccountNav } from "@/components/account-nav";
import { AccountGate } from "@/components/account-gate";
import { certificateLabels } from "@/lib/resale-certificate";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resale Certificate", robots: { index: false, follow: false } };

const feedback: Record<string, string> = {
  login: "Sign in with a verified email before submitting.",
  size: "Choose one file up to 3 MB.",
  file: "Use a signed PDF, JPG, or PNG file.",
  business: "Enter the business name from your resale certificate.",
  already: "You already have a pending or approved certificate.",
  limit: "You’ve reached today’s upload limit. Please contact us for help.",
  error: "We couldn’t save your certificate. Please try again.",
  submitted: "Certificate received. Check this page for your review status."
};

export default async function ResaleCertificatePage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const auth = await createServerSupabaseClient();
  const user = (await auth?.auth.getUser())?.data.user;
  if (!user) return <AccountGate configured={Boolean(auth)} title="Log in to submit a resale certificate" />;
  const { data, error } = await createServiceSupabaseClient().from("california_resale_certificates")
    .select("status").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const status = data?.status ?? "none";
  const result = (await searchParams).result ?? "";
  const notice = Object.hasOwn(feedback, result) ? feedback[result] : undefined;

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div><AccountNav /></div>
      <h1 className="mt-6 text-4xl font-black text-ink">Resale Certificate</h1>
      <p className="mt-3 text-sm text-slate-600">Buying for resale in California? Submit your signed resale certificate for review.</p>
      {notice && <p role={result === "submitted" ? "status" : "alert"} className="mt-4 font-bold">{notice}</p>}
      <div className="surface mt-5 p-5">
        <h2 className="text-xl font-black text-ink">Certificate status: {error ? "Unavailable" : certificateLabels[status] ?? "Not submitted"}</h2>
        <p className="mt-2 text-sm text-slate-600">Submitting or approving a certificate here does not change checkout yet. Contact us before paying for a qualifying resale order.</p>
      </div>
      {!error && status !== "pending" && status !== "approved" && (
        <form action="/api/resale-certificates" method="post" encType="multipart/form-data" className="surface mt-5 grid gap-4 p-5">
          <label className="grid gap-2"><span className="label">Business name</span><input name="business" className="field" autoComplete="organization" required maxLength={120} /></label>
          <label className="grid gap-2"><span className="label">Signed California resale certificate</span><input name="certificate" type="file" accept=".pdf,.png,.jpg,.jpeg" className="field" required /></label>
          <p className="text-sm text-slate-600">PDF, JPG or PNG up to 3 MB. A seller’s permit alone isn’t enough.</p>
          <a className="text-sm font-bold text-electric underline" href="https://cdtfa.ca.gov/formspubs/cdtfa230.pdf">Get California’s resale certificate form</a>
          <button type="submit" className="button-primary justify-self-start">Submit for review</button>
        </form>
      )}
    </section>
  );
}
