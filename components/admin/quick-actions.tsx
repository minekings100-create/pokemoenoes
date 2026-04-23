import Link from "next/link";
import { Plus, Package, Sparkles, Upload } from "lucide-react";

const ACTIONS = [
  { href: "/admin/products/new", label: "Nieuw product", icon: Plus },
  { href: "/admin/products", label: "Voorraad bijwerken", icon: Package },
  { href: "/admin/chase-cards", label: "Chase prijzen", icon: Sparkles },
  { href: "/admin/products/import", label: "CSV import", icon: Upload },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {ACTIONS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Icon className="size-4" />
          </div>
          <span className="text-sm font-medium">{label}</span>
        </Link>
      ))}
    </div>
  );
}
