import { formatCents, formatCentsRange } from "@/lib/format/currency";

type Props = {
  minCents: number;
  maxCents: number;
  minCompareAtCents?: number | null;
  size?: "sm" | "md" | "lg";
};

export function PriceDisplay({
  minCents,
  maxCents,
  minCompareAtCents,
  size = "md",
}: Props) {
  const onSale = minCompareAtCents != null && minCompareAtCents > minCents;
  const discountPct = onSale
    ? Math.round(((minCompareAtCents - minCents) / minCompareAtCents) * 100)
    : 0;

  const priceText =
    minCents === maxCents ? formatCents(minCents) : formatCentsRange(minCents, maxCents);

  const priceSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-base";
  const compareSize = size === "lg" ? "text-base" : size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`font-semibold text-foreground ${priceSize}`}>{priceText}</span>
      {onSale ? (
        <>
          <span className={`text-muted-foreground line-through ${compareSize}`}>
            {formatCents(minCompareAtCents!)}
          </span>
          <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            −{discountPct}%
          </span>
        </>
      ) : null}
    </div>
  );
}
