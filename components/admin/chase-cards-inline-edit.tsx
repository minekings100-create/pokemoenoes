"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { updateChaseCardPriceAction } from "@/app/(admin)/admin/(authed)/chase-cards/actions";

export function ChasePriceInput({
  id,
  initialCents,
}: {
  id: string;
  initialCents: number;
}) {
  const [value, setValue] = useState(initialCents.toString());
  const [saving, setSaving] = useState(false);

  async function commit() {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) return;
    if (parsed === initialCents) return;
    setSaving(true);
    const res = await updateChaseCardPriceAction(id, parsed);
    setSaving(false);
    if (res.ok) toast.success("Bijgewerkt");
    else toast.error(res.error);
  }

  return (
    <Input
      type="number"
      min={1}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      disabled={saving}
      className="h-8 w-28 text-right"
    />
  );
}
