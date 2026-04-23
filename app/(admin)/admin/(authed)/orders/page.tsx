import { ShoppingBag } from "lucide-react";

export default function OrdersPlaceholder() {
  return (
    <div className="rounded-xl border bg-card p-10 text-center">
      <ShoppingBag className="mx-auto mb-3 size-8 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Bestellingen</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Orders verschijnen hier zodra de Mollie integratie live is. Die fase
        staat gepland ná de admin-tools.
      </p>
    </div>
  );
}
