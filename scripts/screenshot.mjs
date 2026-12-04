import { spawn } from "node:child_process";
import fs from "node:fs";
import { chromium } from "playwright";

const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const preview = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  stdio: "inherit",
});

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch("http://127.0.0.1:4173/");
      if (res.ok) return;
    } catch {
      /* starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("preview server did not start");
}

const browser = await chromium.launch();
try {
  await waitForServer();
  const shots = [
    ["hc-desktop-light", 1440, 900, "light"],
    ["hc-desktop-dark", 1440, 900, "dark"],
    ["hc-mobile-light", 390, 844, "light"],
    ["hc-mobile-dark", 390, 844, "dark"],
  ];
  for (const [name, width, height, theme] of shots) {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`http://127.0.0.1:4173/?theme=${theme}&capture=1`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => {
      const tier = document.documentElement.dataset.tier;
      if (tier === "C") return true;
      return document.documentElement.classList.contains("hc-gl-on");
    }, null, { timeout: 50000 });
    await page.waitForTimeout(500);
    const tier = await page.evaluate(() => document.documentElement.dataset.tier);
    console.log(name, "tier", tier);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    if (overflow) errors.push("horizontal overflow");
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    if (errors.length) console.error(name, errors.join(" | "));
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
  await page.goto("http://127.0.0.1:4173/?theme=light&capture=1", { waitUntil: "domcontentloaded" });
  await page.locator("#founding-list").scrollIntoViewIfNeeded();
  await page.getByRole("radio", { name: "Student or parent" }).check();
  await page.getByLabel("Full name").fill("Ada Baker");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("City / State").fill("Austin, TX");
  await page.getByRole("button", { name: "Count Me In" }).click();
  await page.getByText("Count you in.").waitFor();
  await page.screenshot({ path: `${out}/hc-desktop-confirm.png`, fullPage: false });
  await page.close();
  console.log("screenshots written");
} finally {
  await browser.close();
  preview.kill("SIGTERM");
}
