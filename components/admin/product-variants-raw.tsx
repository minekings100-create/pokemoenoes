"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CONDITIONS = ["NM", "LP", "MP", "HP"] as const;

export function ProductVariantsRaw() {
  const { control, register, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });
  const used = new Set<string>(
    ((watch("variants") ?? []) as Array<{ variant_value: string }>).map(
      (v) => v.variant_value,
    ),
  );
  const available = CONDITIONS.filter((c) => !used.has(c));

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Condities</h3>
        {available.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({
                variant_value: available[0],
                price_cents: 0,
                stock: 0,
              })
            }
          >
            <Plus className="mr-1 size-4" /> Conditie toevoegen
          </Button>
        ) : null}
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div
            key={f.id}
            className="grid grid-cols-[80px_1fr_1fr_1fr_auto] items-end gap-2"
          >
            <div>
              <Label className="text-xs">Conditie</Label>
              <select
                {...register(`variants.${idx}.variant_value`)}
                className="h-8 w-full rounded-md border bg-background px-2 text-sm"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Prijs (cent)</Label>
              <Input
                type="number"
                min={1}
                {...register(`variants.${idx}.price_cents`)}
              />
            </div>
            <div>
              <Label className="text-xs">Was-prijs</Label>
              <Input
                type="number"
                {...register(`variants.${idx}.compare_at_price_cents`)}
              />
            </div>
            <div>
              <Label className="text-xs">Voorraad</Label>
              <Input
                type="number"
                min={0}
                {...register(`variants.${idx}.stock`)}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(idx)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        {fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Voeg minstens één conditie toe.
          </p>
        ) : null}
      </div>
    </div>
  );
}
