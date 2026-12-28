import { AdminInventoryAlerts } from "@/components/admin-inventory-alerts";
import { AdminErrorAlert } from "@/components/admin-error-alert";
import { getInventoryAlerts } from "@/lib/admin-inventory-alerts";
import { hasEmailEnv, adminOrderEmail } from "@/lib/env";
import { AdminGate } from "@/components/admin-gate";
import {
  AdminInventoryTable,
  type AdminInventoryRow
} from "@/components/admin-inventory-table";
import { AdminNav } from "@/components/admin-nav";
import { getAdminProducts } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage({searchParams}:{searchParams?:Promise<{error?:string;saved?:string;restocked?:string}>}) {
  const query = await searchParams;
  const { state, products } = await getAdminProducts();

  if (!state.configured || !state.user || !state.isAdmin) {
    return <AdminGate state={state} />;
  }

  const alerts = await getInventoryAlerts().catch(() => null);
  const rows: AdminInventoryRow[] = products.flatMap((product) =>
    product.variants.map((variant) => ({
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variantId: variant.id,
      variantName: variant.name,
      variantSku: variant.sku,
      stockQuantity: variant.stockQuantity,
      backorderAllowed: variant.backorderAllowed
    }))
  );

  return (
    <div className="bg-paper">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-sm font-black uppercase text-shopred">Admin</p>
          <h1 className="mt-2 text-4xl font-black text-ink">Inventory Alerts</h1>
          <div className="mt-6">
            <AdminNav inventorySelected />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <AdminErrorAlert message={query?.error} />
        {query?.saved && <p className="mb-4 font-bold text-emerald-500" role="status">Alert settings saved.</p>}
        {query?.restocked && <p className="mb-4 font-bold text-emerald-500" role="status">Restocked. Current quantity: {query.restocked}</p>}
        {alerts ? <AdminInventoryAlerts key={JSON.stringify(alerts.settings)} {...alerts} emailReady={hasEmailEnv && Boolean(adminOrderEmail)} /> :
          <p role="alert" className="surface p-5 text-slate-600">Inventory alerts are temporarily unavailable. Your regular inventory table is below.</p>}
        <h2 id="all-inventory" className="mb-4 mt-10 text-2xl font-black text-ink">All inventory</h2>
        <AdminInventoryTable rows={rows} />
      </section>
    </div>
  );
}
