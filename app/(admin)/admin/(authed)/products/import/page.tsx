import { CsvImportPreview } from "@/components/admin/csv-import-preview";

export default function CsvImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">CSV import</h1>
        <p className="text-sm text-muted-foreground">
          Importeer producten in bulk. Bestaande producten (gevonden op slug)
          worden bijgewerkt in plaats van gedupliceerd.
        </p>
      </div>
      <CsvImportPreview />
    </div>
  );
}
