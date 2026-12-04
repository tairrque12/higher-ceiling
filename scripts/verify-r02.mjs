import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const preview = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  stdio: "inherit",
});

const failures = [];
function fail(message) {
  failures.push(message);
  console.error("FAIL", message);
}

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch("http://127.0.0.1:4173/");
      if (res.ok) return;
    } catch {
      /* starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("preview server did not start");
}

function luminance(channel) {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function contrast(fg, bg) {
  const parse = (value) => {
    const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) throw new Error(`unparsed color ${value}`);
    const [r, g, b] = match.slice(1, 4).map(Number);
    const alpha = match[4] === undefined ? 1 : Number(match[4]);
    if (alpha === 0) return null;
    return 0.2126 * luminance(r) + 0.7152 * luminance(g) + 0.0722 * luminance(b);
  };
  const fgL = parse(fg);
  const bgL = parse(bg);
  if (fgL === null || bgL === null) return null;
  const lighter = Math.max(fgL, bgL);
  const darker = Math.min(fgL, bgL);
  return (lighter + 0.05) / (darker + 0.05);
}

async function settle(page) {
  await page.waitForFunction(() => document.fonts.ready.then(() => true));
  await page.waitForFunction(() => [...document.images].filter((img) => img.src.includes("/images/r02/")).every((img) => img.complete && img.naturalWidth > 0));
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  await waitForServer();

  const shot = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await shot.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "networkidle" });
  await settle(shot);
  await shot.screenshot({ path: `${out}/r02_desktop_light_1440.png` });
  const heroBottom = await shot.locator(".bridge").evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom + window.scrollY));
  await shot.screenshot({
    path: `${out}/r02_desktop_light_hero.png`,
    clip: { x: 0, y: 0, width: 1440, height: heroBottom },
  });
  await shot.goto("http://127.0.0.1:4173/?theme=light&open=1", { waitUntil: "networkidle" });
  await settle(shot);
  await shot.waitForSelector('.aperture[data-open="1"]');
  await shot.screenshot({ path: `${out}/r02_desktop_aperture_open_1440.png` });
  await shot.goto("http://127.0.0.1:4173/?theme=dark", { waitUntil: "networkidle" });
  await settle(shot);
  await shot.screenshot({ path: `${out}/r02_desktop_dark_1440.png` });
  await shot.setViewportSize({ width: 390, height: 844 });
  await shot.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "networkidle" });
  await settle(shot);
  await shot.screenshot({ path: `${out}/r02_mobile_light_390.png` });
  await shot.close();

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  desktop.on("pageerror", (error) => pageErrors.push(String(error)));
  await desktop.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "networkidle" });
  await settle(desktop);
  await desktop.addScriptTag({ path: axePath });

  const lightAxe = await desktop.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return results.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      nodes: item.nodes.slice(0, 4).map((node) => node.target.join(" ")),
      help: item.help,
    }));
  });
  if (lightAxe.length) fail(`light axe: ${JSON.stringify(lightAxe)}`);
  else console.log("axe light desktop: 0 violations");

  const metrics = await desktop.evaluate(() => {
    const hero = document.querySelector(".hero").getBoundingClientRect();
    const bridge = document.querySelector(".bridge").getBoundingClientRect();
    const frame = document.querySelector(".aperture-frame").getBoundingClientRect();
    const label = document.querySelector(".label").getBoundingClientRect();
    return {
      heroBottom: Math.round(hero.bottom),
      bridgeBottom: Math.round(bridge.bottom + window.scrollY),
      frameTop: Math.round(frame.top),
      frameBottom: Math.round(frame.bottom),
      labelBottom: Math.round(label.bottom),
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  console.log("layout", metrics);

  const colors = await desktop.evaluate(() => {
    const read = (selector) => {
      const style = getComputedStyle(document.querySelector(selector));
      return { bg: style.backgroundColor, fg: style.color };
    };
    return {
      mast: read(".mast .ink-btn"),
      hero: read(".act .ink-btn"),
      lead: read(".lead"),
      body: read(".body"),
      micro: read(".micro"),
      nav: read(".mast-nav a"),
      note: read(".notes dd"),
    };
  });
  console.log("colors", colors);
  const paper = await desktop.evaluate(() => getComputedStyle(document.body).backgroundColor);
  for (const [name, pair] of Object.entries(colors)) {
    const ratio = contrast(pair.fg, pair.bg === "rgba(0, 0, 0, 0)" ? paper : pair.bg);
    console.log(name, ratio?.toFixed(2));
    if (ratio !== null && ratio < 4.5) fail(`${name} contrast ${ratio.toFixed(2)}`);
  }
  if (colors.mast.bg !== "rgb(20, 19, 17)" || colors.mast.fg !== "rgb(247, 244, 238)") {
    fail(`light mast CTA colors ${colors.mast.bg} ${colors.mast.fg}`);
  }
  await desktop.hover(".mast .ink-btn");
  await desktop.waitForTimeout(200);
  const hover = await desktop.locator(".mast .ink-btn").evaluate((el) => getComputedStyle(el).backgroundColor);
  if (hover !== "rgb(43, 39, 35)") fail(`light hover ${hover}`);

  const targets = await desktop.evaluate(() => {
    const nodes = [
      ...document.querySelectorAll(".brand, .mast-nav a, .toggle, .ink-btn, .pane-hit"),
    ];
    return nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { name: node.getAttribute("aria-label") || node.textContent.trim().slice(0, 40), w: Math.round(rect.width), h: Math.round(rect.height) };
    });
  });
  for (const target of targets) {
    if (target.w < 44 || target.h < 44) fail(`target ${target.name} ${target.w}x${target.h}`);
  }
  console.log("targets ok", targets.length);

  const aria = await desktop.evaluate(() => {
    const button = document.querySelector(".pane-hit");
    const live = document.querySelector("[data-fov]");
    return {
      expanded: button.getAttribute("aria-expanded"),
      controls: button.getAttribute("aria-controls"),
      controlsExist: Boolean(document.getElementById(button.getAttribute("aria-controls"))),
      live: live.getAttribute("aria-live"),
      group: document.querySelector(".aperture-frame").getAttribute("aria-label"),
      status: live.textContent,
    };
  });
  console.log("aria", aria);
  if (aria.expanded !== "false" || aria.live !== "polite" || !aria.controlsExist) fail(`aria ${JSON.stringify(aria)}`);
  if (aria.group !== "Explore starting paths. Use arrow keys to move between them, Enter to hold one open, Escape to return to all four.") {
    fail(`group label ${aria.group}`);
  }
  if (aria.status !== "Starting points · equal standing") fail(`status ${aria.status}`);

  await desktop.locator(".pane-hit").first().focus();
  const afterFocus = await desktop.locator(".pane-hit").first().getAttribute("aria-expanded");
  if (afterFocus !== "true") fail(`focus should reveal first path, got ${afterFocus}`);
  await desktop.keyboard.press("ArrowRight");
  const focusedName = await desktop.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  const secondExpanded = await desktop.locator(".pane-hit").nth(1).getAttribute("aria-expanded");
  if (!focusedName?.startsWith("Skilled Trades") || secondExpanded !== "true") fail(`ArrowRight ${focusedName} ${secondExpanded}`);
  await desktop.keyboard.press("ArrowDown");
  const third = await desktop.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  if (!third?.startsWith("Military")) fail(`ArrowDown ${third}`);
  await desktop.keyboard.press("ArrowLeft");
  const back = await desktop.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  if (!back?.startsWith("Skilled Trades")) fail(`ArrowLeft ${back}`);
  await desktop.keyboard.press("Enter");
  const held = await desktop.locator(".aperture").getAttribute("data-open");
  if (held !== "1") fail(`Enter hold ${held}`);
  await desktop.keyboard.press("Escape");
  const closed = await desktop.locator(".aperture").getAttribute("data-open");
  const statusAfter = await desktop.locator("[data-fov]").textContent();
  if (closed !== null || !statusAfter?.includes("Starting points")) fail(`Escape ${closed} ${statusAfter}`);
  await desktop.locator(".pane-hit").first().focus();
  await desktop.keyboard.press("ArrowUp");
  const wrapped = await desktop.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  if (!wrapped?.startsWith("Direct-to-Work")) fail(`ArrowUp wrap ${wrapped}`);
  console.log("keyboard ok");

  await desktop.goto("http://127.0.0.1:4173/?theme=light&open=1", { waitUntil: "networkidle" });
  await settle(desktop);
  await desktop.waitForSelector('.aperture[data-open="1"]');
  const openStatus = await desktop.locator("[data-fov]").textContent();
  if (!openStatus.includes("2 of 4") || !openStatus.includes("Skilled Trades")) fail(`open status ${openStatus}`);

  await desktop.goto("http://127.0.0.1:4173/?theme=dark", { waitUntil: "networkidle" });
  await settle(desktop);
  await desktop.addScriptTag({ path: axePath });
  const darkAxe = await desktop.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return results.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      nodes: item.nodes.slice(0, 4).map((node) => node.target.join(" ")),
    }));
  });
  if (darkAxe.length) fail(`dark axe: ${JSON.stringify(darkAxe)}`);
  else console.log("axe dark desktop: 0 violations");
  const darkCta = await desktop.locator(".mast .ink-btn").evaluate((el) => {
    const style = getComputedStyle(el);
    return { bg: style.backgroundColor, fg: style.color };
  });
  console.log("dark cta", darkCta, contrast(darkCta.fg, darkCta.bg).toFixed(2));
  if (darkCta.bg !== "rgb(237, 231, 220)" || darkCta.fg !== "rgb(27, 25, 23)") fail(`dark CTA ${darkCta.bg} ${darkCta.fg}`);
  if (contrast(darkCta.fg, darkCta.bg) < 4.5) fail("dark CTA contrast");
  await desktop.hover(".mast .ink-btn");
  await desktop.waitForTimeout(200);
  const darkHover = await desktop.locator(".mast .ink-btn").evaluate((el) => getComputedStyle(el).backgroundColor);
  if (darkHover !== "rgb(255, 255, 255)") fail(`dark hover ${darkHover}`);
  if (pageErrors.length) fail(`page errors ${pageErrors.join(" | ")}`);
  await desktop.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mobile.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "networkidle" });
  await settle(mobile);
  await mobile.addScriptTag({ path: axePath });
  const mobileAxe = await mobile.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return results.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      nodes: item.nodes.slice(0, 4).map((node) => node.target.join(" ")),
    }));
  });
  if (mobileAxe.length) fail(`mobile axe: ${JSON.stringify(mobileAxe)}`);
  else console.log("axe mobile light: 0 violations");
  const mastCtaHidden = await mobile.locator(".mast .ink-btn").evaluate((el) => getComputedStyle(el).display === "none");
  if (!mastCtaHidden) fail("mobile mast CTA should be hidden");
  await mobile.locator(".pane-hit").nth(1).focus();
  await mobile.keyboard.press("ArrowDown");
  const mobileFocus = await mobile.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  const mobileOpen = await mobile.locator(".aperture").getAttribute("data-open");
  if (!mobileFocus?.startsWith("Military") || mobileOpen !== "2") fail(`mobile arrows ${mobileFocus} ${mobileOpen}`);
  await mobile.keyboard.press("Escape");
  await mobile.close();

  const probe = await browser.newPage();
  for (const theme of ["light", "dark"]) {
    await probe.goto(`http://127.0.0.1:4173/?theme=${theme}`, { waitUntil: "domcontentloaded" });
    await settle(probe);
    for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
      await probe.setViewportSize({ width, height: 900 });
      const overflow = await probe.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (overflow) {
        const culprit = await probe.evaluate(() => {
          const nodes = [...document.querySelectorAll("body *")];
          const wide = nodes.find((node) => node.scrollWidth > document.documentElement.clientWidth + 1);
          return wide ? `${wide.tagName}.${wide.className}` : "document";
        });
        fail(`overflow ${theme} ${width} ${culprit}`);
      }
    }
    await probe.locator(".pane-hit").nth(3).click();
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await probe.setViewportSize({ width, height: 900 });
      const overflow = await probe.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (overflow) fail(`overflow open ${theme} ${width}`);
    }
    await probe.keyboard.press("Escape");
  }
  console.log("overflow checks done");

  const reduced = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const still = await reduced.newPage();
  await still.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "domcontentloaded" });
  const motion = await still.evaluate(() => ({
    paused: document.documentElement.classList.contains("hc-paused"),
    duration: getComputedStyle(document.querySelector(".aperture-frame")).transitionDuration,
  }));
  console.log("reduced", motion);
  const duration = Number(motion.duration.replace("s", ""));
  if (!motion.paused || !(duration < 0.05)) fail(`reduced motion ${JSON.stringify(motion)}`);
  await still.locator(".pane-hit").nth(0).click();
  const opened = await still.locator(".aperture").getAttribute("data-open");
  if (opened !== "0") fail(`reduced motion still opens ${opened}`);
  await reduced.close();

  await probe.goto("http://127.0.0.1:4173/?theme=light", { waitUntil: "networkidle" });
  await probe.setViewportSize({ width: 1440, height: 900 });
  await probe.locator("#founding-list").scrollIntoViewIfNeeded();
  await probe.getByRole("radio", { name: "Student or parent" }).check();
  await probe.getByLabel("Full name").fill("Ada Baker");
  await probe.getByLabel("Email address").fill("ada@example.com");
  await probe.getByLabel("City / State").fill("Austin, TX");
  await probe.getByRole("button", { name: "Count Me In" }).click();
  await probe.getByText("Count you in.").waitFor();
  console.log("form ok");
  await probe.close();
} finally {
  await browser.close();
  preview.kill("SIGTERM");
}

if (failures.length) {
  console.error(`\n${failures.length} failure(s)`);
  process.exit(1);
}
console.log("verify-r02 ok");
