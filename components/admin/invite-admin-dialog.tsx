"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteAdminAction } from "@/app/(admin)/admin/(authed)/admins/actions";

export function InviteAdminDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff" | "owner">("admin");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await inviteAdminAction({ email, role });
    setBusy(false);
    if (res.ok) {
      toast.success("Invite verstuurd");
      setOpen(false);
      setEmail("");
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button>Admin toevoegen</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nieuwe admin uitnodigen</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label>E-mail</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Rol</Label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          <p className="text-xs text-muted-foreground">
            Supabase stuurt een invite-mail met magic link — de ontvanger kiest
            zelf een wachtwoord en is daarna ingelogd.
          </p>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Versturen…" : "Invite versturen"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
