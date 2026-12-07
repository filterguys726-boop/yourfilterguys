import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { brand } from "@/lib/brand";
import { sendTransactionalEmail } from "@/lib/email";
import { hasEmailEnv, supabaseServiceRoleKey } from "@/lib/env";
import { parsePartRequest } from "@/lib/part-request";
import { createServiceSupabaseClient } from "@/lib/supabase";

function respond(status: number, message: string) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readSmallJson(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode()) as unknown;
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  const proto = new URL(req.url).protocol;
  if (!host || origin !== proto + "//" + host) return respond(403, "Open the request form on our website and try again.");
  if (req.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return respond(415, "Please use the request form.");
  let body: unknown;
  try { body = await readSmallJson(req); } catch { return respond(400, "Please check your details and try again."); }
  if (body && typeof body === "object" && "website" in body && body.website) return respond(400, "Please leave the website field blank.");
  const data = parsePartRequest(body);
  if (!data) return respond(400, "Enter a valid email or U.S. phone number, the part you need, and a 17-character VIN if provided.");

  const ip = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = createHmac("sha256", supabaseServiceRoleKey).update("part-requests:" + ip).digest("hex");
  try {
    const db = createServiceSupabaseClient();
    const { data: accepted, error } = await db.rpc("save_storefront_part_request", {
      p_bucket_key: key, p_contact: data.contact, p_contact_kind: data.contactKind,
      p_vin: data.vin, p_part: data.part
    });
    if (error) throw new Error(error.code);
    if (accepted !== true) return respond(429, "Too many requests. Please try again later or contact us directly.");
  } catch {
    console.error("Part request could not be saved.");
    return respond(503, "We couldn’t save your request. Please try again or contact us directly.");
  }
  if (process.env.VERCEL_ENV === "production" && hasEmailEnv) {
    const inbox = "https://" + brand.domain + "/admin/part-requests";
    try {
      await sendTransactionalEmail({
        to: brand.supportEmail,
        subject: "New Your Filter Guys part request",
        text: "A new part request is waiting in your admin inbox: " + inbox,
        html: '<p>A new part request is waiting in your admin inbox.</p><p><a href="' + inbox + '">Open Part Requests</a></p>'
      });
    } catch {
      console.error("Part request saved, but the notification could not be sent.");
    }
  }
  return respond(201, "Request sent. We’ll get back to you using the contact info you provided.");
}
