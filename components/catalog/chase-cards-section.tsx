import { Sparkles } from "lucide-react";
import { formatCents } from "@/lib/format/currency";
import type { ChaseCardRow } from "@/lib/catalog/types";

/**
 * Compact "Wat kun je pullen?" strip voor sealed product detail pages.
 * Rendert inline onder de AddToCartStub in de rechterkolom.
 *
 * - Per-card yellow glow scales linearly with PSA10 price (cheapest to
 *   most expensive, non-top cards).
 * - THE most expensive card gets a full animated rainbow ring +
 *   brightness/hue dance (chase-rainbow-dance keyframe in globals.css).
 */
export function ChaseCardsSection({ cards }: { cards: ChaseCardRow[] }) {
  if (cards.length === 0) return null;

  const prices = cards.map((c) => c.psa10_price_cents);
  const maxPrice = Math.max(...prices);
  const minPrice = Math.min(...prices);
  // When multiple cards share the top price we ring them all; tie is rare.
  const topIds = new Set(
    cards.filter((c) => c.psa10_price_cents === maxPrice).map((c) => c.id),
  );

  function yellowGlowFor(price: number) {
    if (maxPrice === minPrice) {
      return {
        boxShadow: "0 0 14px rgba(255,214,10,0.28)",
        borderColor: "rgba(255,214,10,0.35)",
      };
    }
    const t = (price - minPrice) / (maxPrice - minPrice);
    const blur = Math.round(6 + t * 22);
    const shadowAlpha = 0.12 + t * 0.45;
    const borderAlpha = 0.15 + t * 0.4;
    return {
      boxShadow: `0 0 ${blur}px rgba(255,214,10,${shadowAlpha.toFixed(2)})`,
      borderColor: `rgba(255,214,10,${borderAlpha.toFixed(2)})`,
    };
  }

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
          Wat kun je pullen?
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {cards.map((c) => {
          const isTop = topIds.has(c.id);
          return isTop ? (
            <RainbowChaseCard key={c.id} card={c} />
          ) : (
            <div
              key={c.id}
              className="rounded-lg border bg-neutral-950 p-2 text-neutral-100 transition-shadow"
              style={yellowGlowFor(c.psa10_price_cents)}
            >
              <ChaseCardBody card={c} />
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[10px] leading-snug text-muted-foreground">
        Richtprijzen PSA10, marktprijs wisselt. Pullen niet gegarandeerd.
      </p>
    </section>
  );
}

/**
 * The rainbow ring sits as an absolute layer BEHIND the card content via a
 * new isolation context — so hue-rotate + brightness only animate the ring,
 * never the text and price inside.
 */
function RainbowChaseCard({ card }: { card: ChaseCardRow }) {
  return (
    <div className="relative isolate">
      <div
        aria-hidden
        className="chase-rainbow-ring absolute -inset-[3px] -z-10 rounded-[calc(0.5rem+3px)]"
      />
      <div className="rounded-lg bg-neutral-950 p-2 text-neutral-100">
        <ChaseCardBody card={card} />
      </div>
    </div>
  );
}

function ChaseCardBody({ card }: { card: ChaseCardRow }) {
  return (
    <>
      <div className="flex items-start justify-between gap-1">
        <p className="line-clamp-2 text-[11px] font-medium leading-tight">
          {card.card_name}
        </p>
        {card.variant ? (
          <span className="shrink-0 rounded bg-primary/20 px-1 py-0.5 text-[9px] font-semibold uppercase text-primary">
            {card.variant}
          </span>
        ) : null}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">
          PSA10
        </span>
        <span className="text-sm font-bold text-primary">
          {formatCents(card.psa10_price_cents)}
        </span>
      </div>
    </>
  );
}
