import { Sparkles } from "lucide-react";
import { formatCents } from "@/lib/format/currency";
import type { ChaseCardRow } from "@/lib/catalog/types";

/**
 * Compact "Wat kun je pullen?" strip voor sealed product detail pages.
 * Rendert inline onder de AddToCartStub in de rechterkolom.
 *
 * Per-card glow schaalt lineair met de PSA10 prijs — de duurste chase
 * krijgt de felste gele ring/shadow, de goedkoopste een subtiele hint.
 */
export function ChaseCardsSection({ cards }: { cards: ChaseCardRow[] }) {
  if (cards.length === 0) return null;

  const prices = cards.map((c) => c.psa10_price_cents);
  const maxPrice = Math.max(...prices);
  const minPrice = Math.min(...prices);

  function glowFor(price: number) {
    // Edge case: single card or all same price -> medium glow.
    if (maxPrice === minPrice) {
      return {
        boxShadow: "0 0 14px rgba(255,214,10,0.28)",
        borderColor: "rgba(255,214,10,0.35)",
      };
    }
    const t = (price - minPrice) / (maxPrice - minPrice); // 0..1
    const blur = Math.round(6 + t * 22); // 6..28 px
    const shadowAlpha = 0.12 + t * 0.45; // 0.12..0.57
    const borderAlpha = 0.15 + t * 0.4; // 0.15..0.55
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
          const g = glowFor(c.psa10_price_cents);
          return (
            <div
              key={c.id}
              className="rounded-lg border bg-neutral-950 p-2 text-neutral-100 transition-shadow"
              style={{
                boxShadow: g.boxShadow,
                borderColor: g.borderColor,
              }}
            >
              <div className="flex items-start justify-between gap-1">
                <p className="line-clamp-2 text-[11px] font-medium leading-tight">
                  {c.card_name}
                </p>
                {c.variant ? (
                  <span className="shrink-0 rounded bg-primary/20 px-1 py-0.5 text-[9px] font-semibold uppercase text-primary">
                    {c.variant}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm font-bold text-primary">
                {formatCents(c.psa10_price_cents)}
              </p>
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
