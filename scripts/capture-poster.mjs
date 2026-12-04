// Capture the reduced-motion hero still from the live brain.
// Desktop only by default (phone posters wait for the 24k-point pass).
//   npm run build && npm run preview
//   node scripts/capture-poster.mjs
//   node scripts/capture-poster.mjs --all
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const all = process.argv.includes("--all");
const outDir = path.resolve("public/landing");
const srcDir = process.env.POSTER_SRC || "/tmp/hc-poster-src";
fs.mkdirSync(srcDir, { recursive: true });

const variants = [
  { theme: "light", size: "d", w: 1440, h: 900, dw: 998, dh: 811, mobile: false },
  { theme: "dark", size: "d", w: 1440, h: 900, dw: 998, dh: 811, mobile: false },
];
if (all) {
  variants.push(
    { theme: "light", size: "m", w: 390, h: 844, dw: 680, dh: 589, mobile: true },
    { theme: "dark", size: "m", w: 390, h: 844, dw: 680, dh: 589, mobile: true },
  );
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--font-render-hinting=none"],
});

for (const variant of variants) {
  const ctx = await browser.newContext({
    viewport: { width: variant.w, height: variant.h },
    deviceScaleFactor: 2,
    ...(variant.mobile ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await ctx.newPage();
  const tier = variant.size === "m" ? "A" : "A";
  await page.goto(`${base}/?capture=1&tier=${tier}&theme=${variant.theme}`, { waitUntil: "load", timeout: 60000 });
  await page.waitForSelector("html.rq-gl-on", { timeout: 30000 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.mouse.move(0, 0);
  await page.addStyleTag({
    content: `html,body,.ld,.ld-hero,.ld-stage{background:transparent !important}
      .ld-head,.ld-copy,.ld-poster,.mind-hero-art picture,.ld-pause,.ld-grain,.ld-audience{visibility:hidden !important}`,
  });
  const box = await page.locator(".mind-hero-art").boundingBox();
  if (!box) throw new Error("missing .mind-hero-art");
  const aspect = variant.dw / variant.dh;
  const height = box.height;
  const width = height * aspect;
  const clip = {
    x: Math.max(0, box.x + box.width / 2 - width / 2),
    y: Math.max(0, box.y),
    width: Math.min(width, variant.w),
    height: Math.min(height, variant.h - box.y),
  };
  const png = await page.screenshot({ clip, omitBackground: true, type: "png" });
  const name = `poster-${variant.theme}-${variant.size}`;
  fs.writeFileSync(path.join(srcDir, `${name}.png`), png);
  const encoded = await page.evaluate(async ({ b64, dw, dh }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = new OffscreenCanvas(dw, dh);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, dw, dh);
    ctx.drawImage(img, 0, 0, dw, dh);
    const out = [];
    for (const quality of [0.86, 0.82, 0.78]) {
      const blob = await canvas.convertToBlob({ type: "image/webp", quality });
      out.push({ quality, bytes: [...new Uint8Array(await blob.arrayBuffer())] });
    }
    return out;
  }, { b64: png.toString("base64"), dw: variant.dw, dh: variant.dh });
  const budget = variant.size === "d" ? 110 * 1024 : 80 * 1024;
  const fit = encoded.find((item) => item.bytes.length <= budget) ?? encoded[encoded.length - 1];
  const file = path.join(outDir, `${name}.webp`);
  fs.writeFileSync(file, Buffer.from(fit.bytes));
  console.log(name, fit.bytes.length, "bytes", "quality", fit.quality, fit.bytes.length <= budget ? "within budget" : "over budget at floor 0.78");
  await ctx.close();
}

await browser.close();
