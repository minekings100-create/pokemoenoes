"use client";

import { useEffect, useState } from "react";

/**
 * Video background for the sticky header.
 *
 * Behavior:
 *  - Desktop + motion-OK: plays /videos/header-bg.webm (fallback .mp4),
 *    opacity 0.4, behind header content (z-index: -1 paints after header
 *    bg/border but before in-flow descendants per CSS stacking rules).
 *  - Mobile (<768px) OR prefers-reduced-motion: video is NOT rendered.
 *    A subtle yellow→purple gradient provides brand flavor instead.
 *  - Video files missing entirely: <video> sources 404 silently, gradient
 *    shows through. No broken state.
 */
export function HeaderVideoBackground() {
  const [shouldShowVideo, setShouldShowVideo] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    setShouldShowVideo(!reduce && !mobile);

    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = () =>
      setShouldShowVideo(
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
          !mq.matches,
      );
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        zIndex: -1,
        background:
          "linear-gradient(90deg, transparent 0%, rgba(255,214,10,0.04) 35%, rgba(168,85,247,0.05) 65%, transparent 100%)",
      }}
    >
      {shouldShowVideo ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        >
          <source src="/videos/header-bg.webm" type="video/webm" />
          <source src="/videos/header-bg.mp4" type="video/mp4" />
        </video>
      ) : null}
    </div>
  );
}
