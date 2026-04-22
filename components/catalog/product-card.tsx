import Image from "next/image";
import Link from "next/link";
import { HolographicCard } from "./holographic-card";
import { PriceDisplay } from "./price-display";
import { StockIndicator } from "./stock-indicator";
import type { ProductCardData } from "@/lib/catalog/types";

const LANG_LABEL: Record<string, string> = {
  nl: "NL",
  en: "EN",
  jp: "JP",
  de: "DE",
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <HolographicCard>
      <Link
        href={`/product/${product.slug}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card/40"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.image_alt ?? product.name}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"
              className="object-cover"
            />
          ) : null}
          <span className="absolute left-2 top-2 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-foreground backdrop-blur">
            {LANG_LABEL[product.language] ?? product.language}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3">
          {product.set ? (
            <span className="text-xs text-muted-foreground">{product.set.name}</span>
          ) : null}
          <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
            {product.name}
          </h3>
          <div className="mt-auto flex items-center justify-between gap-2">
            <PriceDisplay
              minCents={product.min_price_cents}
              maxCents={product.max_price_cents}
              minCompareAtCents={product.min_compare_at_cents}
              size="sm"
            />
            <StockIndicator stock={product.total_stock} />
          </div>
        </div>
      </Link>
    </HolographicCard>
  );
}
