"use server";

import { getAdminState } from "@/lib/admin";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const state = await getAdminState();
  if (!state.user || !state.isAdmin) throw new Error("Admin access required.");
  return state.user;
}

export async function saveInventoryAlertSettings(formData: FormData) {
  await requireAdmin();
  const threshold = Number(formData.get("threshold"));
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > 999)
    redirect("/admin/inventory?error=Enter+a+low-stock+minimum+from+1+to+999.");
  const instant = formData.get("instant") === "on";
  const digest = formData.get("digest") === "on";
  const service = createServiceSupabaseClient();
  const {error} = await service.from("inventory_alert_settings").update({
    low_stock_threshold: threshold, instant_enabled: instant, digest_enabled: digest
  }).eq("id",1);
  if (error) redirect("/admin/inventory?error=Could+not+save+alert+preferences.");
  // Turning alerts off cancels previous unsent events so re-enabling does not send stale notices.
  const disabled = [...(!instant ? ["sold_out"] : []), ...(!digest ? ["digest"] : [])];
  if (disabled.length) {
    const {error:cancelError} = await service.from("inventory_alert_outbox").update({cancelled_at:new Date().toISOString()})
      .in("kind",disabled).is("sent_at",null).is("cancelled_at",null);
    if (cancelError) redirect("/admin/inventory?error=Preferences+saved+but+pending+alert+cleanup+failed.");
  }
  revalidatePath("/admin/inventory");
  redirect("/admin/inventory?saved=1");
}

export async function restockFromAlert(formData: FormData) {
  const user = await requireAdmin();
  const quantity = Number(formData.get("quantity"));
  const variantId = String(formData.get("variant_id") ?? "");
  if (!Number.isInteger(quantity) || quantity<1 || quantity>100000 || !/^[0-9a-f-]{36}$/i.test(variantId))
    redirect("/admin/inventory?error=Enter+a+valid+positive+quantity.");
  const service = createServiceSupabaseClient();
  const {data,error} = await service.rpc("restock_inventory_alert",{
    p_variant_id:variantId,p_quantity:quantity,p_user_id:user.id
  });
  if (error) redirect("/admin/inventory?error=Could+not+restock+this+variant.");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect(`/admin/inventory?restocked=${Number(data)}`);
}
