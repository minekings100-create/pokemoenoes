import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function uploadProductImage(
  productId: string,
  file: File,
): Promise<{ url: string; path: string }> {
  const supabase = createSupabaseAdminClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "webp";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const path = `products/${productId}/${filename}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function deleteProductImageFile(path: string): Promise<void> {
  const supabase = createSupabaseAdminClient();
  await supabase.storage.from("product-images").remove([path]);
}

export function storagePathFromUrl(publicUrl: string): string | null {
  const marker = "/storage/v1/object/public/product-images/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return publicUrl.slice(idx + marker.length);
}
