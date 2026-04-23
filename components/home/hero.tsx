"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MultiOrb } from "@/components/animations/multi-orb";
import { ParticleField } from "@/components/animations/particle-field";
import { VideoBackground } from "@/components/animations/video-background";

type HeroBg = "charizard" | "squirtle";
const STORAGE_KEY = "pokemoenoes:hero-bg";

const VIDEO_MAP: Record<HeroBg, string> = {
  charizard: "/videos/charizard-header-bg.mp4",
  squirtle: "/videos/squirtle-header-bg.mp4",
};

export function Hero() {
  const [bg, setBg] = useState<HeroBg>("charizard");
  const [showSelector, setShowSelector] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // Canonical hydration pattern: read storage client-side and sync state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === "charizard" || stored === "squirtle") setBg(stored);
    } catch {
      // localStorage unavailable — ignore, use default
    }

    function check() {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const mobile = window.matchMedia("(max-width: 768px)").matches;
      setShowSelector(!reduce && !mobile);
    }
    check();
    const mq = window.matchMedia("(max-width: 768px)");
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  function pick(next: HeroBg) {
    setBg(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  return (
    <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 py-20 md:px-6">
      {/* z-0: full-bleed video */}
      <VideoBackground src={VIDEO_MAP[bg]} opacity={0.5} />

      {/* z-1: overlay gradient for text legibility */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-black/35 dark:to-black/15"
      />

      {/* z-2: accents */}
      <MultiOrb />
      <ParticleField />

      {/* z-10: content */}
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

      {showSelector ? (
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 text-[11px] uppercase tracking-[0.2em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
          <button
            type="button"
            onClick={() => pick("charizard")}
            className={`transition-all ${
              bg === "charizard"
                ? "font-semibold text-orange-500 underline underline-offset-[6px] decoration-orange-500/70"
                : "text-orange-400/70 hover:text-orange-400"
            }`}
            aria-pressed={bg === "charizard"}
          >
            Team Charizard
          </button>
          <span className="text-white/40" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={() => pick("squirtle")}
            className={`transition-all ${
              bg === "squirtle"
                ? "font-semibold text-sky-400 underline underline-offset-[6px] decoration-sky-400/70"
                : "text-sky-300/70 hover:text-sky-300"
            }`}
            aria-pressed={bg === "squirtle"}
          >
            Team Squirtle
          </button>
        </div>
      ) : null}
    </section>
  );
}
