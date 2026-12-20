import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY_MARK, EMPTY_RELEASE, nextFrameHold, type FrameHold } from "./hold.ts";

function step(
  held: boolean,
  release: number,
  mark: number,
  extra: { embedded?: boolean; capture?: boolean } = {},
): FrameHold {
  return nextFrameHold(held, {
    embedded: extra.embedded ?? false,
    capture: extra.capture ?? false,
    release,
    mark,
  });
}

describe("empty invitation frame", () => {
  it("draws while the brain is still on screen", () => {
    const visible = step(false, 0, 0);
    assert.deepEqual(visible, { draw: true, heldEmpty: false, stop: false });
    const almost = step(false, EMPTY_RELEASE - 0.001, 0);
    assert.equal(almost.draw, true);
    assert.equal(almost.heldEmpty, false);
    assert.equal(almost.stop, false);
  });

  it("draws the empty frame once, then holds and stops", () => {
    const first = step(false, 1, 0);
    assert.deepEqual(first, { draw: true, heldEmpty: true, stop: false });
    const held = step(first.heldEmpty, 1, 0);
    assert.deepEqual(held, { draw: false, heldEmpty: true, stop: true });
    const still = step(held.heldEmpty, EMPTY_RELEASE, EMPTY_MARK);
    assert.deepEqual(still, { draw: false, heldEmpty: true, stop: true });
  });

  it("resumes drawing on the next frame when scroll brings the brain back", () => {
    const held = step(true, 1, 0);
    assert.equal(held.stop, true);
    const back = step(held.heldEmpty, EMPTY_RELEASE - 0.001, 0);
    assert.deepEqual(back, { draw: true, heldEmpty: false, stop: false });
    const following = step(back.heldEmpty, 0.2, 0);
    assert.equal(following.draw, true);
    assert.equal(following.stop, false);
  });

  it("keeps drawing through the footer pour, including the first rising mark", () => {
    const held = step(true, 1, 0);
    assert.equal(held.draw, false);
    const pour = step(held.heldEmpty, 1, EMPTY_MARK + 1e-6);
    assert.deepEqual(pour, { draw: true, heldEmpty: false, stop: false });
    const settled = step(pour.heldEmpty, 1, 1);
    assert.deepEqual(settled, { draw: true, heldEmpty: false, stop: false });
  });

  it("never holds an embedded or capture frame", () => {
    for (const extra of [{ embedded: true }, { capture: true }]) {
      const first = step(false, 1, 0, extra);
      assert.deepEqual(first, { draw: true, heldEmpty: false, stop: false });
      const next = step(true, 1, 0, extra);
      assert.equal(next.draw, true);
      assert.equal(next.stop, false);
      assert.equal(next.heldEmpty, false);
    }
  });
});
