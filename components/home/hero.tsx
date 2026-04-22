import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FloatingOrb } from "@/components/animations/floating-orb";
import { LightningParticles } from "@/components/animations/lightning-particles";

export function Hero() {
  return (
    <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 py-20 md:px-6">
      <FloatingOrb className="-top-24 left-1/2 -translate-x-1/2" size={720} />
      <LightningParticles />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" />
          Launch Collection 2026
        </div>
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground md:text-6xl lg:text-7xl">
          Jouw <span className="text-primary">Pokémon TCG</span> thuisbasis
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
          Sealed boosters, packs en tins. Losse kaarten — raw én graded.
          Alles uit eigen voorraad, vanuit Nederland verzonden.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button render={<Link href="/shop" />} size="lg">
            Shop bekijken
          </Button>
          <Button
            render={<Link href="/shop?type=single" />}
            size="lg"
            variant="ghost"
          >
            Losse kaarten
          </Button>
        </div>
      </div>
    </section>
  );
}
