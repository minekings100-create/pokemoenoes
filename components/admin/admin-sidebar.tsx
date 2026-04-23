"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, Layers, Sparkles, Mail, ShoppingBag, Users, ClipboardList,
  Truck, UserCircle,
} from "lucide-react";

type Item = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
  disabled?: boolean;
};

const SECTIONS: Array<{ label: string; items: Item[] }> = [
  {
    label: "Overzicht",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Catalogus",
    items: [
      { href: "/admin/products", label: "Producten", icon: Package },
      { href: "/admin/sets", label: "Sets", icon: Layers },
      { href: "/admin/chase-cards", label: "Chase cards", icon: Sparkles },
    ],
  },
  {
    label: "Bestellingen",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, disabled: true },
      { href: "/admin/shipments", label: "Verzendingen", icon: Truck, disabled: true },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/waitlist", label: "Waitlist", icon: Mail },
      { href: "/admin/customers", label: "Klanten", icon: UserCircle, disabled: true },
    ],
  },
  {
    label: "Beheer",
    items: [
      { href: "/admin/admins", label: "Admins", icon: Users, ownerOnly: true },
      { href: "/admin/audit-log", label: "Audit log", icon: ClipboardList },
    ],
  },
];

export function AdminSidebar({ role }: { role: "owner" | "admin" | "staff" }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r bg-card">
      <div className="border-b p-4">
        <p className="text-sm font-semibold">Pokemoenoes</p>
        <p className="text-xs text-muted-foreground">Admin</p>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items
                .filter((i) => !i.ownerOnly || role === "owner")
                .map(({ href, label, icon: Icon, disabled }) => {
                  const active =
                    pathname === href || pathname.startsWith(href + "/");
                  if (disabled) {
                    return (
                      <li key={href}>
                        <span
                          className="flex cursor-not-allowed items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/50"
                          title="Beschikbaar in volgende fase"
                        >
                          <Icon className="size-4" />
                          <span>{label}</span>
                          <span className="ml-auto text-[9px] uppercase tracking-wider">
                            Binnenkort
                          </span>
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "hover:bg-muted"
                        }`}
                      >
                        <Icon className="size-4" />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
