"use client";

import { useState } from "react";
import { Download, AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  parseAction,
  commitImportAction,
} from "@/app/(admin)/admin/(authed)/products/import/actions";
import type { ParseResult } from "@/lib/admin/csv-parse";

export function CsvImportPreview() {
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  async function onFile(file: File) {
    const text = await file.text();
    setBusy(true);
    const result = await parseAction(text);
    setBusy(false);
    setParsed(result);
    setReviewed(false);
  }

  async function commit() {
    if (!parsed) return;
    setBusy(true);
    const result = await commitImportAction(parsed.toCreate, parsed.toUpdate);
    setBusy(false);
    toast.success(
      `${result.created} aangemaakt, ${result.updated} bijgewerkt${result.errors.length > 0 ? `, ${result.errors.length} fouten` : ""}`,
    );
    setParsed(null);
    setReviewed(false);
  }

  function reset() {
    setParsed(null);
    setReviewed(false);
  }

  const hasErrors = (parsed?.errors.length ?? 0) > 0;
  const hasActionable =
    (parsed?.toCreate.length ?? 0) + (parsed?.toUpdate.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">
          Upload een CSV-bestand met producten. Per rij één variant.
          Meerdere rijen kunnen naar hetzelfde product verwijzen via dezelfde{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">slug</code>.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<a href="/product-import-template.csv" download />}
          >
            <Download className="mr-1 size-4" />
            Download voorbeeld-CSV
          </Button>
          <Input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
            disabled={busy}
            className="max-w-sm"
          />
        </div>
      </div>

      {parsed ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Nieuw
                </p>
              </div>
              <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                {parsed.toCreate.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.toCreate.length === 1
                  ? "product wordt aangemaakt"
                  : "producten worden aangemaakt"}
              </p>
            </div>

            <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4">
              <div className="flex items-center gap-2">
                <RefreshCw className="size-4 text-yellow-500" />
                <p className="text-xs font-medium uppercase tracking-wider text-yellow-600 dark:text-yellow-400">
                  Bijwerken
                </p>
              </div>
              <p className="mt-2 text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                {parsed.toUpdate.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.toUpdate.length === 1
                  ? "bestaand product wordt bijgewerkt"
                  : "bestaande producten worden bijgewerkt"}
              </p>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                hasErrors
                  ? "border-red-500/30 bg-red-500/5"
                  : "border-muted bg-muted/30"
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertCircle
                  className={`size-4 ${hasErrors ? "text-red-500" : "text-muted-foreground"}`}
                />
                <p
                  className={`text-xs font-medium uppercase tracking-wider ${
                    hasErrors
                      ? "text-red-600 dark:text-red-400"
                      : "text-muted-foreground"
                  }`}
                >
                  Fouten
                </p>
              </div>
              <p
                className={`mt-2 text-3xl font-bold ${
                  hasErrors
                    ? "text-red-600 dark:text-red-400"
                    : "text-muted-foreground"
                }`}
              >
                {parsed.errors.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.errors.length === 0
                  ? "geen problemen"
                  : parsed.errors.length === 1
                    ? "rij kan niet worden verwerkt"
                    : "rijen kunnen niet worden verwerkt"}
              </p>
            </div>
          </div>

          {hasErrors ? (
            <div className="rounded-xl border border-red-500/30 bg-card p-4">
              <h3 className="mb-2 text-sm font-semibold">
                Problemen om op te lossen
              </h3>
              <ul className="space-y-2 text-sm">
                {parsed.errors.map((e, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-md border bg-background p-2"
                  >
                    <span className="shrink-0 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                      rij {e.row}
                    </span>
                    <div className="min-w-0">
                      <p>{e.message}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-xl border bg-card p-4">
            {!reviewed && hasActionable ? (
              <label
                htmlFor="reviewed"
                className="flex cursor-pointer items-start gap-3"
              >
                <input
                  id="reviewed"
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                  className="mt-0.5 accent-primary"
                />
                <span className="text-sm">
                  Ik heb de samenvatting bekeken en begrijp welke producten
                  aangemaakt of bijgewerkt worden.
                </span>
              </label>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Button
                onClick={commit}
                disabled={busy || !hasActionable || !reviewed}
              >
                {busy
                  ? "Bezig…"
                  : `Importeer ${parsed.toCreate.length + parsed.toUpdate.length} producten`}
              </Button>
              <Button variant="ghost" onClick={reset} disabled={busy}>
                Annuleer
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
