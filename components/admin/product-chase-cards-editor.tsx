"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductChaseCardsEditor() {
  const { control, register } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "chase_cards",
  });

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1 font-semibold">
          <Sparkles className="size-4 text-primary" /> Chase cards
        </h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({
              card_name: "",
              variant: "",
              psa10_price_cents: 0,
              rank: fields.length + 1,
            })
          }
        >
          <Plus className="mr-1 size-4" /> Toevoegen
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div
            key={f.id}
            className="grid grid-cols-[50px_2fr_1fr_1fr_auto] items-end gap-2"
          >
            <div>
              <Label className="text-xs">#</Label>
              <Input
                type="number"
                min={1}
                {...register(`chase_cards.${idx}.rank`)}
              />
            </div>
            <div>
              <Label className="text-xs">Kaartnaam</Label>
              <Input
                placeholder="Charizard ex"
                {...register(`chase_cards.${idx}.card_name`)}
              />
            </div>
            <div>
              <Label className="text-xs">Variant</Label>
              <Input
                placeholder="SIR"
                {...register(`chase_cards.${idx}.variant`)}
              />
            </div>
            <div>
              <Label className="text-xs">PSA10 (cent)</Label>
              <Input
                type="number"
                min={1}
                {...register(`chase_cards.${idx}.psa10_price_cents`)}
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
      </div>
    </div>
  );
}
