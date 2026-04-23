"use client";

import { useActionState } from "react";
import { bootstrapAction, type BootstrapResult } from "./action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BootstrapForm() {
  const [state, formAction, pending] = useActionState<BootstrapResult | null, FormData>(
    bootstrapAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Wachtwoord</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
        />
        <p className="text-xs text-muted-foreground">
          Minimaal 12 tekens. Bewaar in password manager — er is géén reset-flow
          voordat er een tweede owner bestaat.
        </p>
      </div>
      {state && !state.ok ? (
        <p role="alert" className="rounded bg-destructive/10 p-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Aanmaken…" : "Maak owner-account"}
      </Button>
    </form>
  );
}
