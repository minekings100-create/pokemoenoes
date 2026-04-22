"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

type Bolt = { id: number; x: number; delay: number; height: number; color: string };

function generateBolts(count: number): Bolt[] {
  const colors = ["var(--brand-yellow)", "var(--brand-purple)"];
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 4,
    height: 40 + Math.random() * 80,
    color: colors[i % 2]!,
  }));
}

export function LightningParticles({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [bolts, setBolts] = useState<Bolt[] | null>(null);

  useEffect(() => {
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    setBolts(generateBolts(isMobile ? 6 : 12));
  }, []);

  if (reduce || !bolts) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}
    >
      {bolts.map((b) => (
        <motion.div
          key={b.id}
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.7, 0], y: [0, -40] }}
          transition={{
            duration: 3 + Math.random() * 2,
            delay: b.delay,
            repeat: Infinity,
            repeatDelay: 2 + Math.random() * 3,
            ease: "easeOut",
          }}
          className="absolute w-[2px] rounded-full"
          style={{
            left: `${b.x}%`,
            bottom: "10%",
            height: `${b.height}px`,
            background: `linear-gradient(to top, ${b.color}, transparent)`,
            filter: "blur(0.5px)",
          }}
        />
      ))}
    </div>
  );
}
