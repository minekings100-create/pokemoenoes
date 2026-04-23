import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { SetForm } from "@/components/admin/set-form";

export default async function EditSetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = createSupabaseAdminClient();
  const { data: set } = await client
    .from("sets")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!set) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{set.name} bewerken</h1>
      <SetForm initial={set} />
    </div>
  );
}
