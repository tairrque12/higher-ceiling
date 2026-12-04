import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exposureIgnite } from "./ignite.ts";

describe("exposureIgnite", () => {
  it("accumulates spikes as exposure beats enter", () => {
    assert.deepEqual(
      exposureIgnite({ active: true, selected: -1, hover: -1, entered: [true, true, false, false] }),
      [0.85, 0.85, 0, 0],
    );
  });

  it("lights the beat under the pointer and a selected beat on its own", () => {
    assert.deepEqual(
      exposureIgnite({ active: true, selected: -1, hover: 2, entered: [true, false, false, false] }),
      [0.85, 0, 1, 0],
    );
    assert.deepEqual(
      exposureIgnite({ active: true, selected: 3, hover: -1, entered: [true, true, true, true] }),
      [0, 0, 0, 1],
    );
  });

  it("stays dark outside the exposure chapter", () => {
    assert.deepEqual(
      exposureIgnite({ active: false, selected: 1, hover: 1, entered: [true, true, true, true] }),
      [0, 0, 0, 0],
    );
  });
});
