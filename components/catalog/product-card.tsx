import Image from "next/image";
import Link from "next/link";
import { ChaseCardsBadge } from "./chase-cards-badge";
import { HolographicCard } from "./holographic-card";
import { StockIndicator } from "./stock-indicator";
import type { ProductCardData } from "@/lib/catalog/types";

const LANG_LABEL: Record<string, string> = {
  nl: "NL",
  en: "EN",
  jp: "JP",
  de: "DE",
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const hasChase = product.chase_cards_top.length > 0;

  return (
    <HolographicCard>
      <div className="relative">
        {/*
          TCG-card aesthetic: dark frame, brand-yellow border on hover,
          yellow+purple glow. Link covers the whole card surface for navigation.
          ChaseCardsBadge is rendered as a SIBLING (not child) of the Link to
          avoid nested <a> elements — the badge needs its own interactive
          element (HoverCardTrigger) and browsers forbid button/anchor inside
          anchor.
        */}
        <Link
          href={`/product/${product.slug}`}
          className="relative flex h-full flex-col overflow-hidden rounded-xl border border-[rgba(255,255,255,0.08)] bg-neutral-950 p-2 text-neutral-100 shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 group-hover:border-[rgba(255,214,10,0.25)] group-hover:shadow-[0_8px_30px_rgba(0,0,0,0.4),0_0_20px_rgba(255,214,10,0.12)]"
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-900">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.image_alt ?? product.name}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"
                className="object-cover"
              />
            ) : null}
            <span className="absolute left-2 top-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-neutral-100 backdrop-blur-sm">
              {LANG_LABEL[product.language] ?? product.language}
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-1 px-1 pb-1 pt-3">
            {product.set ? (
              <span className="text-xs uppercase tracking-wider text-neutral-400">
                {product.set.name}
              </span>
            ) : null}
            <h3 className="line-clamp-2 text-sm font-semibold text-neutral-100">
              {product.name}
            </h3>
            <div className="mt-auto flex items-center justify-between gap-2 pt-2">
              <PriceText
                minCents={product.min_price_cents}
                maxCents={product.max_price_cents}
                minCompareAtCents={product.min_compare_at_cents}
              />
              <StockIndicator stock={product.total_stock} />
            </div>
          </div>
        </Link>

        {hasChase ? (
          <div className="pointer-events-none absolute inset-0">
            <ChaseCardsBadge chaseCards={product.chase_cards_top} />
          </div>
        ) : null}
      </div>
    </HolographicCard>
  );
}

/**
 * Inline price renderer tuned for the dark TCG frame (neutral-100/500
 * instead of theme-dependent muted-foreground).
 */
function PriceText({
  minCents,
  maxCents,
  minCompareAtCents,
}: {
  minCents: number;
  maxCents: number;
  minCompareAtCents: number | null;
}) {
  const nl = new Intl.NumberFormat("nl-NL", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  });
  const format = (c: number) => nl.format(c / 100).replace(/\s/g, " ");
  const onSale = minCompareAtCents != null && minCompareAtCents > minCents;
  const label = minCents === maxCents ? format(minCents) : `vanaf ${format(minCents)}`;
  const pct = onSale
    ? Math.round(((minCompareAtCents - minCents) / minCompareAtCents) * 100)
    : 0;

  return (
    <div className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-sm font-semibold text-neutral-100">{label}</span>
      {onSale ? (
        <>
          <span className="text-xs text-neutral-500 line-through">
            {format(minCompareAtCents!)}
          </span>
          <span className="rounded bg-primary/25 px-1 py-0.5 text-[9px] font-semibold text-primary">
            −{pct}%
          </span>
        </>
      ) : null}
    </div>
  );
}
