import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { site } from "./content.ts";
import { emWidth, fitSize, fitStack, SQUAT, TALL } from "./type.ts";

const css = fs.readFileSync(new URL("./site.css", import.meta.url), "utf8");
const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1]!;
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("site palette", () => {
  it("keeps ink readable on every field of color", () => {
    for (const field of ["clay", "dawn", "day", "sun", "sky", "glow", "white"]) {
      assert.ok(contrast(token("ink"), token(field)) >= 4.5, `ink on ${field}: ${contrast(token("ink"), token(field)).toFixed(2)}`);
    }
    assert.ok(contrast(token("clay-deep"), token("white")) >= 4.5, "error text");
  });
});

describe("headlines that stand up", () => {
  it("fills the measure at any width, and taller letters come from a narrower setting", () => {
    for (const wdth of [50, 83, 150]) assert.ok(Math.abs(fitSize("Explore", wdth, 1000) * emWidth("Explore", wdth) - 1000) < 6);
    assert.ok(fitSize("Explore", TALL, 1000) > fitSize("Explore", SQUAT, 1000) * 2);
  });
  it("never outgrows the height it is given", () => {
    for (const height of [260, 340, 480]) {
      const wdth = fitStack(site.hero.wide, 1100, height, 0.95);
      const used = site.hero.wide.reduce((sum, line) => sum + fitSize(line, wdth, 1100) * 0.95, 0);
      assert.ok(used <= height + 1 || wdth === SQUAT, `${height}: ${used}`);
    }
  });
});

describe("line breaks", () => {
  it("say the same words as the accessible headline", () => {
    const same = (text: string, ...stacks: (readonly string[])[]) => stacks.forEach((stack) => assert.equal(stack.join(" "), text));
    same(site.hero.h1, site.hero.wide, site.hero.narrow);
    same(site.ceiling.payoff, site.ceiling.payoffWide, site.ceiling.payoffNarrow);
    same(site.belief.title, site.belief.wide, site.belief.narrow);
    same(site.start.title, site.start.wide, site.start.narrow);
  });
});
