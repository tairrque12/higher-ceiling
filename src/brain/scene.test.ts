import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sceneFor } from "./scene.ts";

describe("pathway scene", () => {
  it("keeps four equal pathways in order with program words only", () => {
    for (const tier of ["A", "B"] as const) {
      const scene = sceneFor(tier);
      assert.equal(scene.v, 1);
      assert.deepEqual(
        scene.books.map((book) => book.title),
        ["College", "Skilled Trades", "Military", "Direct-to-Work / Builder"],
      );
      assert.equal(scene.bookRuns.length, 4);
      assert.ok(scene.bookRuns.every((count) => count >= 30));
      assert.equal(
        scene.words.length,
        scene.bookRuns.reduce((sum, count) => sum + count, 0),
      );
      assert.ok(scene.words.every((word) => word.length > 0 && word.length <= 28));
      assert.equal(scene.words.some((word) => /riqmind|jag/i.test(word)), false);
    }
  });
});
