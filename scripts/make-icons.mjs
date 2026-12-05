// Genera los iconos PNG de la app a partir de un SVG, usando el Chromium de Playwright.
// Uso: node scripts/make-icons.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "public/icons";
mkdirSync(OUT, { recursive: true });

const svg = (size, pad) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#2F5D50"/>
  <g transform="translate(50 50) scale(${(100 - pad * 2) / 100}) translate(-50 -50)">
    <text x="50" y="69" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif"
      font-size="62" fill="#FAF8F5">E</text>
    <rect x="30" y="76" width="40" height="2.2" rx="1.1" fill="#E3C08F"/>
  </g>
</svg>`;

const targets = [
  { file: "icon-192.png", size: 192, pad: 0 },
  { file: "icon-512.png", size: 512, pad: 0 },
  { file: "maskable-512.png", size: 512, pad: 12 },
  { file: "apple-touch-icon.png", size: 180, pad: 0 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(`<html><body style="margin:0">${svg(t.size, t.pad)}</body></html>`);
  await page.locator("svg").screenshot({ path: `${OUT}/${t.file}` });
  console.log("ok", t.file);
}
await browser.close();
