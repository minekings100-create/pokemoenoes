import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  deleteProductImageFile,
  storagePathFromUrl,
} from "@/lib/admin/storage";
import { logAudit } from "@/lib/admin/audit";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdmin();
  const { id } = await params;
  const client = createSupabaseAdminClient();
  const { data: img } = await client
    .from("product_images")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!img) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
  const path = storagePathFromUrl(img.url);
  if (path) await deleteProductImageFile(path);
  await client.from("product_images").delete().eq("id", id);
  await logAudit(client, {
    action: "delete",
    entityType: "image",
    entityId: id,
    actorId: session.userId,
    actorEmail: session.email,
  });
  return NextResponse.json({ ok: true });
}
