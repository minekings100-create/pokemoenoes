"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

export function ScrollFollower() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ["10vh", "80vh"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (reduce) return null;

  if (isMobile) {
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-6 right-6 h-10 w-10"
        style={{
          background: "var(--brand-yellow)",
          maskImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M13 2 3 14h7l-1 8 10-12h-7z'/></svg>\")",
          maskRepeat: "no-repeat",
          maskPosition: "center",
          maskSize: "contain",
        }}
      />
    );
  }

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed right-6 z-20 h-14 w-14"
      style={{
        y,
        rotate,
        background: "linear-gradient(135deg, var(--brand-yellow), var(--brand-purple))",
        maskImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M13 2 3 14h7l-1 8 10-12h-7z'/></svg>\")",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        maskSize: "contain",
        filter: "drop-shadow(0 0 12px var(--brand-yellow))",
      }}
    />
  );
}
