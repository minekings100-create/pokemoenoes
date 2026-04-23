"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminTopbar({ email }: { email: string }) {
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }
  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4">
      <div className="text-sm text-muted-foreground">{email}</div>
      <Button variant="ghost" size="sm" onClick={logout}>
        <LogOut className="mr-1 size-4" />
        Uitloggen
      </Button>
    </header>
  );
}
