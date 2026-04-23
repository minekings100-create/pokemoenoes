import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "..", ".screenshots");
mkdirSync(outDir, { recursive: true });

const baseUrl = process.env.SHOT_URL ?? "http://localhost:3000";

const pages = [
  { slug: "home", path: "/" },
  { slug: "shop", path: "/shop" },
  { slug: "product-sealed", path: "/product/obsidian-flames-etb-en" },
  { slug: "product-raw", path: "/product/charizard-ex-obsidian-flames" },
  { slug: "product-graded", path: "/product/charizard-ex-obf-graded" },
];

const viewports = [
  { name: "light", color: "light", width: 1440, height: 900 },
  { name: "dark", color: "dark", width: 1440, height: 900 },
  { name: "mobile-light", color: "light", width: 390, height: 844 },
  { name: "mobile-dark", color: "dark", width: 390, height: 844 },
];

const browser = await chromium.launch();

for (const p of pages) {
  for (const v of viewports) {
    const context = await browser.newContext({
      viewport: { width: v.width, height: v.height },
      colorScheme: v.color,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(baseUrl + p.path, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(1500);
    const stem = `${p.slug}-${v.name}`;
    const out = path.join(outDir, `${stem}.png`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`wrote ${out}`);

    const fullOut = path.join(outDir, `${stem}-full.png`);
    await page.screenshot({ path: fullOut, fullPage: true });
    console.log(`wrote ${fullOut}`);

    await context.close();
  }
}

await browser.close();
console.log("done");
