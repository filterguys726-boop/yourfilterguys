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

export function AdminNav() {
  return (
    <nav className="flex flex-wrap gap-2">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Link key={item.href} href={item.href} className="button-secondary">
            <Icon aria-hidden className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
      <LogoutButton />
    </nav>
  );
}
