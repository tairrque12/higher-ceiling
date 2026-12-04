import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { captionAt, discoveryAt, studyPlate } from "./discovery.ts";
import { grainsFor, grainTravel } from "./engraving.ts";

describe("exposure manuscript", () => {
  const atBeat = (beat: number, offset: number, still = false) => discoveryAt((0.5 + beat + offset) / 4.5, still);
  it("draws each experience, holds it and preserves it in the next spread", () => {
    assert.equal(discoveryAt(0).beat, -1);
    for (let i = 0; i < 3; i++) {
      const early = atBeat(i, 0.14),
        held = atBeat(i, 0.75);
      assert.equal(early.beat, i);
      assert.ok(early.levels[i] > 0 && early.levels[i] < 1);
      assert.equal(held.levels[i], 1);
      assert.equal(held.growth, 0);
      for (let j = 0; j < i; j++) assert.equal(early.levels[j], 1);
    }
    assert.equal(discoveryAt(1).growth, 1);
    assert.equal(atBeat(1, 0.2).growth, 0);
  });
  it("forms each marginal study across the caption crossfade", () => {
    for (let i = 0; i < 3; i++) {
      const opening = atBeat(i, 0);
      assert.equal(opening.beat, i);
      const plate = studyPlate(opening.levels[i]);
      assert.ok(plate > 0.64 && plate < 0.68, `beat ${i} plate ${plate}`);
      const early = studyPlate(atBeat(i, -20 / 468).levels[i]);
      assert.ok(early > 0.62 && early < 0.65, `beat ${i} early plate ${early}`);
    }
    assert.equal(studyPlate(0), 0);
    assert.equal(studyPlate(1), 1);
    assert.equal(studyPlate(atBeat(0, 0.75).levels[0]), 1);
  });
  it("shows the settled plate immediately with motion paused", () => {
    for (let i = 0; i < 3; i++) assert.equal(atBeat(i, 0.02, true).levels[i], 1);
    assert.equal(atBeat(3, 0.02, true).growth, 1);
    assert.deepEqual(discoveryAt(-2), discoveryAt(0));
    assert.deepEqual(discoveryAt(7), discoveryAt(1));
  });
  it("crossfades captions across 80px ramps that meet near 0.16", () => {
    const b = 1602;
    const outAt = captionAt(b, b, "out", false);
    const inAt = captionAt(b, b, "in", false);
    assert.ok(Math.abs(outAt - 0.15625) < 1e-6);
    assert.ok(Math.abs(inAt - 0.15625) < 1e-6);
    assert.equal(captionAt(b - 60, b, "out", false), 1);
    assert.equal(captionAt(b + 20, b, "out", false), 0);
    assert.equal(captionAt(b - 20, b, "in", false), 0);
    assert.equal(captionAt(b + 60, b, "in", false), 1);
    assert.equal(captionAt(b - 1, b, "out", true), 1);
    assert.equal(captionAt(b, b, "in", true), 1);
    assert.equal(captionAt(b, b, "out", true), 0);
  });
  it("prints stable, finite grain coordinates in both the detail and the scene", () => {
    for (const stage of [0, 1, 2] as const) {
      const grains = grainsFor(stage);
      assert.deepEqual(grains, grainsFor(stage));
      assert.ok(grains.length > 2000);
      for (const g of grains) {
        assert.ok(Object.values(g).every(Number.isFinite));
        assert.equal(grainTravel(0, g.birth), 0);
        assert.equal(grainTravel(1, g.birth), 1);
      }
    }
  });
});
