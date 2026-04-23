"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function AddToCartStub({ stock }: { stock: number }) {
  const disabled = stock === 0;
  return (
    <Button
      size="lg"
      className="w-full"
      disabled={disabled}
      onClick={() =>
        toast("Cart komt in Fase 2", {
          description: "Binnenkort kun je hier daadwerkelijk afrekenen.",
        })
      }
    >
      {disabled ? "Uitverkocht" : "In winkelwagen"}
    </Button>
  );
}
