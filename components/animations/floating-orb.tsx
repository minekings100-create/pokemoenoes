"use client";

import { motion, useReducedMotion } from "framer-motion";

export function FloatingOrb({
  className = "",
  size = 480,
}: {
  className?: string;
  size?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute rounded-full opacity-40 blur-3xl ${className}`}
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 30% 30%, var(--brand-yellow) 0%, var(--brand-purple) 55%, transparent 80%)",
      }}
      animate={
        reduce
          ? undefined
          : {
              y: [0, -30, 0],
              rotate: [0, 8, 0],
              scale: [1, 1.05, 1],
            }
      }
      transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
