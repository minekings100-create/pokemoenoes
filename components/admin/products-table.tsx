"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deleteProductAction } from "@/app/(admin)/admin/(authed)/products/actions";

type Row = {
  id: string;
  name: string;
  slug: string;
  type: string;
  is_active: boolean;
  is_featured: boolean;
  set_name: string | null;
  stock: number;
};

export function ProductsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(q.toLowerCase()) ||
      r.slug.includes(q.toLowerCase()),
  );

  async function onDelete(id: string, name: string) {
    if (!confirm(`"${name}" verwijderen? Dit is permanent.`)) return;
    const res = await deleteProductAction(id);
    if (res.ok) {
      toast.success("Verwijderd");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-3">
      <Input
        placeholder="Zoek producten…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-sm"
      />
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Naam</th>
              <th className="px-3 py-2 text-left">Type</th>
              <th className="px-3 py-2 text-left">Set</th>
              <th className="px-3 py-2 text-right">Stock</th>
              <th className="px-3 py-2 text-center">Actief</th>
              <th className="px-3 py-2 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <Link
                    href={`/admin/products/${r.id}/edit`}
                    className="font-medium hover:text-primary"
                  >
                    {r.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{r.slug}</div>
                </td>
                <td className="px-3 py-2 capitalize">{r.type}</td>
                <td className="px-3 py-2">{r.set_name ?? "—"}</td>
                <td className="px-3 py-2 text-right">{r.stock}</td>
                <td className="px-3 py-2 text-center">
                  <Switch checked={r.is_active} disabled />
                </td>
                <td className="px-3 py-2 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(r.id, r.name)}
                  >
                    Verwijder
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="p-6 text-center text-muted-foreground"
                >
                  Geen producten gevonden.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
