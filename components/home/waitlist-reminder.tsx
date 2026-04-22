import Link from "next/link";
import { Button } from "@/components/ui/button";

export function WaitlistReminder() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6">
      <div className="rounded-2xl border bg-card/40 p-8 text-center">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Mis geen drop</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
          Meld je aan voor de launch-lijst en ontvang als eerste een bericht wanneer we live gaan.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/#waitlist">Inschrijven</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
