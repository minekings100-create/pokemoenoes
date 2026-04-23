"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductVariantsSealed() {
  const { register } = useFormContext();
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="mb-3 font-semibold">Prijs & voorraad</h3>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="variant.price_cents">Prijs (cent)</Label>
          <Input
            id="variant.price_cents"
            type="number"
            min={1}
            {...register("variant.price_cents")}
          />
        </div>
        <div>
          <Label htmlFor="variant.compare_at_price_cents">
            Was-prijs (cent, optioneel)
          </Label>
          <Input
            id="variant.compare_at_price_cents"
            type="number"
            {...register("variant.compare_at_price_cents")}
          />
        </div>
        <div>
          <Label htmlFor="variant.stock">Voorraad</Label>
          <Input
            id="variant.stock"
            type="number"
            min={0}
            {...register("variant.stock")}
          />
        </div>
      </div>
    </div>
  );
}
