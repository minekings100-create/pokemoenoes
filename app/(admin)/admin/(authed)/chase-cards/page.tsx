import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ChasePriceInput } from "@/components/admin/chase-cards-inline-edit";

export default async function AdminChaseCardsPage() {
  const client = createSupabaseAdminClient();
  const { data } = await client
    .from("chase_cards")
    .select(
      "id,card_name,variant,rank,psa10_price_cents,updated_at,product:products(name,slug)",
    )
    .order("rank");

  type Row = {
    id: string;
    card_name: string;
    variant: string | null;
    rank: number;
    psa10_price_cents: number;
    updated_at: string;
    product: { name: string; slug: string } | null;
  };
  const rows = (data as unknown as Row[] | null) ?? [];

  const grouped = new Map<string, Row[]>();
  for (const r of rows) {
    const key = r.product?.name ?? "—";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(r);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Chase cards</h1>
        <p className="text-sm text-muted-foreground">
          Wijzig PSA10 prijzen — klik in de cel, pas aan, druk Enter of klik
          ernaast.
        </p>
      </div>
      <div className="space-y-4">
        {grouped.size === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nog geen chase cards. Voeg ze toe via een sealed product.
          </p>
        ) : null}
        {Array.from(grouped.entries()).map(([product, items]) => (
          <div key={product} className="overflow-hidden rounded-xl border">
            <div className="bg-muted px-3 py-2 text-sm font-semibold">
              {product}
            </div>
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="w-12 px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Kaart</th>
                  <th className="px-3 py-2 text-left">Variant</th>
                  <th className="px-3 py-2 text-right">PSA10 (cent)</th>
                  <th className="px-3 py-2 text-right">Laatst</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2">{c.rank}</td>
                    <td className="px-3 py-2 font-medium">{c.card_name}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {c.variant ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <ChasePriceInput
                        id={c.id}
                        initialCents={c.psa10_price_cents}
                      />
                    </td>
                    <td className="px-3 py-2 text-right text-xs text-muted-foreground">
                      {new Date(c.updated_at).toLocaleDateString("nl-NL")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
