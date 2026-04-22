import { BrandMark } from "@/components/brand-mark";
import { FloatingPokeball } from "@/components/floating-pokeball";
import { ThemeToggle } from "@/components/theme-toggle";
import { WaitlistForm } from "@/components/waitlist-form";

export default function Page() {
  const year = new Date().getFullYear();

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      <FloatingPokeball />

      <header className="flex items-center justify-between px-6 py-5 md:px-10">
        <BrandMark />
        <ThemeToggle />
      </header>

      <section className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center md:px-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" />
          Binnenkort verkrijgbaar
        </div>

        <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight text-foreground md:text-6xl">
          De Nederlandse thuisbasis voor{" "}
          <span className="text-primary">Pokémon TCG</span>.
        </h1>

        <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
          Sealed boosters, packs en tins. Losse kaarten — raw én graded.
          Laat je e-mail achter en we laten je als eerste weten zodra de shop
          opengaat.
        </p>

        <div className="mt-10 w-full max-w-md">
          <WaitlistForm />
        </div>
      </section>

      <footer className="px-6 py-6 text-center text-xs text-muted-foreground md:px-10">
        © {year} Pokemoenoes
      </footer>
    </main>
  );
}
