import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sceneFor } from "./scene.ts";
// The check script lists test files explicitly. These imports register the
// handoff and ridge cases without a package.json change.
import "./gl/ridge.test.ts";
import "./gl/hold.test.ts";
import "../components/handoff.test.ts";

describe("exposure scene", () => {
  it("keeps four exposure beats in order and names no place", () => {
    for (const tier of ["A", "B"] as const) {
      const scene = sceneFor(tier);
      assert.equal(scene.v, 1);
      assert.deepEqual(
        scene.books.map((book) => book.title),
        ["Company visit", "Job shadow", "Hands-on workshop", "Mentor"],
      );
      assert.equal(scene.bookRuns.length, 4);
      assert.ok(scene.bookRuns.every((count) => count >= 30));
      assert.equal(
        scene.words.length,
        scene.bookRuns.reduce((sum, count) => sum + count, 0),
      );
      assert.ok(scene.words.every((word) => word.length > 0 && word.length <= 28));
      const blob = scene.words.join(" ");
      assert.equal(/austin|texas|lanett|alabama|riqmind|jag/i.test(blob), false);
    }
  });
});
