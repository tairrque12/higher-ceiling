import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { discoveryAt, studyPlate } from "./discovery.ts";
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
  it("leads each marginal study so the opening frame is already readable", () => {
    for (let i = 0; i < 3; i++) {
      const opening = atBeat(i, 0);
      assert.equal(opening.beat, i);
      assert.ok(studyPlate(opening.levels[i]) >= 0.8);
      assert.ok(studyPlate(opening.levels[i]) < 1);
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
