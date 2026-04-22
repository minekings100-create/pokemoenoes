"use client";

import { useReducedMotion } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from "react";

const MAX_TILT = 18; // deg
const HOVER_SCALE = 1.06;

export function HolographicCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [coarsePointer, setCoarsePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarsePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
    if (reduce || coarsePointer) return;
    const el = wrapRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const glare = el.querySelector<HTMLElement>("[data-holo-glare]");
    const sheen = el.querySelector<HTMLElement>("[data-holo-sheen]");
    if (!card) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 2 * MAX_TILT;
    const rotX = -(py - 0.5) * 2 * MAX_TILT;

    card.style.transition = "transform 50ms ease-out";
    card.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${HOVER_SCALE})`;

    if (glare) {
      glare.style.opacity = "1";
      glare.style.transform = `translateX(${(px - 0.5) * 160}%)`;
    }
    if (sheen) {
      sheen.style.opacity = "0.3";
    }
  }

  function handleMouseLeave() {
    if (reduce || coarsePointer) return;
    const el = wrapRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const glare = el.querySelector<HTMLElement>("[data-holo-glare]");
    const sheen = el.querySelector<HTMLElement>("[data-holo-sheen]");
    if (!card) return;

    card.style.transition = "transform 150ms ease-out";
    card.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
    if (glare) {
      glare.style.opacity = "0";
      glare.style.transform = "translateX(0%)";
    }
    if (sheen) sheen.style.opacity = "0";
  }

  // Reduced motion OR touch device: just render children with active:scale feedback
  if (reduce || coarsePointer) {
    return (
      <div className={`transition-transform active:scale-[0.97] ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{ perspective: "1200px" }}
    >
      <div
        className="relative overflow-hidden rounded-xl"
        style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      >
        {children}

        {/* Holographic glare strip — moves horizontally with mouse X */}
        <div
          data-holo-glare
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity"
          style={{
            background:
              "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.6) 50%, transparent 70%)",
            mixBlendMode: "overlay",
            opacity: 0,
          }}
        />

        {/* Rainbow sheen — fades in on hover */}
        <div
          data-holo-sheen
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
          style={{
            background:
              "conic-gradient(from 0deg, #ff006e, #ffd60a, #06ffa5, #00b4d8, #a855f7, #ff006e)",
            mixBlendMode: "color-dodge",
            opacity: 0,
          }}
        />
      </div>
    </div>
  );
}
