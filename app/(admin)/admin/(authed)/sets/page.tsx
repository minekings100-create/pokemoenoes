import Link from "next/link";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";

const ERA_LABEL: Record<string, string> = {
  scarlet_violet: "Scarlet & Violet",
  sword_shield: "Sword & Shield",
  wotc: "WOTC classics",
  japanese_exclusive: "Japans",
  other: "Overig",
};

export default async function AdminSetsPage() {
  const client = createSupabaseAdminClient();
  const { data } = await client
    .from("sets")
    .select("id,name,slug,code,era,release_date,products(count)")
    .order("release_date", { ascending: false, nullsFirst: false });

  type Row = {
    id: string;
    name: string;
    slug: string;
    code: string | null;
    era: string;
    release_date: string | null;
    products: { count: number }[];
  };
  const rows = (data as unknown as Row[] | null) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Sets</h1>
          <p className="text-sm text-muted-foreground">{rows.length} sets</p>
        </div>
        <Button render={<Link href="/admin/sets/new" />}>Nieuwe set</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Naam</th>
              <th className="px-3 py-2 text-left">Code</th>
              <th className="px-3 py-2 text-left">Era</th>
              <th className="px-3 py-2 text-left">Release</th>
              <th className="px-3 py-2 text-right">Producten</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <Link
                    href={`/admin/sets/${r.id}/edit`}
                    className="font-medium hover:text-primary"
                  >
                    {r.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{r.slug}</div>
                </td>
                <td className="px-3 py-2">{r.code ?? "—"}</td>
                <td className="px-3 py-2">{ERA_LABEL[r.era] ?? r.era}</td>
                <td className="px-3 py-2">{r.release_date ?? "—"}</td>
                <td className="px-3 py-2 text-right">
                  {r.products[0]?.count ?? 0}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="p-6 text-center text-muted-foreground"
                >
                  Nog geen sets.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
