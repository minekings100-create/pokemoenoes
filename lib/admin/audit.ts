import type { SupabaseClient } from "@supabase/supabase-js";

export type AuditAction =
  | "create" | "update" | "delete" | "activate" | "deactivate"
  | "login" | "logout" | "login_failed"
  | "invite_admin" | "deactivate_admin"
  | "import_csv" | "upload_image" | "reorder_images";

export type AuditEntity =
  | "product" | "variant" | "image" | "set" | "chase_card"
  | "admin_user" | "session" | "import";

type LogInput = {
  action: AuditAction;
  entityType: AuditEntity;
  entityId?: string | null;
  changes?: Record<string, unknown> | null;
  actorId?: string | null;
  actorEmail?: string | null;
};

/**
 * Write an entry to admin_audit_log. Failures are logged but never thrown —
 * audit misses should never break the user-facing action.
 */
export async function logAudit(
  supabase: SupabaseClient,
  input: LogInput,
): Promise<void> {
  const { error } = await supabase.from("admin_audit_log").insert({
    actor_id: input.actorId ?? null,
    actor_email: input.actorEmail ?? null,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    changes: input.changes ?? null,
  });
  if (error) {
    console.error("[audit] insert failed", error, input);
  }
}
