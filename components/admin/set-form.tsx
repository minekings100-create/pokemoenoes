"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSetAction } from "@/app/(admin)/admin/(authed)/sets/actions";

export type SetFormInitial = {
  id?: string;
  name?: string;
  slug?: string;
  code?: string | null;
  era?: string;
  release_date?: string | null;
};

export function SetForm({ initial }: { initial: SetFormInitial }) {
  const router = useRouter();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: initial.name ?? "",
      slug: initial.slug ?? "",
      code: initial.code ?? "",
      era: initial.era ?? "scarlet_violet",
      release_date: initial.release_date ?? "",
    },
  });

  async function onSubmit(values: Record<string, unknown>) {
    const res = await saveSetAction({ ...values, id: initial.id });
    if (res.ok) {
      toast.success("Opgeslagen");
      router.push("/admin/sets");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl border bg-card p-4">
        <div>
          <Label>Naam</Label>
          <Input {...register("name", { required: true })} />
        </div>
        <div>
          <Label>Slug</Label>
          <Input {...register("slug", { required: true })} />
        </div>
        <div>
          <Label>Code</Label>
          <Input placeholder="OBF" {...register("code")} />
        </div>
        <div>
          <Label>Era</Label>
          <select
            {...register("era")}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            <option value="scarlet_violet">Scarlet & Violet</option>
            <option value="sword_shield">Sword & Shield</option>
            <option value="wotc">WOTC classics</option>
            <option value="japanese_exclusive">Japans</option>
            <option value="other">Overig</option>
          </select>
        </div>
        <div>
          <Label>Release datum</Label>
          <Input type="date" {...register("release_date")} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Annuleren
        </Button>
        <Button type="submit">Opslaan</Button>
      </div>
    </form>
  );
}
