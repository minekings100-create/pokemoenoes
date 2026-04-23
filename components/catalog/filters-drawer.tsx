"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Filters, type FiltersData } from "./filters";
import type { ShopFilters } from "@/lib/catalog/filters";

export function FiltersDrawer({
  filters,
  data,
}: {
  filters: ShopFilters;
  data: FiltersData;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="outline" size="sm" className="md:hidden">
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            Filters
          </Button>
        }
      />
      <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <div className="mt-4 px-4 pb-4">
          <Filters filters={filters} data={data} onClose={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
