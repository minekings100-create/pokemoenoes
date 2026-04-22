import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/catalog/types";

export function ProductGrid({
  products,
  emptyMessage,
}: {
  products: ProductCardData[];
  emptyMessage?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border bg-card/40 p-10 text-center text-sm text-muted-foreground">
        {emptyMessage ?? "Geen producten gevonden."}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
