import { NextResponse } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@/lib/supabase";
import { certificateExtension, customerCertificatePath, MAX_CERTIFICATE_BYTES } from "@/lib/resale-certificate";

export async function POST(request: Request) {
  const host = request.headers.get("host");
  const currentOrigin = new URL(request.url).protocol + "//" + host;
  if (!host || request.headers.get("origin") !== currentOrigin) return new Response("Forbidden", { status: 403 });
  const back = (status: string) => NextResponse.redirect(new URL(customerCertificatePath + "?result=" + status, currentOrigin), 303);
  const client = await createServerSupabaseClient();
  const user = (await client?.auth.getUser())?.data.user;
  if (!user?.email_confirmed_at || !user.email) return back("login");
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;") ||
      Number(request.headers.get("content-length") ?? 0) > MAX_CERTIFICATE_BYTES + 32768) return back("size");

  let form: FormData;
  try { form = await request.formData(); } catch { return back("file"); }
  const file = form.get("certificate");
  const business = form.get("business");
  if (typeof business !== "string" || !business.trim() || business.trim().length > 120) return back("business");
  if (!(file instanceof File) || !file.size || file.size > MAX_CERTIFICATE_BYTES) return back("size");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = certificateExtension(bytes);
  if (!ext) return back("file");
  const db = createServiceSupabaseClient();
  const { error } = await db.rpc("submit_california_resale_certificate", {
    p_user: user.id, p_email: user.email, p_business: business.trim(),
    p_document: bytes.toString("base64"), p_extension: ext
  });
  if (error?.code === "23505") return back("already");
  if (error?.code === "P0001") return back("limit");
  if (error) return back("error");
  return back("submitted");
}
