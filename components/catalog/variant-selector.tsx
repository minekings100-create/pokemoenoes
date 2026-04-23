"use client";

import { useMemo, useState } from "react";
import { AddToCartStub } from "./add-to-cart-stub";
import { StockIndicator } from "./stock-indicator";
import { formatCents } from "@/lib/format/currency";
import type { ProductVariantRow } from "@/lib/catalog/types";

const CONDITION_ORDER = ["NM", "LP", "MP", "HP"];

export function VariantSelector({ variants }: { variants: ProductVariantRow[] }) {
  const conditionVariants = useMemo(
    () =>
      variants
        .filter((v) => v.variant_type === "condition")
        .sort(
          (a, b) =>
            CONDITION_ORDER.indexOf(a.variant_value ?? "") -
            CONDITION_ORDER.indexOf(b.variant_value ?? ""),
        ),
    [variants],
  );
  const gradeVariants = useMemo(
    () =>
      variants
        .filter((v) => v.variant_type === "grade")
        .sort((a, b) => {
          const aNum = Number.parseFloat(
            a.variant_value?.match(/[\d.]+/)?.[0] ?? "0",
          );
          const bNum = Number.parseFloat(
            b.variant_value?.match(/[\d.]+/)?.[0] ?? "0",
          );
          return bNum - aNum;
        }),
    [variants],
  );
  const noneVariant = useMemo(
    () => variants.find((v) => v.variant_type === "none"),
    [variants],
  );

  const initialId =
    noneVariant?.id ??
    conditionVariants.find((v) => v.stock > 0)?.id ??
    conditionVariants[0]?.id ??
    gradeVariants.find((v) => v.stock > 0)?.id ??
    gradeVariants[0]?.id;

  const [selectedId, setSelectedId] = useState<string | undefined>(initialId);
  const selected = variants.find((v) => v.id === selectedId) ?? noneVariant;

  if (!selected) return null;

  const onSale =
    selected.compare_at_price_cents != null &&
    selected.compare_at_price_cents > selected.price_cents;

  return (
    <div className="space-y-6">
      {conditionVariants.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-medium text-muted-foreground">
            Conditie
          </div>
          <div className="flex flex-wrap gap-2">
            {conditionVariants.map((v) => {
              const active = v.id === selectedId;
              const disabled = v.stock === 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => !disabled && setSelectedId(v.id)}
                  disabled={disabled}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : disabled
                        ? "cursor-not-allowed opacity-40"
                        : "hover:border-foreground"
                  }`}
                >
                  <span className="font-medium">{v.variant_value}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gradeVariants.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-medium text-muted-foreground">
            Grade
          </div>
          <div className="flex flex-wrap gap-2">
            {gradeVariants.map((v) => {
              const active = v.id === selectedId;
              const disabled = v.stock === 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => !disabled && setSelectedId(v.id)}
                  disabled={disabled}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : disabled
                        ? "cursor-not-allowed opacity-40"
                        : "hover:border-foreground"
                  }`}
                >
                  {v.grading_company ? (
                    <span className="mr-1 text-xs opacity-80">
                      {v.grading_company}
                    </span>
                  ) : null}
                  <span className="font-medium">{v.variant_value}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-bold tracking-tight text-foreground">
            {formatCents(selected.price_cents)}
          </span>
          {onSale ? (
            <>
              <span className="text-base text-muted-foreground line-through">
                {formatCents(selected.compare_at_price_cents!)}
              </span>
              <span className="rounded bg-primary/20 px-1.5 py-0.5 text-xs font-semibold text-primary">
                −
                {Math.round(
                  ((selected.compare_at_price_cents! - selected.price_cents) /
                    selected.compare_at_price_cents!) *
                    100,
                )}
                %
              </span>
            </>
          ) : null}
        </div>
        <StockIndicator stock={selected.stock} />
        {selected.variant_type === "grade" && selected.cert_number ? (
          <div className="text-xs text-muted-foreground">
            {selected.grading_company} Cert #{selected.cert_number}
          </div>
        ) : null}
      </div>

      <AddToCartStub stock={selected.stock} />
    </div>
  );
}
