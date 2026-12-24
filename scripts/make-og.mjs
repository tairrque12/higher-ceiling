// Share card and touch icon, taken from the site itself. Run `npm run build && npm run preview` first.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const base = process.env.SITE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(base, { waitUntil: "load" });
await page.addStyleTag({ content: ".top,.actions{display:none!important}.hero-foot p{font-size:29px!important;font-weight:600;max-width:none!important}" });
await page.waitForTimeout(9000);
await page.screenshot({ path: path.join(root, "public", "og-image.png"), type: "png" });
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${fs.readFileSync(path.join(root, "public/favicon.svg"), "utf8")}`);
await page.screenshot({ path: path.join(root, "public", "apple-touch-icon.png"), type: "png" });
await browser.close();
console.log("wrote og-image.png and apple-touch-icon.png");
