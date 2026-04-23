"use client";

import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ProductVariantsSealed } from "./product-variants-sealed";
import { ProductVariantsRaw } from "./product-variants-raw";
import { ProductVariantsGraded } from "./product-variants-graded";
import { ProductChaseCardsEditor } from "./product-chase-cards-editor";
import { ProductImagesUploader } from "./product-images-uploader";
import { saveProductAction } from "@/app/(admin)/admin/(authed)/products/actions";

export type FormInitial = {
  id?: string;
  formType: "sealed" | "raw" | "graded" | "accessory";
  name?: string;
  slug?: string;
  set_id?: string | null;
  language?: "nl" | "en" | "jp" | "de";
  description?: string | null;
  is_featured?: boolean;
  is_preorder?: boolean;
  is_active?: boolean;
  release_date?: string | null;
  variant?: {
    price_cents: number;
    compare_at_price_cents?: number | null;
    stock: number;
  };
  variants?: Array<Record<string, unknown>>;
  chase_cards?: Array<Record<string, unknown>>;
};

export function ProductForm({
  initial,
  sets,
  existingImages = [],
}: {
  initial: FormInitial;
  sets: Array<{ id: string; name: string }>;
  existingImages?: Array<{ id: string; url: string; alt: string; sort_order: number }>;
}) {
  const router = useRouter();
  const methods = useForm({
    defaultValues: {
      formType: initial.formType,
      type:
        initial.formType === "raw" || initial.formType === "graded"
          ? "single"
          : initial.formType,
      name: initial.name ?? "",
      slug: initial.slug ?? "",
      set_id: initial.set_id ?? null,
      language: initial.language ?? "en",
      description: initial.description ?? "",
      is_featured: initial.is_featured ?? false,
      is_preorder: initial.is_preorder ?? false,
      is_active: initial.is_active ?? true,
      release_date: initial.release_date ?? null,
      variant: initial.variant ?? {
        price_cents: 0,
        compare_at_price_cents: null,
        stock: 0,
      },
      variants: initial.variants ?? [],
      chase_cards: initial.chase_cards ?? [],
    },
  });

  async function onSubmit(values: unknown) {
    const payload = { ...(values as object), id: initial.id };
    const res = await saveProductAction(payload);
    if (res.ok) {
      toast.success("Opgeslagen");
      router.push(`/admin/products/${res.id}/edit`);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  const formType = methods.watch("formType");

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-6">
        {/* Type picker */}
        <div className="rounded-xl border bg-card p-4">
          <Label className="mb-2 block">Type product</Label>
          <div className="grid grid-cols-4 gap-2">
            {(["sealed", "raw", "graded", "accessory"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => {
                  if (t !== formType && !confirm("Variant-data gaat verloren. Doorgaan?")) return;
                  methods.setValue("formType", t);
                  methods.setValue(
                    "type",
                    t === "raw" || t === "graded" ? "single" : t,
                  );
                  methods.setValue("variants", []);
                  methods.setValue("variant", {
                    price_cents: 0,
                    compare_at_price_cents: null,
                    stock: 0,
                  });
                }}
                className={`rounded-lg border p-3 text-sm font-medium capitalize transition-colors ${
                  formType === t
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:bg-muted"
                }`}
              >
                {t === "raw"
                  ? "Raw Single"
                  : t === "graded"
                    ? "Graded Single"
                    : t}
              </button>
            ))}
          </div>
        </div>

        {/* Shared fields */}
        <div className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-semibold">Basisgegevens</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label htmlFor="name">Naam</Label>
              <Input id="name" {...methods.register("name", { required: true })} />
            </div>
            <div>
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" {...methods.register("slug", { required: true })} />
            </div>
            <div>
              <Label htmlFor="language">Taal</Label>
              <select
                id="language"
                {...methods.register("language")}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="en">Engels</option>
                <option value="nl">Nederlands</option>
                <option value="jp">Japans</option>
                <option value="de">Duits</option>
              </select>
            </div>
            <div>
              <Label htmlFor="set_id">Set</Label>
              <select
                id="set_id"
                {...methods.register("set_id")}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">— geen set —</option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="release_date">Release datum</Label>
              <Input
                id="release_date"
                type="date"
                {...methods.register("release_date")}
              />
            </div>
            <div className="col-span-2">
              <Label htmlFor="description">Beschrijving</Label>
              <Textarea id="description" rows={3} {...methods.register("description")} />
            </div>
            <div className="col-span-2 flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={methods.watch("is_active")}
                  onCheckedChange={(v) => methods.setValue("is_active", v)}
                />{" "}
                Actief
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={methods.watch("is_featured")}
                  onCheckedChange={(v) => methods.setValue("is_featured", v)}
                />{" "}
                Featured
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={methods.watch("is_preorder")}
                  onCheckedChange={(v) => methods.setValue("is_preorder", v)}
                />{" "}
                Pre-order
              </label>
            </div>
          </div>
        </div>

        {/* Conditional variants */}
        {formType === "sealed" || formType === "accessory" ? (
          <ProductVariantsSealed />
        ) : null}
        {formType === "raw" ? <ProductVariantsRaw /> : null}
        {formType === "graded" ? <ProductVariantsGraded /> : null}

        {/* Chase cards for sealed */}
        {formType === "sealed" ? <ProductChaseCardsEditor /> : null}

        {/* Images */}
        {initial.id ? (
          <ProductImagesUploader productId={initial.id} initial={existingImages} />
        ) : (
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            Afbeeldingen kun je uploaden na eerste opslag.
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Annuleren
          </Button>
          <Button type="submit" disabled={methods.formState.isSubmitting}>
            {methods.formState.isSubmitting ? "Opslaan…" : "Opslaan"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
