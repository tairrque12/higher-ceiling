import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { releaseProgress } from "../brain/story/convergence.ts";
import {
  BENDS,
  DOT,
  FRAME_INSET,
  LEAD,
  buildSlots,
  fallbackAnchors,
  invitationProgress,
  ribbonPoint,
  ribbonSources,
  travelT,
  type FrameRect,
  type Pt,
} from "./handoff.ts";

function boundaryDistance(p: Pt, rect: FrameRect, rad: number): number {
  const edges = [
    { x1: rect.r, y1: rect.t + rad, x2: rect.r, y2: rect.b - rad },
    { x1: rect.r - rad, y1: rect.b, x2: rect.l + rad, y2: rect.b },
    { x1: rect.l, y1: rect.b - rad, x2: rect.l, y2: rect.t + rad },
    { x1: rect.l + rad, y1: rect.t, x2: rect.r - rad, y2: rect.t },
  ];
  const corners = [
    { x: rect.r - rad, y: rect.b - rad },
    { x: rect.l + rad, y: rect.b - rad },
    { x: rect.l + rad, y: rect.t + rad },
    { x: rect.r - rad, y: rect.t + rad },
  ];
  let best = Infinity;
  for (const edge of edges) {
    const dx = edge.x2 - edge.x1;
    const dy = edge.y2 - edge.y1;
    const len2 = dx * dx + dy * dy;
    if (len2 <= 0) continue;
    const t = Math.max(0, Math.min(1, ((p.x - edge.x1) * dx + (p.y - edge.y1) * dy) / len2));
    best = Math.min(best, Math.hypot(p.x - (edge.x1 + t * dx), p.y - (edge.y1 + t * dy)));
  }
  for (const corner of corners) best = Math.min(best, Math.abs(Math.hypot(p.x - corner.x, p.y - corner.y) - rad));
  return best;
}

describe("desktop handoff", () => {
  const rect: FrameRect = { l: 100, t: 200, r: 520, b: 280 };

  it("centers progress on the section and clamps it", () => {
    const svh = 900;
    const height = 700;
    assert.equal(invitationProgress(0.95 * svh, height, svh), 0);
    assert.equal(invitationProgress((svh - height) / 2, height, svh), 1);
    assert.equal(invitationProgress(-400, height, svh), 1);
    assert.equal(invitationProgress(svh * 2, height, svh), 0);
  });

  it("places slots on the rounded frame, clockwise from the right middle", () => {
    const slots = buildSlots(rect);
    const w = rect.r - rect.l;
    const h = rect.b - rect.t;
    const rad = 14;
    const per = 2 * (w + h - 4 * rad) + 2 * Math.PI * rad;
    assert.equal(slots.length, Math.floor(per / 7));
    assert.ok(Math.hypot(slots[0]!.x - rect.r, slots[0]!.y - (rect.t + rect.b) / 2) < 0.2);
    let far = 0;
    for (const slot of slots) if (boundaryDistance(slot, rect, rad) > 0.75) far += 1;
    assert.equal(far, 0);
  });

  it("lands every dot on its slot at p = 1 and on its source at the lead", () => {
    const slots = buildSlots(rect);
    const centers = [
      { x: 10, y: 10 },
      { x: 40, y: 30 },
      { x: 70, y: 20 },
      { x: 100, y: 40 },
    ];
    const sources = ribbonSources(centers, slots.length);
    assert.equal(sources.length, slots.length * 4);
    for (let k = 0; k < sources.length; k++) {
      const si = Math.floor(k / 4);
      const m = k % 4;
      const band = Math.min(3, Math.floor(si / (slots.length / 4)));
      const source = sources[k]!;
      const slot = slots[si]!;
      assert.ok(Math.hypot(source.x - centers[band]!.x, source.y - centers[band]!.y) <= 15.001);
      const left = ribbonPoint(source, slot, BENDS[band]!, m, travelT(LEAD, si, m, slots.length));
      assert.ok(Math.hypot(left.x - source.x, left.y - source.y) < 1e-6);
      const arrived = ribbonPoint(source, slot, BENDS[band]!, m, travelT(1, si, m, slots.length));
      assert.equal(travelT(1, si, m, slots.length), 1);
      assert.ok(Math.hypot(arrived.x - slot.x, arrived.y - slot.y) < 1e-6);
    }
  });

  it("keeps the frame outside the button and the dot on the warm token", () => {
    assert.equal(FRAME_INSET, 10);
    assert.equal(DOT, 2);
    assert.deepEqual(fallbackAnchors(1000, 500), [
      { x: 620, y: 110 },
      { x: 700, y: 140 },
      { x: 780, y: 170 },
      { x: 860, y: 200 },
    ]);
  });
});

describe("desktop invitation locks", () => {
  it("raises only the non-stacked join opacity", () => {
    const timeline = fs.readFileSync(new URL("../brain/story/timeline.ts", import.meta.url), "utf8");
    const start = timeline.indexOf("join: stacked");
    const join = timeline.slice(start, timeline.indexOf("mark: {", start));
    assert.match(join, /opacity: 0 \}/);
    assert.match(join, /opacity: 0\.3 \}/);
    assert.equal(join.includes("opacity: 0.1"), false);
  });

  it("keeps the field in the invitation and retains visible keyboard focus without a dotted frame", () => {
    const css = fs.readFileSync(new URL("../styles/landing.css", import.meta.url), "utf8");
    const field = fs.readFileSync(new URL("./ThresholdField.tsx", import.meta.url), "utf8");
    assert.match(css, /#join\.invitation-section \{ background: transparent; \}/);
    assert.match(css, /\.threshold-field \{[\s\S]*?position: absolute;/);
    assert.match(css, /#join \.hero-invitation::after \{ display: none; \}/);
    assert.match(css, /\.hero-invitation:focus-visible[^\{]*\{outline: 2px solid var\(--ring\)/);
    assert.doesNotMatch(field, /mountDesktopHandoff|buildSlots/);
  });
});

describe("invitation particle release", () => {
  it("starts at viewport entry, resolves before center, and reverses deterministically", () => {
    const height = 900;
    assert.equal(releaseProgress(height, height), 0);
    assert.equal(releaseProgress(height * .95, height), 0);
    const middle = releaseProgress(height * .60, height);
    assert.ok(middle > 0 && middle < 1);
    assert.equal(releaseProgress(height * .25, height), 1);
    assert.equal(releaseProgress(-height, height), 1);
    assert.equal(releaseProgress(height * .60, height), middle);
  });
});
