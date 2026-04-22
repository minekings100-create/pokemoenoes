import Link from "next/link";
import { getSetsWithCounts } from "@/lib/catalog/fetchers";

const ERA_LABEL: Record<string, string> = {
  scarlet_violet: "Scarlet & Violet",
  sword_shield: "Sword & Shield",
  wotc: "WOTC classics",
  japanese_exclusive: "Japans",
  other: "Overig",
};

export async function ShopBySet() {
  const sets = await getSetsWithCounts(4);
  if (sets.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <h2 className="mb-6 text-2xl font-semibold tracking-tight md:text-3xl">Shop per set</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {sets.map((s) => (
          <Link
            key={s.id}
            href={`/shop?set=${s.slug}`}
            className="group rounded-xl border bg-card/40 p-6 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
          >
            <div className="text-xs text-muted-foreground">{ERA_LABEL[s.era] ?? s.era}</div>
            <div className="mt-2 text-lg font-semibold text-foreground group-hover:text-primary">
              {s.name}
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              {s.product_count} {s.product_count === 1 ? "product" : "producten"}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
