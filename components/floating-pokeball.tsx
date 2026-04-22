"use client";

import { motion, useReducedMotion } from "framer-motion";

export function FloatingPokeball() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute -z-10 hidden size-64 rounded-full opacity-60 blur-3xl md:block"
      style={{
        background:
          "radial-gradient(circle at 30% 30%, var(--brand-yellow) 0%, var(--brand-purple) 60%, transparent 80%)",
        top: "20%",
        left: "50%",
        translateX: "-50%",
      }}
      animate={
        reduce
          ? undefined
          : {
              y: [0, -20, 0],
              rotate: [0, 6, 0],
            }
      }
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}
