import { Sparkles } from "lucide-react";
import { formatCents } from "@/lib/format/currency";
import type { ChaseCardRow } from "@/lib/catalog/types";

/**
 * "Wat kun je pullen?" sectie voor sealed product detail pages.
 * Wordt gebruikt in Task 15 (/product/[slug]).
 */
export function ChaseCardsSection({ cards }: { cards: ChaseCardRow[] }) {
  if (cards.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="mb-5 flex items-center gap-2">
        <Sparkles className="size-5 text-primary" />
        <h2 className="text-xl font-semibold tracking-tight">
          Wat kun je pullen?
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-neutral-950 p-3 text-neutral-100"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                #{c.rank}
              </span>
              {c.variant ? (
                <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-primary">
                  {c.variant}
                </span>
              ) : null}
            </div>
            <p className="line-clamp-2 text-sm font-medium">{c.card_name}</p>
            <p className="mt-2 text-base font-bold text-primary">
              {formatCents(c.psa10_price_cents)}
            </p>
            <p className="text-[10px] text-neutral-500">PSA10 richtprijs</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        Richtprijzen PSA10, exclusief slabbing kosten. Marktprijs wisselt.
        Prijzen laatst bijgewerkt per kaart — niet gegarandeerd.
      </p>
    </section>
  );
}
