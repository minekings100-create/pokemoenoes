"use client";

import { motion, useReducedMotion } from "framer-motion";

export function AnimatedHeaderBg() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-60 w-60 rounded-full blur-3xl"
      style={{
        background:
          "radial-gradient(circle at 50% 50%, #FFD60A 0%, transparent 70%)",
        opacity: 0.15,
        willChange: "transform",
      }}
      animate={
        reduce
          ? undefined
          : {
              x: ["-20%", "120%"],
            }
      }
      transition={{
        duration: 20,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}
