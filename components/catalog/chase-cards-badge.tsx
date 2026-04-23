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

export function ChaseCardsBadge({ chaseCards }: Props) {
  if (chaseCards.length === 0) return null;

  return (
    <HoverCard openDelay={150} closeDelay={80}>
      {/*
        Base UI's PreviewCardPrimitive.Trigger uses the `render` prop pattern
        (same as Button — no asChild support). Passing a React element renders
        that element with the trigger's refs/handlers attached.
      */}
      <HoverCardTrigger
        render={
          <button
            type="button"
            className="pointer-events-auto absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded-full border border-primary/40 bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary backdrop-blur-sm transition-colors hover:border-primary hover:bg-black/85"
            aria-label="Bekijk chase cards uit deze set"
            onClick={(e) => {
              // Prevent underlying Link navigation when the badge is clicked
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <Sparkles className="size-3" />
            Chase cards
          </button>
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
