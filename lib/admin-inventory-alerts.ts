import { createServiceSupabaseClient } from "@/lib/supabase";
import type { AlertPart } from "@/lib/inventory-alerts";

export type AlertSettings = {
  instant_enabled: boolean;
  digest_enabled: boolean;
  low_stock_threshold: number;
  dispatch_enabled: boolean;
  last_worker_at: string | null;
};

export type AlertRow = AlertPart & { variantId: string; productId: string };

type DbRow = {
  id: string; product_id: string; name: string; sku: string; stock_quantity: number;
  products: {name: string; sku: string} | {name: string; sku: string}[];
};

export async function getInventoryAlerts() {
  const service = createServiceSupabaseClient();
  const { data: settings, error: settingsError } = await service.from("inventory_alert_settings")
    .select("instant_enabled,digest_enabled,low_stock_threshold,dispatch_enabled,last_worker_at").eq("id", 1).single();
  if (settingsError || !settings) throw new Error("Inventory alert settings are unavailable.");
  const rows: AlertRow[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await service.from("product_variants")
      .select("id,product_id,name,sku,stock_quantity,products!inner(name,sku)")
      .eq("active", true).eq("products.active", true)
      .lte("stock_quantity", settings.low_stock_threshold).order("id")
      .range(offset, offset+size-1);
    if (error) throw new Error("Inventory alert stock data is unavailable.");
    for (const row of (data ?? []) as unknown as DbRow[]) {
      const product = Array.isArray(row.products) ? row.products[0] : row.products;
      rows.push({variantId:row.id, productId:row.product_id, productName:product.name, productSku:product.sku,
        variantName:row.name, variantSku:row.sku, stockQuantity:row.stock_quantity});
    }
    if (!data || data.length < size) break;
  }
  rows.sort((a,b) => a.stockQuantity-b.stockQuantity || a.productName.localeCompare(b.productName));
  const { count, error } = await service.from("inventory_alert_outbox").select("id", {count:"exact",head:true})
    .is("sent_at",null).is("cancelled_at",null).gte("attempts",10);
  if (error) throw new Error("Inventory alert delivery status is unavailable.");
  return {settings:settings as AlertSettings, rows, failedCount:count ?? 0};
}
