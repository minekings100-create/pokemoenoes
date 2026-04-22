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

  // Desktop viewports also get a Squirtle-variant shot to verify the selector
  // re-loads the video immediately.
  if (shot.width >= 1024) {
    try {
      await page.click('button[aria-pressed]:has-text("Team Squirtle")', {
        timeout: 2000,
      });
      await page.waitForTimeout(1500);
      const squirtleOut = path.join(outDir, `${shot.name}-squirtle.png`);
      await page.screenshot({ path: squirtleOut, fullPage: false });
      console.log(`wrote ${squirtleOut}`);
    } catch (err) {
      console.log(`(skip squirtle variant for ${shot.name}: ${err.message})`);
    }
  }

  await context.close();
}

await browser.close();
console.log("done");
