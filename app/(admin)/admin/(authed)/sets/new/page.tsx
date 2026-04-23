import { SetForm } from "@/components/admin/set-form";

export default function NewSetPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Nieuwe set</h1>
      <SetForm initial={{}} />
    </div>
  );
}
