// Share card and touch icon, taken from the site itself. Run `npm run build && npm run preview` first.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const full = process.env.FULL_SITE === "true";
const [og, touch, icon] = full ? ["og-image.png", "apple-touch-icon.png", "favicon.svg"] : ["launch-og.jpg", "launch-touch-icon.png", "launch-icon.svg"];
const base = process.env.SITE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(base, { waitUntil: "load" });
await page.addStyleTag({ content: full ? ".top,.actions{display:none!important}.hero-foot p{font-size:29px!important;font-weight:600;max-width:none!important}" : ".btn,.soon,.hero p:not(.turn){display:none!important}.hero{padding:60px 0 0!important;min-height:630px!important;width:760px!important;margin-left:64px!important}.top{padding:0 64px!important}.hero h1{font-size:100px!important}.hero .turn{font-size:44px!important}" });
await page.waitForTimeout(full ? 9000 : 2500);
await page.screenshot({ path: path.join(root, "public", og), ...(full ? { type: "png" } : { type: "jpeg", quality: 86 }) });
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${fs.readFileSync(path.join(root, `public/${icon}`), "utf8")}`);
await page.screenshot({ path: path.join(root, "public", touch), type: "png" });
await browser.close();
console.log(`wrote ${og} and ${touch}`);
