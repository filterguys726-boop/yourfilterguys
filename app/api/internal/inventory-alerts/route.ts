import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { adminOrderEmail, hasEmailEnv } from "@/lib/env";
import { sendTransactionalEmail } from "@/lib/email";
import { inventoryEmail, type AlertPart } from "@/lib/inventory-alerts";
import { createServiceSupabaseClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 60;

type Job = {
  id: string; kind: "sold_out" | "digest"; payload: AlertPart[]; claimed_at: string; attempts: number
};

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!/^[0-9a-f-]{72}$/.test(token)) return NextResponse.json({error:"Unauthorized"},{status:401});
  const service = createServiceSupabaseClient();
  const {data,error} = await service.rpc("claim_inventory_alert_jobs",{
    p_token_hash:createHash("sha256").update(token).digest("hex")
  });
  if (error) {
    if (error.code==="28000") return NextResponse.json({error:"Unauthorized"},{status:401});
    console.error("Inventory alert claim failed",error.code);
    return NextResponse.json({error:"Unable to claim alerts"},{status:503});
  }
  let sent=0,failed=0;
  for (const job of (data ?? []) as Job[]) {
    try {
      const {data:prefs,error:prefError} = await service.from("inventory_alert_settings")
        .select("dispatch_enabled,instant_enabled,digest_enabled").eq("id",1).single();
      if (prefError || !prefs) throw new Error("Preferences unavailable");
      if (!prefs.dispatch_enabled || !(job.kind==="sold_out" ? prefs.instant_enabled : prefs.digest_enabled)) {
        const {error:cancelError} = await service.from("inventory_alert_outbox")
          .update({cancelled_at:new Date().toISOString()}).eq("id",job.id).eq("claimed_at",job.claimed_at);
        if (cancelError) throw cancelError;
        continue;
      }
      if (!hasEmailEnv || !adminOrderEmail) throw new Error("Inventory alert email not configured");
      await sendTransactionalEmail({to:adminOrderEmail, ...inventoryEmail(job.kind,job.payload),
        idempotencyKey:`inventory-alert-${job.id}`});
      const {error:saveError} = await service.from("inventory_alert_outbox").update({sent_at:new Date().toISOString()})
        .eq("id",job.id).eq("claimed_at",job.claimed_at);
      if (saveError) throw saveError;
      sent++;
    } catch {
      // The durable job is unlocked for a retry after a delay; stable Resend key prevents duplicate deliveries.
      failed++;
      const {error:retryError}= await service.from("inventory_alert_outbox").update({
        claimed_at:null,next_attempt_at:new Date(Date.now()+Math.min(60,5*job.attempts)*60000).toISOString()
      }).eq("id",job.id).eq("claimed_at",job.claimed_at);
      if (retryError) console.error("Inventory alert retry state update failed",retryError.code);
    }
  }
  return NextResponse.json({configured:hasEmailEnv && Boolean(adminOrderEmail),sent,failed},{status:failed?503:200});
}
