"use client";

import Image from "next/image";
import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Trash2, UploadCloud, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ImageRow = { id: string; url: string; alt: string; sort_order: number };

export function ProductImagesUploader({
  productId,
  initial,
}: {
  productId: string;
  initial: ImageRow[];
}) {
  const [images, setImages] = useState<ImageRow[]>(
    [...initial].sort((a, b) => a.sort_order - b.sort_order),
  );
  const [uploading, setUploading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("product_id", productId);
      for (const file of Array.from(files)) {
        const compressed = await imageCompression(file, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          fileType: "image/webp",
        });
        form.append(
          "files",
          compressed,
          compressed.name.replace(/\.[^.]+$/, ".webp"),
        );
      }
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setImages((prev) => [
        ...prev,
        ...(data.images as Array<{ id: string; url: string }>).map(
          (i, idx: number) => ({
            id: i.id,
            url: i.url,
            alt: "",
            sort_order: prev.length + idx,
          }),
        ),
      ]);
      toast.success(`${data.images.length} foto(s) geüpload`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(id: string) {
    if (!confirm("Afbeelding verwijderen?")) return;
    const res = await fetch(`/api/admin/images/${id}`, { method: "DELETE" });
    if ((await res.json()).ok) {
      setImages((prev) => prev.filter((i) => i.id !== id));
      toast.success("Verwijderd");
    }
  }

  async function reorder(id: string, direction: -1 | 1) {
    const idx = images.findIndex((i) => i.id === id);
    const swap = idx + direction;
    if (swap < 0 || swap >= images.length) return;
    const next = [...images];
    const tmp = next[idx]!;
    next[idx] = next[swap]!;
    next[swap] = tmp;
    next.forEach((img, i) => {
      img.sort_order = i;
    });
    setImages(next);
    await fetch("/api/admin/images/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: next.map((i) => ({ id: i.id, sort_order: i.sort_order })),
      }),
    });
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="mb-3 font-semibold">Afbeeldingen</h3>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-sm text-muted-foreground hover:bg-muted/50">
        <UploadCloud className="size-5" />
        <span>
          {uploading ? "Uploaden…" : "Sleep foto's hier of klik om te selecteren"}
        </span>
        <Input
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
          disabled={uploading}
        />
      </label>
      {images.length > 0 ? (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="group relative aspect-[3/4] overflow-hidden rounded-lg border bg-muted"
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                sizes="200px"
                className="object-cover"
              />
              <div className="absolute inset-0 flex items-start justify-between bg-black/50 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="flex flex-col gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    disabled={idx === 0}
                    onClick={() => reorder(img.id, -1)}
                  >
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    disabled={idx === images.length - 1}
                    onClick={() => reorder(img.id, 1)}
                  >
                    <ArrowDown className="size-3" />
                  </Button>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  onClick={() => deleteImage(img.id)}
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
