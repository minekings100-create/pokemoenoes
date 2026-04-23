"use client";

import { Sparkles } from "lucide-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import type { ChaseCardSummary } from "@/lib/catalog/types";
import { formatCents } from "@/lib/format/currency";

type Props = {
  chaseCards: ChaseCardSummary[];
};

/**
 * Small "⚡ CHASE CARDS" badge pinned to the bottom-left of a product card's
 * image area. Hovering reveals a popover with the top 3 chase cards + prices.
 *
 * The trigger renders as a <span> (not a button) because the badge lives
 * INSIDE the parent <Link>, and a nested <button>/<a> would be invalid HTML.
 * Keyboard users lose popover access — they reach the full chase cards grid
 * via the product detail page.
 */
export function ChaseCardsBadge({ chaseCards }: Props) {
  if (chaseCards.length === 0) return null;

  return (
    <HoverCard openDelay={150} closeDelay={80}>
      <HoverCardTrigger
        render={
          <span
            className="absolute bottom-2 left-2 z-10 inline-flex cursor-help items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary backdrop-blur-sm ring-1 ring-primary/30 transition-colors hover:bg-black/85 hover:ring-primary/60"
            aria-label="Bekijk chase cards uit deze set"
          >
            <Sparkles className="size-3" />
            Chase cards
          </span>
        }
      />
      <HoverCardContent
        side="right"
        align="start"
        className="w-64 border-primary/20 bg-neutral-950 p-3 text-neutral-100"
      >
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Top chase cards
          </p>
        </div>
        <ul className="space-y-1.5">
          {chaseCards.map((c) => (
            <li
              key={`${c.card_name}-${c.variant ?? ""}-${c.rank}`}
              className="flex items-baseline justify-between gap-2 text-xs"
            >
              <span className="truncate">
                <span className="font-medium text-neutral-100">{c.card_name}</span>
                {c.variant ? (
                  <span className="ml-1 text-[10px] uppercase text-neutral-400">
                    {c.variant}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-semibold text-primary">
                {formatCents(c.psa10_price_cents)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] leading-snug text-neutral-500">
          Richtprijzen PSA10. Niet gegarandeerd.
        </p>
      </HoverCardContent>
    </HoverCard>
  );
}
