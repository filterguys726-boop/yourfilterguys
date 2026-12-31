import { getAdminState } from "@/lib/admin";
import { createServiceSupabaseClient } from "@/lib/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminState();
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!admin.isAdmin || !admin.user) return new Response("Not found", { status: 404, headers });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404, headers });
  const { data, error } = await createServiceSupabaseClient().from("california_resale_certificates")
    .select("document_base64,extension").eq("id", id).maybeSingle();
  if (error || !data || !["pdf", "png", "jpg"].includes(data.extension)) return new Response("Not found", { status: 404, headers });
  return new Response(new Uint8Array(Buffer.from(data.document_base64, "base64")), {
    headers: { ...headers, "Content-Type": "application/octet-stream", "Content-Disposition": "attachment; filename=resale-certificate." + data.extension }
  });
}
