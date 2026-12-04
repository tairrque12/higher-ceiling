import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";

function channel(hex: string, index: number): number {
  const n = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bch] = [0, 1, 2].map((index) => channel(hex, index));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bch;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const tokens = fs.readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("token contrast", () => {
  it("keeps the vendored ink pairs at AA", () => {
    for (const hex of ["#F7F4EE", "#1F1C18", "#2B2723", "#625B51", "#33507F", "#FCFBF8", "#1B1917", "#EDE7DC", "#DED7CB", "#A39A8D", "#A8BAE0", "#A3302A", "#F0928A", "#8A8174", "#7D7568"]) {
      assert.ok(tokens.includes(hex), hex);
    }
    const text = [
      ["#1F1C18", "#F7F4EE"],
      ["#2B2723", "#F7F4EE"],
      ["#625B51", "#F7F4EE"],
      ["#33507F", "#F7F4EE"],
      ["#FCFBF8", "#33507F"],
      ["#A3302A", "#F7F4EE"],
      ["#EDE7DC", "#1B1917"],
      ["#DED7CB", "#1B1917"],
      ["#A39A8D", "#1B1917"],
      ["#A8BAE0", "#1B1917"],
      ["#1B1917", "#A8BAE0"],
      ["#F0928A", "#1B1917"],
    ] as const;
    for (const [fg, bg] of text) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
    assert.ok(contrast("#8A8174", "#F7F4EE") >= 3);
    assert.ok(contrast("#7D7568", "#1B1917") >= 3);
  });
});
