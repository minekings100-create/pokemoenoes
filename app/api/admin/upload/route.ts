import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { uploadProductImage } from "@/lib/admin/storage";
import { logAudit } from "@/lib/admin/audit";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  const formData = await request.formData();
  const productId = formData.get("product_id");
  if (typeof productId !== "string") {
    return NextResponse.json({ ok: false, error: "product_id verplicht" }, { status: 400 });
  }
  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ ok: false, error: "Geen bestanden" }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: existing } = await adminClient
    .from("product_images")
    .select("id,sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: false })
    .limit(1);
  let nextOrder = ((existing ?? [])[0]?.sort_order ?? -1) + 1;

  const uploaded: Array<{ id: string; url: string }> = [];
  for (const file of files) {
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { ok: false, error: `${file.name} > 5 MB` },
        { status: 400 },
      );
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: `${file.name} heeft ongeldig type` },
        { status: 400 },
      );
    }
    const { url } = await uploadProductImage(productId, file);
    const { data: img, error } = await adminClient
      .from("product_images")
      .insert({
        product_id: productId,
        url,
        alt: file.name.replace(/\.[^.]+$/, ""),
        sort_order: nextOrder++,
        last_modified_by: session.userId,
      })
      .select("id")
      .single();
    if (error || !img) {
      return NextResponse.json(
        { ok: false, error: error?.message },
        { status: 500 },
      );
    }
    await logAudit(adminClient, {
      action: "upload_image",
      entityType: "image",
      entityId: img.id,
      actorId: session.userId,
      actorEmail: session.email,
    });
    uploaded.push({ id: img.id, url });
  }

  return NextResponse.json({ ok: true, images: uploaded });
}
