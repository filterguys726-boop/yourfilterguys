"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminState } from "@/lib/admin";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { adminCertificatePath, customerCertificatePath } from "@/lib/resale-certificate";

export async function reviewCertificate(form: FormData) {
  const admin = await getAdminState();
  if (!admin.user || !admin.isAdmin) return;
  const id = form.get("id");
  const action = form.get("decision");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return;
  if (action !== "approved" && action !== "correction" && action !== "revoked") return;
  if (action === "approved" && form.get("verified") !== "on") redirect(adminCertificatePath + "?result=verify");
  const { data, error } = await createServiceSupabaseClient().from("california_resale_certificates")
    .update({ status: action, reviewed_by: admin.user.id, reviewed_at: new Date().toISOString() })
    .eq("id", id).eq("status", action === "revoked" ? "approved" : "pending")
    .select("id").maybeSingle();
  revalidatePath(adminCertificatePath);
  revalidatePath(customerCertificatePath);
  redirect(adminCertificatePath + (error || !data ? "?result=error" : "?result=saved"));
}
