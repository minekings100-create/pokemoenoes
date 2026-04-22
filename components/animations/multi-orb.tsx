"use client";

import { motion, useReducedMotion } from "framer-motion";

type OrbConfig = {
  size: number;
  color: string; // background gradient
  top: string;
  left: string;
  opacity: number;
  duration: number;
  yKeyframes: number[];
  xKeyframes: number[];
};

const ORBS: OrbConfig[] = [
  {
    size: 360,
    color: "radial-gradient(circle at 30% 30%, #FFD60A 0%, transparent 70%)",
    top: "-10%",
    left: "8%",
    opacity: 0.4,
    duration: 9,
    yKeyframes: [0, -30, 20, 0],
    xKeyframes: [0, 15, -10, 0],
  },
  {
    size: 440,
    color: "radial-gradient(circle at 40% 40%, #A855F7 0%, transparent 70%)",
    top: "20%",
    left: "60%",
    opacity: 0.35,
    duration: 11,
    yKeyframes: [0, 25, -20, 0],
    xKeyframes: [0, -20, 10, 0],
  },
  {
    size: 200,
    color: "radial-gradient(circle at 50% 50%, #FF006E 0%, transparent 70%)",
    top: "45%",
    left: "35%",
    opacity: 0.25,
    duration: 13,
    yKeyframes: [0, 30, -15, 0],
    xKeyframes: [0, 20, -25, 0],
  },
];

export function MultiOrb({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}
    >
      {ORBS.map((o, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{
            width: o.size,
            height: o.size,
            top: o.top,
            left: o.left,
            opacity: o.opacity,
            background: o.color,
            willChange: "transform",
          }}
          animate={
            reduce
              ? undefined
              : {
                  x: o.xKeyframes,
                  y: o.yKeyframes,
                }
          }
          transition={{
            duration: o.duration,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
