import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { conversionEventForInvolvement, VOLUNTEER_SIGNUP_SUBMITTED } from "../analytics/posthog.ts";

const launchRoot = path.resolve(import.meta.dirname);
import { renderConfirmation } from "../interest/confirmation.ts";
import { validateInterest } from "../interest/schema.ts";
import { buildPayload, emptyDetails } from "../join/submit.ts";
import { align, beam, cover, far, invert, leaf, matrix, onWall, opening, panel, project, walk, walked, wall, type Point, type View } from "./camera.ts";
import { splitName } from "./content.ts";
import { inkRuns, penWidth, ROOM, writeName } from "./ink.ts";
import { centered, plateText, workLines } from "./poster.ts";

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const VIEWS: View[] = ["wide", "tall"];

describe("signing the door", () => {
  it("sends a guide the API accepts, whose email leaves out private details", () => {
    const { first, last } = splitName("  Ana   María  Cole ");
    assert.deepEqual([first, last], ["Ana", "María Cole"]);
    const result = validateInterest(buildPayload("guide", [], { ...emptyDetails, first, last, email: "ana@example.com", field: "Welder" }));
    assert.ok(result.ok && !result.spam);
    assert.deepEqual([result.value.involvement, result.value.field], ["guide", "Welder"]);
    const { text } = renderConfirmation({ ...result.value, at: "2026-12-24T00:00:00.000Z" });
    assert.match(text, /^Your name's on the door, Ana\./);
    const { html } = renderConfirmation({ ...result.value, offer: "Buy at evil.example", at: "2026-12-24T00:00:00.000Z" });
    for (const part of [text, html]) assert.ok(!/Welder|Cole|evil\.example|ana@example|tax/i.test(part));
    assert.equal(conversionEventForInvolvement("guide"), VOLUNTEER_SIGNUP_SUBMITTED);
  });
  it("knows when a last name is missing", () => assert.deepEqual(splitName("Cher"), { first: "Cher", last: "" }));
});

describe("the camera", () => {
  it("starts opening exactly where the walk ends, so nothing jumps", () => {
    for (const view of VIEWS) {
      const shot = opening(view, 0), end = walk(view, 1);
      for (const key of ["x", "d", "shift", "z", "pitch", "focal", "angle"] as const) near(shot[key], end[key]);
    }
  });
  it("lines up neighboring stills on the wall", () => {
    for (const view of VIEWS) {
      const a = walk(view, 0.3), b = walk(view, 0.37), m = align(view, a, b);
      const [x, y] = project(view, b, [0.4, 0, 1.7]), [ex, ey] = project(view, a, [0.4, 0, 1.7]);
      near(x * m.s + m.x, ex); near(y * m.s + m.y, ey);
    }
  });
  it("pins the name's box to the panel's four corners, closed or open", () => {
    for (const view of VIEWS) for (const k of [0, 0.2, 0.35]) {
      const s = opening(view, k), corners = panel(view, s).map(([x, y]): Point => [x * 1000, y * 1000]);
      const m = matrix(644, 860, corners).slice(9, -1).split(",").map(Number);
      ([[0, 0], [644, 0], [644, 860], [0, 860]] as Point[]).forEach(([x, y], i) => {
        const w = m[3]! * x + m[7]! * y + m[15]!;
        near((m[0]! * x + m[4]! * y + m[12]!) / w, corners[i]![0], 0.05); near((m[1]! * x + m[5]! * y + m[13]!) / w, corners[i]![1], 0.05);
      });
    }
  });
  it("finds the same spot on the door in every picture of the swing", () => {
    for (const view of VIEWS) for (const k of [0, 0.3, 1]) {
      const s = opening(view, k), to = leaf(view, s), back = invert(to);
      const run = (m: number[], [x, y]: Point): Point => { const w = m[2]! * x + m[5]! * y + m[8]!; return [(m[0]! * x + m[3]! * y + m[6]!) / w, (m[1]! * x + m[4]! * y + m[7]!) / w]; };
      const a = (-s.angle * Math.PI) / 180, knob = project(view, s, [0.494 - 0.492 * Math.cos(a), 0.03 - 0.492 * Math.sin(a), 1.052]), at = run(to, [0.5, 0.5]);
      near(at[0], knob[0]); near(at[1], knob[1]);
      const [x, y] = run(back, at); near(x, 0.5); near(y, 0.5);
    }
  });
  it("ends in the tall room, looking up, with the beam on screen and room under it", () => {
    for (const [w, h] of [[390, 844], [360, 640], [768, 1024], [1280, 620], [1440, 900], [1920, 1080]] as const) {
      const view = w / h < 1.05 ? "tall" : "wide", b = beam(view, w, h);
      assert.ok(opening(view, 1).d < 0 && opening(view, 1).pitch > 0);
      assert.ok(b.y > h * 0.08 && b.y < h * 0.3 && Math.abs(b.x - w / 2) < 2 && b.width < w, `${w}x${h} ${JSON.stringify(b)}`);
    }
  });
  it("sees the door's wall behind the visitor once they are through", () => {
    for (const view of VIEWS) {
      const at = (k: number) => { const m = invert(wall(view, opening(view, k))); return m[2]! * 0.5 + m[5]! * 0.3 + m[8]!; };
      assert.ok(at(0) > 0 && at(1) < 0);
      const s = opening(view, 0.7), m = far(view, s), [x, y] = project(view, s, [1, 9.2, 3]), z = m[2]! + 3 * m[5]! + m[8]!;
      near((m[0]! + 3 * m[3]! + m[6]!) / z, x); near((m[1]! + 3 * m[4]! + m[7]!) / z, y);
    }
  });
  it("keeps words on the wall while the visitor walks", () => {
    for (const [view, w, h] of [["wide", 1440, 900], ["tall", 390, 844]] as const) {
      assert.equal(onWall(view, w, h, 0.5, 0.5), "none");
      const at = (u: number): Point => { const f = cover(view, w, h, u), [x, y] = project(view, walk(view, u), [-0.9, 0, 1.6]); return [f.x + x * f.scale, f.y + y * f.scale]; };
      const [k, , , , tx, ty] = onWall(view, w, h, 0.25, 0.4).slice(7, -1).split(",").map(Number), [x, y] = at(0.25), [ex, ey] = at(0.4);
      near(k! * x + tx!, ex, 0.05); near(k! * y + ty!, ey, 0.05);
    }
  });
  it("always fills the screen", () => {
    for (const [w, h] of [[390, 844], [360, 640], [768, 1024], [1024, 768], [1440, 900], [2560, 1080]] as const) for (const u of [0, 1]) {
      const view = w / h < 1.05 ? "tall" : "wide", c = cover(view, w, h, u), tall = c.scale * (view === "wide" ? 0.625 : 2);
      assert.ok(c.x <= 0.01 && c.y <= 0.01 && c.x + c.scale >= w - 0.01 && c.y + tall >= h - 0.01, `${w}x${h}`);
    }
  });
  it("only walks forward as you scroll down, and rests at each step", () => {
    const at = (line: number) => walked([400, 1700, 3000], line);
    assert.deepEqual([0, 400, 1700, 3000, 5000].map(at), [0, 0, 0.5, 1, 1]);
    assert.equal(at(1800), 0.5);
    for (let y = 0, last = 0; y < 3200; y += 40) { assert.ok(at(y) >= last); last = at(y); }
  });
});

describe("launch landing analytics and replay blocking", () => {
  it("fires guide_* events and blocks signer areas from session replay", () => {
    const landing = fs.readFileSync(path.join(launchRoot, "LandingPage.tsx"), "utf8");
    const after = fs.readFileSync(path.join(launchRoot, "After.tsx"), "utf8");
    const signature = fs.readFileSync(path.join(launchRoot, "Signature.tsx"), "utf8");

    for (const symbol of [
      "GUIDE_CTA_CLICKED",
      "GUIDE_FORM_STARTED",
      "GUIDE_SIGNUP_SUBMITTED",
      "GUIDE_SIGNUP_ERROR",
      "GUIDE_SHARE_CLICKED",
    ]) {
      assert.match(landing, new RegExp(symbol));
    }
    assert.doesNotMatch(landing, /PROGRAM_CTA_CLICKED/);
    assert.doesNotMatch(landing, /VOLUNTEER_SIGNUP_SUBMITTED/);

    for (const symbol of ["GUIDE_POSTER_DOWNLOADED", "GUIDE_SHARE_CLICKED", "GUIDE_MATCH_SUBMITTED"]) {
      assert.match(after, new RegExp(symbol));
    }

    assert.match(landing, /className="step signed ph-no-capture"/);
    assert.match(landing, /<form[^>]*className="ph-no-capture"/);
    assert.match(after, /className="match ph-no-capture"/);
    assert.match(after, /className="print ph-no-capture"/);
    assert.match(after, /className="field ph-no-capture"/);
    assert.match(signature, /className="signature ph-no-capture"/);
  });
});

describe("the poster", () => {
  it("keeps short work on one line and splits long work evenly", () => {
    assert.deepEqual(workLines(" welder "), ["WELDER"]);
    assert.deepEqual(workLines("Registered nurse"), ["REGISTERED", "NURSE"]);
    assert.deepEqual(workLines("Owner of a small bakery"), ["OWNER OF A", "SMALL BAKERY"]);
    assert.deepEqual(workLines("Anesthesiologist"), ["ANESTHESIOLOGIST"]);
  });
  it("keeps every title inside the brass plate", () => {
    assert.deepEqual(plateText("Software Engineer").lines, ["SOFTWARE ENGINEER"]);
    assert.deepEqual(plateText("Certified Welding Inspector").lines, ["CERTIFIED", "WELDING INSPECTOR"]);
    for (const work of ["Nurse", "Director of Community Partnerships and Outreach", "W".repeat(120), "a ".repeat(60)]) {
      const { lines, size } = plateText(work);
      assert.ok(lines.length <= 2 && Math.max(...lines.map((l) => l.length)) * size * 0.46 <= 456, work);
    }
  });
  it("fits any name in the space it is given, on one line or two", () => {
    const width = (t: string) => t.length * 0.3;
    for (const name of ["Jo Li", "Tairrque Baker", "Maximiliana Featherstonehaugh-Cole", "Cher", "Design Review Test"]) for (const room of [ROOM, { top: 200, height: 160 }]) {
      const lines = writeName(name, room, width);
      assert.equal(lines.map((l) => l.text).join(" "), name);
      for (const l of lines) {
        assert.ok(l.x >= 41 && l.x + l.width * l.size <= 604, name);
        assert.ok(l.y - 0.72 * l.size >= room.top - 1 && l.y + 0.3 * l.size <= room.top + room.height + 1, name);
      }
    }
    assert.deepEqual(writeName(" "), []);
  });
  it("keeps every word of a longer name, breaking where the two lines come out most even", () => {
    const width = (t: string) => t.length * 0.3;
    assert.deepEqual(writeName("Mary Anne Elizabeth Okonkwo-Reed", ROOM, width).map((l) => l.text), ["Mary Anne Elizabeth", "Okonkwo-Reed"]);
    assert.equal(writeName("Design Review Test", ROOM, width).map((l) => l.text).join(" "), "Design Review Test");
  });
  it("writes no name on the door when there is no room for a readable one", () => {
    const width = (t: string) => t.length * 0.3;
    assert.deepEqual(writeName("Design Review Test", { top: 300, height: -40 }, width), []);
    assert.deepEqual(writeName("Design Review Test", { top: 300, height: 30 }, width), []);
  });
  it("centers handwriting wherever it was drawn, even a single dot", () => {
    const strokes: Point[][] = [[[400, 700], [500, 760]]], [x, y, k] = centered(strokes);
    near(450 * k + x, 322); near(730 * k + y, 350);
    assert.ok(centered([[[5, 5]]]).every(Number.isFinite));
    assert.deepEqual(inkRuns([[5, 5]]), [{ d: "M5.0 5.0h.1", w: 9 }]);
  });
  it("draws a finer line when the pen moves faster, without steps or gaps", () => {
    let slow = 8, fast = 8;
    for (let i = 0; i < 30; i++) { slow = penWidth(0.1, slow); fast = penWidth(4, fast); }
    assert.ok(slow > 11.5 && slow < 13 && fast < 6 && fast > 4.4);
    assert.ok(Math.abs(penWidth(9, 13) - 13) < 3, "one quick moment does not snap the line thin");
    const runs = inkRuns([[0, 0, 8], [10, 0, 8], [20, 0, 8], [30, 0, 6], [40, 0, 6]]);
    assert.deepEqual(runs.map((r) => r.w), [8, 6]);
    assert.ok(runs[0]!.d.endsWith("25.0 0.0") && runs[1]!.d.startsWith("M25.0 0.0"), "each piece starts where the last one ended");
  });
});
