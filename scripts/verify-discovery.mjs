// Serve the production build first. Set REVIEW_DIR to retain the inspected frames.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const output = process.env.REVIEW_DIR;
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const devices = [
  { name: "desktop", viewport: { width: 1440, height: 900 } },
  { name: "phone", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const beats = [
  ["See The Work", "A company visit shows you the work up close."],
  ["Shadow The Work", "A job shadow lets you see what the work is actually like."],
  ["Try The Work", "A hands-on workshop lets you find out what you can do."],
];
const report = { browser: browser.version(), frames: [], accessibility: [], fallbacks: [], errors: [] };

async function capture(page, dir, name) {
  if (!output) return;
  await mkdir(path.join(output, dir), { recursive: true });
  await page.screenshot({ path: path.join(output, dir, name + ".png") });
}

async function go(page, y) {
  await page.evaluate(top => scrollTo({ top, behavior: "instant" }), y);
  await page.waitForTimeout(550);
}

async function audit(page, label) {
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: axe });
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return result.violations.map(v => ({ rule: v.id, targets: v.nodes.map(n => n.target) }));
  });
  report.accessibility.push({ label, issues });
  assert.deepEqual(issues, [], label + " accessibility");
}

// Read only the renderer's transparent ink buffer. This catches an opaque caption
// hiding the brain in the composite as well as genuine collisions with a text line.
async function clearance(page) {
  return page.evaluate(() => {
    const raw = document.querySelector(".ld-canvas");
    const surface = document.createElement("canvas");
    surface.width = Math.ceil(innerWidth / 3);
    surface.height = Math.ceil(innerHeight / 3);
    const ctx = surface.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(raw, 0, 0, surface.width, surface.height);
    const pixels = ctx.getImageData(0, 0, surface.width, surface.height).data;
    const sx = surface.width / innerWidth, sy = surface.height / innerHeight;
    let collisions = 0, textSamples = 0, inkSamples = 0;
    const overlaps = [];
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 48) inkSamples++;
    const selector = ".ld-copy :is(h1,p,a), .mind-caption[data-current] :is(h2,h3,p,figcaption)";
    const header = document.querySelector(".ld-head").getBoundingClientRect().bottom;
    for (const el of document.querySelectorAll(selector)) {
      if (Number(getComputedStyle(el).opacity) < .1) continue;
      let hits = 0;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const r of range.getClientRects()) {
          const top = Math.max(header, r.top, 0), bottom = Math.min(innerHeight, r.bottom);
          for (let y = Math.ceil(top * sy); y < Math.floor(bottom * sy); y++) {
            for (let x = Math.max(0, Math.ceil(r.left * sx)); x < Math.min(surface.width, Math.floor(r.right * sx)); x++) {
              textSamples++;
              if (pixels[(y * surface.width + x) * 4 + 3] > 48) hits++;
            }
          }
        }
      }
      if (hits) overlaps.push(el.textContent.trim().slice(0, 36));
      collisions += hits;
    }
    return { inkSamples, textSamples, collisions, overlaps };
  });
}

