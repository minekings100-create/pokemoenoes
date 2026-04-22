import { getSaleProducts } from "@/lib/catalog/fetchers";
import { ProductGrid } from "@/components/catalog/product-grid";

export async function SaleSection() {
  const products = await getSaleProducts(6);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
          <span className="text-primary">Sale</span>
        </h2>
        <span className="text-sm text-muted-foreground">Tijdelijke aanbiedingen</span>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
