"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductVariantsGraded() {
  const { control, register } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Grades</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({
              grading_company: "PSA",
              variant_value: "",
              cert_number: "",
              price_cents: 0,
              stock: 1,
            })
          }
        >
          <Plus className="mr-1 size-4" /> Grade toevoegen
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div
            key={f.id}
            className="grid grid-cols-[80px_90px_140px_1fr_80px_auto] items-end gap-2"
          >
            <div>
              <Label className="text-xs">Bedrijf</Label>
              <select
                {...register(`variants.${idx}.grading_company`)}
                className="h-8 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="PSA">PSA</option>
                <option value="CGC">CGC</option>
                <option value="BGS">BGS</option>
              </select>
            </div>
            <div>
              <Label className="text-xs">Grade</Label>
              <Input
                placeholder="10"
                {...register(`variants.${idx}.variant_value`)}
              />
            </div>
            <div>
              <Label className="text-xs">Cert #</Label>
              <Input {...register(`variants.${idx}.cert_number`)} />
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
              <Label className="text-xs">Stock</Label>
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
      </div>
    </div>
  );
}
