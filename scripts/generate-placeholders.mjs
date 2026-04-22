import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(__dirname, "..", "public", "placeholders");
mkdirSync(out, { recursive: true });

// [slug, label line 1, label line 2, aspect]
const items = [
  ["151-booster-box-en", "151", "BOOSTER BOX", "card"],
  ["obsidian-flames-etb-en", "OBF", "ELITE TRAINER BOX", "card"],
  ["paradox-rift-bundle-en", "PAR", "BOOSTER BUNDLE", "card"],
  ["crown-zenith-etb-en", "CRZ", "ELITE TRAINER BOX", "card"],
  ["evolving-skies-pack-en", "EVS", "BOOSTER PACK", "card"],
  ["vstar-universe-box-jp", "VSU", "BOOSTER BOX (JP)", "card"],
  ["charizard-ex-obsidian-flames", "OBF 125", "CHARIZARD EX", "card"],
  ["mew-ex-151", "151 193", "MEW EX", "card"],
  ["pikachu-v-crown-zenith", "CRZ 049", "PIKACHU V", "card"],
  ["rayquaza-vmax-evolving-skies", "EVS 218", "RAYQUAZA VMAX", "card"],
  ["charizard-base-set-wotc", "BASE 4", "CHARIZARD", "card"],
  ["charizard-ex-psa10", "PSA 10", "CHARIZARD EX • OBF", "card"],
  ["mew-ex-cgc95", "CGC 9.5", "MEW EX • 151", "card"],
  ["charizard-base-psa9", "PSA 9", "CHARIZARD • BASE", "card"],
  ["preorder-placeholder-1", "?", "BINNENKORT", "card"],
  ["preorder-placeholder-2", "?", "BINNENKORT", "card"],
  ["preorder-placeholder-3", "?", "BINNENKORT", "card"],
];

const svg = (label1, label2, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label1} ${label2}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFD60A"/>
      <stop offset="60%" stop-color="#A855F7"/>
      <stop offset="100%" stop-color="#0A0A0F"/>
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <rect width="${w}" height="${h}" fill="url(#grid)"/>
  <g font-family="-apple-system, system-ui, sans-serif" fill="#ffffff" text-anchor="middle">
    <text x="${w/2}" y="${h/2 - 20}" font-size="${Math.round(w * 0.08)}" font-weight="700" letter-spacing="2">${label1}</text>
    <text x="${w/2}" y="${h/2 + 40}" font-size="${Math.round(w * 0.04)}" font-weight="500" letter-spacing="3" opacity="0.85">${label2}</text>
  </g>
</svg>
`;

const sizeFor = (aspect) => {
  if (aspect === "booster") return [800, 600];
  if (aspect === "square") return [600, 600];
  return [600, 800];
};

for (const [slug, l1, l2, aspect] of items) {
  const [w, h] = sizeFor(aspect);
  writeFileSync(path.join(out, `${slug}.svg`), svg(l1, l2, w, h));
  console.log(`wrote ${slug}.svg`);
}

console.log(`\nGenerated ${items.length} placeholder SVGs in ${out}`);
