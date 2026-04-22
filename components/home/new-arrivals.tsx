import Link from "next/link";
import { getNewArrivals } from "@/lib/catalog/fetchers";
import { ProductCard } from "@/components/catalog/product-card";

export async function NewArrivals() {
  const products = await getNewArrivals(8);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Nieuw binnen</h2>
        <Link href="/shop?sort=newest" className="text-sm text-muted-foreground hover:text-foreground">
          Alles bekijken →
        </Link>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
        {products.map((p) => (
          <div key={p.id} className="w-[220px] shrink-0 snap-start md:w-auto">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
