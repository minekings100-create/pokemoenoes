"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { waitlistSchema, type WaitlistInput } from "@/lib/validation/waitlist";

export function WaitlistForm() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistInput>({
    resolver: zodResolver(waitlistSchema),
    defaultValues: { email: "", consent: false },
  });

  const consent = watch("consent");

  async function onSubmit(data: WaitlistInput) {
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.status === 429) {
        toast.error("Even geduld — te veel pogingen. Probeer over een minuut opnieuw.");
        return;
      }
      if (!res.ok) {
        toast.error("Er ging iets mis. Probeer het later opnieuw.");
        return;
      }
      setSubmitted(true);
    } catch {
      toast.error("Kon geen verbinding maken. Controleer je internet.");
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border bg-background/50 p-6 text-center backdrop-blur">
        <p className="text-lg font-medium text-foreground">
          Bedankt! Je staat op de lijst.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Zodra we live gaan krijg je een bericht.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="w-full max-w-md space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-foreground">
          E-mail
        </Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="jouw@email.nl"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p role="alert" className="text-sm text-red-500">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5">
        <Checkbox
          id="consent"
          checked={consent === true}
          onCheckedChange={(checked) =>
            setValue("consent", checked === true, { shouldValidate: true })
          }
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.consent)}
        />
        <Label
          htmlFor="consent"
          className="text-sm leading-5 text-muted-foreground"
        >
          Ik ga akkoord met opslag van mijn e-mail voor een launch-melding.
        </Label>
      </div>
      {errors.consent && (
        <p role="alert" className="text-sm text-red-500">
          {errors.consent.message}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Bezig..." : "Zet me op de lijst"}
      </Button>
    </form>
  );
}
