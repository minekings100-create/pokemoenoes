import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/catalog/types";

export function RelatedProducts({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="mb-6 text-xl font-semibold tracking-tight">Gerelateerd</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
