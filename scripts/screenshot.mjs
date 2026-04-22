import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "..", ".screenshots");
mkdirSync(outDir, { recursive: true });

const url = process.env.SHOT_URL ?? "http://localhost:3000/";

const shots = [
  { name: "home-light", color: "light", width: 1440, height: 900 },
  { name: "home-dark", color: "dark", width: 1440, height: 900 },
  { name: "home-mobile-light", color: "light", width: 390, height: 844 },
  { name: "home-mobile-dark", color: "dark", width: 390, height: 844 },
];

const browser = await chromium.launch();

for (const shot of shots) {
  const context = await browser.newContext({
    viewport: { width: shot.width, height: shot.height },
    colorScheme: shot.color,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1500);
  const out = path.join(outDir, `${shot.name}.png`);
  await page.screenshot({ path: out, fullPage: false });
  console.log(`wrote ${out}`);

  // Full-page variant (captures "Nieuw binnen", Sale, Shop per set etc.)
  const fullOut = path.join(outDir, `${shot.name}-full.png`);
  await page.screenshot({ path: fullOut, fullPage: true });
  console.log(`wrote ${fullOut}`);

  // Desktop: also take a snapshot after hovering over a Chase cards badge
  // to verify the HoverCard popover renders.
  if (shot.width >= 1024) {
    try {
      // Scroll to New Arrivals section
      await page.evaluate(() =>
        document.querySelector("h2")?.scrollIntoView({ block: "start" }),
      );
      await page.waitForTimeout(500);
      const badge = page.locator('[aria-label="Bekijk chase cards uit deze set"]').first();
      await badge.hover({ timeout: 2000 });
      // Wait for HoverCard to mount + open (openDelay=150, then animation)
      await page.waitForTimeout(1200);
      const hoverOut = path.join(outDir, `${shot.name}-chase-hover.png`);
      await page.screenshot({ path: hoverOut, fullPage: false });
      console.log(`wrote ${hoverOut}`);
    } catch (err) {
      console.log(`(skip chase hover for ${shot.name}: ${err.message})`);
    }
  }

  await context.close();
}

await browser.close();
console.log("done");
