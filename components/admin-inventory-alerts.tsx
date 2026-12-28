"use client";

import { useState } from "react";
import Link from "next/link";
import type { AlertRow, AlertSettings } from "@/lib/admin-inventory-alerts";
import { stockLevel } from "@/lib/inventory-alerts";
import { saveInventoryAlertSettings, restockFromAlert } from "@/app/admin/inventory/actions";

export function AdminInventoryAlerts({settings,rows,failedCount,emailReady}:{
  settings:AlertSettings; rows:AlertRow[]; failedCount:number; emailReady:boolean;
}) {
  const [tab,setTab]=useState<"sold_out"|"low">("sold_out");
  const sold=rows.filter(r=>stockLevel(r.stockQuantity,settings.low_stock_threshold)==="sold_out");
  const low=rows.filter(r=>stockLevel(r.stockQuantity,settings.low_stock_threshold)==="low");
  const [query,setQuery]=useState("");
  const [limit,setLimit]=useState(10);
  const selected=(tab==="sold_out"?sold:low).filter(row=>[row.productName,row.productSku,row.variantName,row.variantSku].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section aria-label="Inventory alerts" className="grid gap-5">
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={()=>setTab("sold_out")} className="surface p-4 text-left sm:p-6">
        <span className="flex items-center gap-2 text-sm font-bold text-ink sm:text-lg"><span className="h-3 w-3 shrink-0 rounded-full bg-red-500"/>Out of stock</span>
        <span className="mt-2 block text-4xl font-black text-ink">{sold.length}</span>
      </button>
      <button type="button" onClick={()=>setTab("low")} className="surface p-4 text-left sm:p-6">
        <span className="flex items-center gap-2 text-sm font-bold text-ink sm:text-lg"><span className="h-3 w-3 shrink-0 rounded-full bg-amber-500"/>Low stock</span>
        <span className="mt-2 block text-4xl font-black text-ink">{low.length}</span>
      </button>
    </div>
    <form action={saveInventoryAlertSettings} className="surface grid gap-4 p-5">
      <h2 className="text-2xl font-black text-ink">Email notifications</h2>
      <p className="text-sm text-slate-600">{emailReady && settings.dispatch_enabled ? "Alerts use your configured admin email. Stock transitions are checked each minute; the daily summary runs at 8 AM Pacific." : "Email delivery is not active yet. Inventory counts and restocking are available."}</p>
      {failedCount>0?<p role="alert" className="font-semibold text-red-500">{failedCount} alert(s) could not be delivered after retries.</p>:null}
      <label className="flex items-center justify-between gap-4 font-bold text-ink"><span>Instant out-of-stock alerts</span><span className="relative inline-flex shrink-0"><input type="checkbox" name="instant" defaultChecked={settings.instant_enabled} className="peer sr-only"/><span aria-hidden className="h-7 w-12 rounded-full bg-slate-500 transition peer-checked:bg-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-500 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"/></span></label>
      <label className="flex items-center justify-between gap-4 font-bold text-ink"><span>Daily low-stock summary</span><span className="relative inline-flex shrink-0"><input type="checkbox" name="digest" defaultChecked={settings.digest_enabled} className="peer sr-only"/><span aria-hidden className="h-7 w-12 rounded-full bg-slate-500 transition peer-checked:bg-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-500 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"/></span></label>
      <label className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm text-ink"><span>Low-stock minimum (units)</span><input name="threshold" type="number" min="1" max="999" defaultValue={settings.low_stock_threshold} required className="field w-24"/></label>
      <button type="submit" className="button-primary w-full sm:w-fit">Save alert settings</button>
    </form>
    <div className="grid gap-3">
      <h2 className="text-2xl font-black text-ink">Restock list</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter inventory alerts">
        <button type="button" aria-pressed={tab==="sold_out"} onClick={()=>setTab("sold_out")} className={tab==="sold_out"?"rounded-full bg-red-700 px-4 py-2 font-bold text-white":"button-secondary"}>Out of stock ({sold.length})</button>
        <button type="button" aria-pressed={tab==="low"} onClick={()=>setTab("low")} className={tab==="low"?"rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-950":"button-secondary"}>Low stock ({low.length})</button>
      </div>
      <label className="grid gap-1 text-sm font-bold text-ink">Search restock list<input className="field" type="search" value={query} onChange={e=>{setQuery(e.target.value);setLimit(10)}} placeholder="Part number, SKU, or product"/></label>
      {selected.length===0?<p className="surface p-5 text-slate-600">No {tab==="sold_out"?"out-of-stock":"low-stock"} active variants.</p>:null}
      {selected.slice(0,limit).map(row=><article key={row.variantId} className="surface flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <Link href={`/admin/products/${row.productId}`} className="break-words text-lg font-black text-ink">{row.productName}</Link>
          <p className="break-words text-sm text-slate-600">Part: {row.productSku} · SKU: {row.variantSku}</p>
          <p className="text-sm text-slate-600">{row.variantName}</p>
          <p className={`font-black ${row.stockQuantity<=0?"text-red-500":"text-amber-500"}`}>{row.stockQuantity} in stock</p>
        </div>
        <form action={restockFromAlert} className="flex shrink-0 items-end gap-2">
          <input name="variant_id" type="hidden" value={row.variantId}/>
          <label className="grid gap-1 text-xs font-bold text-ink">Add units<input name="quantity" type="number" min="1" max="100000" required className="field w-24" placeholder="+5"/></label>
          <button type="submit" className="button-secondary">Restock</button>
        </form>
      </article>)}
      {selected.length>limit && <button type="button" className="button-secondary" onClick={()=>setLimit(limit+10)}>Show more ({selected.length-limit} remaining)</button>}
      <a href="#all-inventory" className="text-sm font-bold text-electric">View all inventory ↓</a>
    </div>
  </section>;
}
