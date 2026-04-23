"use client";

import Image from "next/image";
import { useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

type Img = { url: string; alt: string };

export function ImageGallery({ images }: { images: Img[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [emblaRef] = useEmblaCarousel({ loop: false });

  if (images.length === 0) {
    return (
      <div className="aspect-[3/4] w-full rounded-xl border bg-muted" />
    );
  }

  const active = images[activeIdx] ?? images[0]!;

  return (
    <div className="space-y-3">
      {/* Desktop: single hero with hover-zoom */}
      <div className="group relative hidden aspect-[3/4] w-full overflow-hidden rounded-xl border bg-muted md:block">
        <Image
          src={active.url}
          alt={active.alt}
          fill
          sizes="(max-width: 1280px) 50vw, 40vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          priority
        />
      </div>

      {/* Mobile: swipeable carousel */}
      <div className="overflow-hidden rounded-xl border md:hidden" ref={emblaRef}>
        <div className="flex">
          {images.map((img) => (
            <div
              key={img.url}
              className="relative aspect-[3/4] min-w-0 flex-[0_0_100%] bg-muted"
            >
              <Image src={img.url} alt={img.alt} fill sizes="100vw" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (
        <div className="hidden gap-2 md:flex">
          {images.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setActiveIdx(i)}
              className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-md border transition-colors ${
                i === activeIdx
                  ? "border-primary"
                  : "border-transparent hover:border-foreground/30"
              }`}
              aria-label={`Afbeelding ${i + 1}`}
              aria-current={i === activeIdx ? "true" : undefined}
            >
              <Image src={img.url} alt={img.alt} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
