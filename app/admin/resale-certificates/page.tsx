import type { Metadata } from "next";
import Link from "next/link";
import { AdminGate } from "@/components/admin-gate";
import { AdminNav } from "@/components/admin-nav";
import { getAdminState } from "@/lib/admin";
import { certificateLabels, adminCertificatePath } from "@/lib/resale-certificate";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { reviewCertificate } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resale Certificates", robots: { index: false, follow: false } };

export default async function AdminResaleCertificates({ searchParams }: { searchParams: Promise<{ result?: string; status?: string; page?: string }> }) {
  const admin = await getAdminState();
  if (!admin.isAdmin || !admin.user) return <AdminGate state={admin} />;
  const query = await searchParams;
  const status = query.status === "approved" ? "approved" : "pending";
  const page = Math.max(1, Math.min(10000, Number.parseInt(query.page ?? "", 10) || 1));
  const { data, error } = await createServiceSupabaseClient().from("california_resale_certificates")
    .select("id,business_name,customer_email,status,created_at").eq("status", status)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, page * 25);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <AdminNav />
      <h1 className="mt-6 text-4xl font-black text-ink">Resale Certificates</h1>
      <p className="mt-3 text-sm text-slate-600">Approval records your review only. It does not change checkout tax.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="button-secondary" href={adminCertificatePath}>Pending</Link>
        <Link className="button-secondary" href={adminCertificatePath + "?status=approved"}>Approved</Link>
      </div>
      {query.result === "verify" && <p className="mt-4" role="alert">Confirm permit and certificate review before approving.</p>}
      {query.result === "error" && <p className="mt-4" role="alert">Could not save this decision. Refresh and try again.</p>}
      {query.result === "saved" && <p className="mt-4" role="status">Decision saved.</p>}
      <div className="mt-6 grid gap-4">
        {error && <p role="alert">Could not load certificates.</p>}
        {!error && !data?.length && <p>No {status} certificates on this page.</p>}
        {data?.slice(0, 25).map((entry) => (
          <article key={entry.id} className="surface p-5">
            <h2 className="break-words text-lg font-black text-ink">{entry.business_name}</h2>
            <p className="break-all text-sm text-slate-600">{entry.customer_email} · {certificateLabels[entry.status]}</p>
            <a className="mt-3 inline-block font-bold text-electric underline" href={"/api/resale-certificates/" + entry.id}>Download certificate</a>
            <div className="mt-4 grid gap-3">
              {entry.status === "pending" ? (
                <>
                  <form action={reviewCertificate} className="grid justify-items-start gap-3">
                    <input type="hidden" name="id" value={entry.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="verified" required />I verified the permit and reviewed the signed certificate and its coverage.</label>
                    <button className="button-primary" type="submit">Approve certificate</button>
                  </form>
                  <form action={reviewCertificate}>
                    <input type="hidden" name="id" value={entry.id} />
                    <input type="hidden" name="decision" value="correction" />
                    <button className="button-secondary" type="submit">Mark as needing correction</button>
                  </form>
                </>
              ) : (
                <form action={reviewCertificate}>
                  <input type="hidden" name="id" value={entry.id} />
                  <input type="hidden" name="decision" value="revoked" />
                  <button type="submit" className="button-secondary">Revoke approval</button>
                </form>
              )}
            </div>
          </article>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {page > 1 && <Link className="button-secondary" href={adminCertificatePath + "?status=" + status + "&page=" + (page - 1)}>Previous</Link>}
        {(data?.length ?? 0) > 25 && page < 10000 && <Link className="button-secondary" href={adminCertificatePath + "?status=" + status + "&page=" + (page + 1)}>Next</Link>}
      </div>
    </section>
  );
}
