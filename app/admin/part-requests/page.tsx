import Link from "next/link";
import type { Metadata } from "next";
import { AdminGate } from "@/components/admin-gate";
import { AdminNav } from "@/components/admin-nav";
import { getAdminState } from "@/lib/admin";
import { createServiceSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Part Requests", robots: { index: false, follow: false } };

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short"
});
const perPage = 30;

export default async function PartRequestsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const state = await getAdminState();
  if (!state.configured || !state.user || !state.isAdmin) return <AdminGate state={state} />;
  const requestedPage = Number((await searchParams).page ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;
  const offset = (page - 1) * perPage;
  const { data, error } = await createServiceSupabaseClient().from("storefront_part_requests")
    .select("id,created_at,contact,contact_kind,vin,part")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + perPage);
  const requests = data?.slice(0, perPage) ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-black text-ink">Part Requests</h1>
      <div className="mt-6"><AdminNav /></div>
      <div className="mt-6 grid gap-3">
        {error && <p role="alert">Couldn’t load requests. Please refresh and try again.</p>}
        {!error && !requests.length && <p>No part requests on this page.</p>}
        {requests.map((request) => (
          <article key={request.id} className="surface p-5">
            <time dateTime={request.created_at} className="text-sm text-slate-500">
              {timeFormat.format(new Date(request.created_at))} PT
            </time>
            <p className="mt-2 whitespace-pre-wrap break-words font-bold text-ink">{request.part}</p>
            {request.vin && <p className="mt-2 text-sm">VIN: {request.vin}</p>}
            <a className="mt-2 inline-block break-all font-bold text-electric underline" href={
              request.contact_kind === "phone" ? "sms:" + encodeURIComponent(request.contact).replace(/^%2B/, "+") :
              "mailto:" + encodeURIComponent(request.contact).replace("%40", "@")
            }>{request.contact}</a>
          </article>
        ))}
      </div>
      <nav aria-label="Part request pages" className="mt-5 flex flex-wrap gap-3">
        {page > 1 && <Link className="button-secondary" href={"/admin/part-requests?page=" + (page - 1)}>Previous</Link>}
        {(data?.length ?? 0) > perPage && page < 10000 && <Link className="button-secondary" href={"/admin/part-requests?page=" + (page + 1)}>Next</Link>}
      </nav>
    </section>
  );
}
