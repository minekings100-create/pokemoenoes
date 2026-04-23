"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { stringifyShopFilters, type ShopFilters } from "@/lib/catalog/filters";

const LANG_LABEL: Record<string, string> = {
  nl: "Nederlands",
  en: "Engels",
  jp: "Japans",
  de: "Duits",
};
const CONDITIONS = ["NM", "LP", "MP", "HP"];

const ERA_LABEL: Record<string, string> = {
  scarlet_violet: "Scarlet & Violet",
  sword_shield: "Sword & Shield",
  wotc: "WOTC classics",
  japanese_exclusive: "Japans",
  other: "Overig",
};

export type FiltersData = {
  sets: { slug: string; name: string; era: string }[];
  grades: string[];
};

export function Filters({
  filters,
  data,
  onClose,
}: {
  filters: ShopFilters;
  data: FiltersData;
  onClose?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function apply(next: ShopFilters) {
    const qs = stringifyShopFilters({ ...next, page: 1 });
    router.push(qs ? `${pathname}?${qs}` : pathname);
    onClose?.();
  }

  function toggle(key: "sets" | "langs" | "conditions" | "grades", value: string) {
    const current = filters[key] as string[];
    const set = new Set(current);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    apply({ ...filters, [key]: Array.from(set) });
  }

  const setsByEra = useMemo(() => {
    const map = new Map<string, FiltersData["sets"]>();
    for (const s of data.sets) {
      if (!map.has(s.era)) map.set(s.era, []);
      map.get(s.era)!.push(s);
    }
    return Array.from(map.entries());
  }, [data.sets]);

  const showConditions = filters.type === "single" || filters.type === null;
  const showGrades =
    data.grades.length > 0 && (filters.type === "single" || filters.type === null);

  return (
    <div className="flex flex-col gap-6 text-sm">
      {/* Type */}
      <div>
        <h3 className="mb-2 font-semibold">Type</h3>
        <div className="flex flex-col gap-1.5">
          {[
            ["", "Alle"],
            ["sealed", "Sealed"],
            ["single", "Singles"],
          ].map(([v, label]) => (
            <label key={v} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="type"
                checked={(filters.type ?? "") === v}
                onChange={() =>
                  apply({
                    ...filters,
                    type: (v || null) as ShopFilters["type"],
                  })
                }
                className="accent-primary"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Sets, gegroepeerd per era */}
      <div>
        <h3 className="mb-2 font-semibold">Set</h3>
        <div className="flex flex-col gap-3">
          {setsByEra.map(([era, sets]) => (
            <div key={era}>
              <div className="mb-1 text-xs font-medium text-muted-foreground">
                {ERA_LABEL[era] ?? era}
              </div>
              <div className="flex flex-col gap-1.5">
                {sets.map((s) => (
                  <label key={s.slug} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={filters.sets.includes(s.slug)}
                      onCheckedChange={() => toggle("sets", s.slug)}
                    />
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Taal */}
      <div>
        <h3 className="mb-2 font-semibold">Taal</h3>
        <div className="flex flex-col gap-1.5">
          {(["nl", "en", "jp", "de"] as const).map((l) => (
            <label key={l} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={filters.langs.includes(l)}
                onCheckedChange={() => toggle("langs", l)}
              />
              <span>{LANG_LABEL[l]}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Conditie */}
      {showConditions && (
        <div>
          <h3 className="mb-2 font-semibold">Conditie</h3>
          <div className="flex flex-wrap gap-2">
            {CONDITIONS.map((c) => {
              const active = filters.conditions.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggle("conditions", c)}
                  className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grade */}
      {showGrades && (
        <div>
          <h3 className="mb-2 font-semibold">Grade</h3>
          <div className="flex flex-wrap gap-2">
            {data.grades.map((g) => {
              const active = filters.grades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggle("grades", g)}
                  className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Op voorraad */}
      <div>
        <Label className="flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={filters.inStockOnly}
            onCheckedChange={(v) =>
              apply({ ...filters, inStockOnly: v === true })
            }
          />
          <span>Alleen op voorraad</span>
        </Label>
      </div>

      <Button
        variant="ghost"
        onClick={() =>
          apply({
            q: filters.q,
            type: null,
            sets: [],
            langs: [],
            minCents: null,
            maxCents: null,
            conditions: [],
            grades: [],
            inStockOnly: false,
            sort: "newest",
            page: 1,
          })
        }
      >
        Reset filters
      </Button>
    </div>
  );
}
