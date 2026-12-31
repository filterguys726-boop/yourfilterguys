import Link from "next/link";
import {
  Boxes,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  MessagesSquare,
  PackagePlus,
  Users
} from "lucide-react";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { LogoutButton } from "@/components/logout-button";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: PackagePlus },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/part-requests", label: "Part Requests", icon: MessagesSquare },
  { href: "/admin/resale-certificates", label: "Resale Certificates", icon: FileCheck2 },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes }
];

export async function AdminNav({inventorySelected=false}:{inventorySelected?:boolean}) {
  let hasSoldOut = false;
  try {
    const {count,error} = await createServiceSupabaseClient().from("product_variants")
      .select("id,products!inner(active)",{count:"exact",head:true}).eq("active",true)
      .eq("products.active",true).lte("stock_quantity",0);
    hasSoldOut = !error && Boolean(count);
  } catch {
    // Navigation must remain available if alert counts cannot be loaded.
  }
  return (
    <nav className="flex flex-wrap gap-2">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Link key={item.href} href={item.href} className={`button-secondary ${inventorySelected && item.href==="/admin/inventory" ? "!border-amber-400 !text-amber-500" : ""}`} aria-current={inventorySelected && item.href==="/admin/inventory" ? "page":undefined}>
            <Icon aria-hidden className="h-4 w-4" />
            {item.label}
            {item.href==="/admin/inventory" && hasSoldOut && <span className="h-2.5 w-2.5 rounded-full bg-red-500" aria-label="Out-of-stock items" />}
          </Link>
        );
      })}
      <LogoutButton />
    </nav>
  );
}
