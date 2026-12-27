/** Holds launch.css to DESIGN.md. If a rule here gets in the way, change DESIGN.md first. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";

const css = fs.readFileSync(new URL("./launch.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, (c) => (c.includes("ART DIRECTION") ? "/*ART*/" : ""));
const SCALE = [4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 128];
const [layout = "", art = ""] = css.split("/*ART*/");
const tokens = Object.fromEntries([...(css.match(/:root \{[\s\S]*?\n\}/)?.[0] ?? "").matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]));
/** Every declaration as [property, value]. */
const rules = [...css.matchAll(/(?<=[{;]\s*)([\w-]+):\s*([^;{}]+)(?=[;}])/g)].map((m) => [m[1]!, m[2]!.trim()] as const);

function contrast(a: string, b: string): number {
  const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
const hex = (name: string): string => { const v = tokens[name]!; const ref = v.match(/^var\((--[\w-]+)\)$/); return ref ? hex(ref[1]!) : v; };

describe("the design system", () => {
  it("has one space scale", () => {
    assert.deepEqual(Object.entries(tokens).filter(([k]) => k.startsWith("--space-")).map(([k, v]) => [k, v]), SCALE.map((n) => [`--space-${n}`, `${n}px`]));
  });
  it("takes padding, margin and gap from the scale, never a number", () => {
    assert.ok(rules.length > 500);
    const bad = rules.filter(([p, v]) => /^(padding|margin|gap|row-gap|column-gap|scroll-margin)/.test(p) && /(?<![\w.-])-?(?!0(?:px)?(?![\d.]))\d*\.?\d+(px|rem)\b/.test(v));
    assert.deepEqual(bad, []);
  });
  it("takes type sizes from roles, and nothing is under 14px", () => {
    const sizes = rules.filter(([p]) => p === "font-size" || p === "font").map(([, v]) => v);
    // Lettering drawn to fit an object (the plaque, the brass, the mark) is sized by the object: cqw, em, or the object's own width.
    const bad = sizes.filter((v) => /\d(rem|px)\b/.test(v) && !/var\(--type-/.test(v) && v !== "42px");
    assert.deepEqual(bad, []);
    for (const [name, v] of Object.entries(tokens)) if (name.startsWith("--type-")) assert.ok(parseFloat(v.replace(/^clamp\(/, "")) >= 0.875, `${name}: ${v}`);
  });
  it("changes page layout only at 640, 1024 and 1440", () => {
    const queries = [...layout.matchAll(/@media ([^{]+)\{/g)].map((m) => m[1]!.trim());
    assert.deepEqual([...new Set(queries)].sort(), ["(hover: hover)", "(min-width: 1024px)", "(min-width: 1440px)", "(min-width: 640px)"]);
    for (const [, width] of art.matchAll(/(?:min|max)-width: (\d+)px/g)) assert.ok([639, 640].includes(Number(width)), width);
  });
  it("keeps text readable on its surface", () => {
    for (const [text, surface, least] of [
      ["--text", "--night", 4.5], ["--text", "--wall", 4.5], ["--light", "--night", 4.5], ["--light", "--wall", 4.5], ["--text-quiet", "--wall", 4.5], ["--text-error", "--night", 4.5],
      ["--field-text", "--field", 4.5], ["--field-label", "--field", 4.5], ["--field-hint", "--field", 4.5], ["--field-link", "--field", 4.5],
      ["--text-day", "--daylight", 4.5], ["--text-day-accent", "--daylight", 4.5], ["--error", "--field", 3], ["--focus", "--night", 3],
    ] as const) assert.ok(contrast(hex(text), hex(surface)) >= least, `${text} on ${surface}: ${contrast(hex(text), hex(surface)).toFixed(2)}`);
  });
  it("shows the error line on every invalid field, focused or not", () => {
    assert.match(css, /\[aria-invalid="true"\] \{ box-shadow: var\(--error-line\); \}/);
    assert.match(css, /\[aria-invalid="true"\]:focus \{ box-shadow: var\(--error-line\), var\(--focus-glow\); \}/);
    assert.match(tokens["--error-line"]!, /^inset 0 -5px 0 var\(--error\)$/);
  });
  it("uses the one field pattern in every form, with the field before any button inside it", () => {
    for (const file of ["LandingPage", "After", "Others"]) assert.doesNotMatch(fs.readFileSync(new URL(`./${file}.tsx`, import.meta.url), "utf8"), /className="field inset/, file);
    const landing = fs.readFileSync(new URL("./LandingPage.tsx", import.meta.url), "utf8");
    assert.ok(landing.indexOf("<input type={type} {...shared} />") < landing.indexOf('className="pen"'));
  });
});
