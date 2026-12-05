import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getStage, setLiveStage } from "./live-stage.ts";
import { scanWarmRidge, type RidgeAttr } from "./ridge.ts";

function cloud(points: { x: number; y: number; z: number }[]): RidgeAttr {
  return {
    count: points.length,
    getX: (i) => points[i]!.x,
    getY: (i) => points[i]!.y,
    getZ: (i) => points[i]!.z,
  };
}

describe("warm ridge scan", () => {
  it("returns four local points on the superior ridge, ordered by x", () => {
    const points = [];
    for (let i = 0; i < 20; i++) points.push({ x: -100 - i, y: 0, z: 1 });
    for (let i = 0; i < 20; i++) points.push({ x: i, y: 10, z: i });
    const ridge = scanWarmRidge(cloud(points));
    assert.equal(ridge.length, 4);
    const cut = 0 + 0.7 * 10;
    for (const point of ridge) assert.ok(point.y >= cut, `y ${point.y} is below the ridge`);
    for (let i = 1; i < ridge.length; i++) assert.ok(ridge[i]!.x > ridge[i - 1]!.x);
    assert.ok(ridge[0]!.x >= 0, "a low point leaked into the first quantile");
    assert.ok(ridge[3]!.x <= 19);
  });

  it("returns nothing for an empty cloud", () => {
    assert.deepEqual(scanWarmRidge(cloud([])), []);
  });
});

describe("live stage", () => {
  it("is null until published and null again after it is cleared", () => {
    const previous = getStage();
    setLiveStage(null);
    assert.equal(getStage(), null);
    let calls = 0;
    const stage = {
      warmRidge: () => {
        calls += 1;
        return [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
          { x: 5, y: 6 },
          { x: 7, y: 8 },
        ];
      },
    };
    setLiveStage(stage);
    const points = getStage()?.warmRidge();
    assert.equal(calls, 1);
    assert.equal(points?.length, 4);
    assert.equal(points?.[0]?.x, 1);
    setLiveStage(null);
    assert.equal(getStage(), null);
    if (previous) setLiveStage(previous);
  });
});
