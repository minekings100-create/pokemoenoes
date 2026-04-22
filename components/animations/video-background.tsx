"use client";

import { useEffect, useState } from "react";

type Props = {
  src?: string;
  webmSrc?: string;
  opacity?: number;
  className?: string;
};

/**
 * Full-bleed video background. Renders nothing on mobile (< 768px) or when
 * prefers-reduced-motion is set — callers should ensure a sensible fallback
 * (gradient, orbs, or plain bg) sits below this component in the stacking order.
 */
export function VideoBackground({
  src = "/videos/header-bg.mp4",
  webmSrc,
  opacity = 0.5,
  className = "",
}: Props) {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    function check() {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const mobile = window.matchMedia("(max-width: 768px)").matches;
      setShouldShow(!reduce && !mobile);
    }
    check();
    const mq = window.matchMedia("(max-width: 768px)");
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  if (!shouldShow) return null;

  // key={src} forces React to unmount + remount the <video> element when the
  // source changes. HTML <video> does not automatically reload when its
  // <source> src attribute changes — remounting gives us a clean reload
  // without manually calling video.load() + tracking refs.
  return (
    <video
      key={src}
      aria-hidden
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      disableRemotePlayback
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${className}`}
      style={{ opacity }}
    >
      {webmSrc ? <source src={webmSrc} type="video/webm" /> : null}
      <source src={src} type="video/mp4" />
    </video>
  );
}