async function verifyLive(device, theme) {
  const page = await browser.newPage({ viewport: device.viewport, isMobile: device.isMobile, hasTouch: device.hasTouch });
  const label = device.name + "-" + theme;
  page.on("pageerror", e => report.errors.push(String(e)));
  page.on("console", msg => { if (msg.type() === "error") report.errors.push(msg.text()); });
  try {
    await page.goto(base + "/?capture=1&theme=" + theme);
    await page.mouse.wheel(0, 10);
    await page.waitForSelector("html.rq-gl-on[data-story=on]", { state: "attached" });
    await page.evaluate(() => document.fonts.ready);
    const { height, baseY, unit } = await page.evaluate(() => {
      const track = document.querySelector("#exposure");
      return { height: innerHeight, baseY: track.getBoundingClientRect().top + scrollY,
        unit: (track.offsetHeight - document.querySelector(".mind-sheet").offsetHeight) / 4.5 };
    });
    const articles = page.locator("#exposure article");
    assert.equal(await articles.count(), 3);
    for (const [i, [title, description]] of beats.entries()) {
      assert.equal(await articles.nth(i).locator("h3").textContent(), title);
      assert.equal(await articles.nth(i).locator(".mind-description").textContent(), description);
    }
    assert.equal(await articles.locator("a,button,[role=button],[role=link]").count(), 0);
    const frames = [
      ["hero", 0, -1], ["handoff-early", baseY * .35, -1], ["handoff-middle", baseY * .6, -1],
      ["handoff-late", baseY * .85, -1], ["introduction", baseY + .15 * unit, -1],
      ["incoming", baseY + .79 * unit, 0], ["discovery", baseY + 1.32 * unit, 0],
      ["forming-pathways", baseY + 1.86 * unit, 1], ["understanding", baseY + 2.32 * unit, 1],
      ["converging", baseY + 2.90 * unit, 2], ["recognition", baseY + 3.32 * unit, 2],
      ["rising", baseY + 3.88 * unit, 3], ["strength", baseY + 4.32 * unit, 3],
    ];
    for (const [key, y, beat] of frames) {
      await go(page, y);
      assert.equal(await page.locator("#exposure").getAttribute("data-beat"), String(beat), label + " " + key);
      const samples = await clearance(page);
      report.frames.push({ label, key, ...samples });
      assert.equal(samples.collisions, 0, label + " " + key + " ink over " + samples.overlaps);
      if (beat >= 0) {
        assert.ok(samples.inkSamples > 300, label + " empty brain");
        const rect = await page.locator(".mind-caption[data-current]").boundingBox();
        assert.ok(rect.y >= 0 && rect.y + rect.height < height, label + " caption outside viewport");
      }
      const settled = ["discovery", "understanding", "recognition", "strength"].includes(key);
      await capture(page, settled ? "stills" : "intermediate", label + "-" + key);
    }
    const middle = baseY + 2.32 * unit;
    await page.mouse.wheel(0, -2 * unit);
    await page.waitForFunction(() => document.querySelector("#exposure").dataset.beat === "1");
    await go(page, middle);
    await audit(page, label);
    const study = page.locator("[data-study='1']");
    const frozen = await study.evaluate(el => el.toDataURL());
    await go(page, baseY + 1.32 * unit);
    await go(page, middle);
    assert.equal(await study.evaluate(el => el.toDataURL()), frozen, label + " reverse redraw");
    const control = page.locator(".ld-pause");
    await control.focus();
    await page.keyboard.press("Space");
    await page.waitForSelector("html.rq-paused", { state: "attached" });
    await go(page, baseY + 1.55 * unit);
    assert.equal(await study.evaluate(el => el.toDataURL()), frozen, label + " pause should settle the plate");
    await page.keyboard.press("Space");
    await page.waitForSelector("html:not(.rq-paused)", { state: "attached" });
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press("PageDown");
    await page.waitForFunction(y => scrollY > y + 10, before);
    assert.equal(await page.locator("#header-join").getAttribute("href"), "#join");
    console.log(label, "passed");
  } finally { await page.close(); }
}

async function verifyStatic(mode, theme, device) {
  const options = { viewport: device.viewport, isMobile: device.isMobile, hasTouch: device.hasTouch,
    reducedMotion: mode === "reduced" ? "reduce" : "no-preference", javaScriptEnabled: mode !== "no-script" };
  const page = await browser.newPage(options);
  const label = device.name + "-" + theme + "-" + mode;
  try {
    if (mode === "no-webgl") await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes("webgl") ? null : getContext.call(this, type, ...args);
      };
    });
    await page.goto(base + "/?theme=" + theme);
    if (mode !== "no-script") {
      await page.mouse.wheel(0, 15);
      await page.waitForSelector("html[data-mind-static]", { state: "attached" });
    }
    const plates = page.locator(".mind-static-art");
    const backgrounds = await plates.evaluateAll(els => els.map(el => ({
      url: getComputedStyle(el).backgroundImage, x: getComputedStyle(el).backgroundPositionX,
      visible: el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0,
    })));
    assert.equal(backgrounds.length, 4);
    assert.ok(backgrounds.every(el => el.visible && el.url.includes("discovery-")));
    assert.equal(new Set(backgrounds.map(el => el.x)).size, 4);
    assert.equal(await page.locator(".mind-caption[data-caption='0'] h3").textContent(), beats[0][0]);
    assert.ok(await page.locator(".particle-study").evaluateAll(els => els.every(el =>
      el.hasAttribute("data-painted") || getComputedStyle(el).backgroundImage.includes("studies-"))));
    await page.locator(".mind-caption[data-caption='1']").evaluate(el =>
      window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 90, behavior: "instant" }));
    await capture(page, "fallbacks", label);
    if (mode !== "no-script") await audit(page, label);
    report.fallbacks.push(label);
    console.log(label, "passed");
  } finally { await page.close(); }
}

try {
  for (const device of devices) for (const theme of ["light", "dark"]) await verifyLive(device, theme);
  for (const device of devices) {
    await verifyStatic("reduced", "dark", device);
    await verifyStatic("no-webgl", "light", device);
  }
  await verifyStatic("no-script", "light", devices[1]);
  await verifyStatic("compact", "light", { name: "landscape", viewport: { width: 844, height: 390 } });
  assert.deepEqual(report.errors, []);
} finally {
  if (output) {
    await mkdir(output, { recursive: true });
    await writeFile(path.join(output, "browser-verification.json"), JSON.stringify(report, null, 2) + "\n");
  }
  await browser.close();
}
