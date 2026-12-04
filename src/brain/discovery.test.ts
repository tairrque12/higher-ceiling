import assert from "node:assert/strict";
import {describe,it} from "node:test";
import {discoveryState,ease} from "./discovery.ts";
describe("discovery choreography",()=>{
  it("starts quiet and accumulates experiences",()=>{
    assert.deepEqual(discoveryState([0,0,0],0).levels,[0,0,0,0]);
    assert.deepEqual(discoveryState([1,1,0],0).levels,[.8,.88,0,0]);
    assert.equal(discoveryState([1,1,0],0).links,.65);
  });
  it("reveals a strength without implying a fourth experience",()=>{
    const s=discoveryState([1,1,1],1);
    assert.equal(s.growth,1);assert.equal(s.focus,2);assert.equal(s.levels[2],1);assert.equal(s.levels[3],0);
  });
  it("reverses deterministically and respects selection",()=>{
    assert.deepEqual(discoveryState([.2,.1,0],0),discoveryState([.2,.1,0],0));
    assert.equal(discoveryState([1,1,1],1,0).focus,0);
    assert.equal(discoveryState([0,0,0],0,-1,1).levels[1],1);
    assert.equal(ease(-1),0);assert.equal(ease(2),1);
  });
});

it("restores earlier chapters after the emerging strength settles",()=>{
  const visit=discoveryState([1,0,0],0);
  const shadow=discoveryState([1,1,0],0);
  const workshop=discoveryState([1,1,1],0);
  const strength=discoveryState([1,1,1],1);
  assert.ok(shadow.links>visit.links && workshop.links>shadow.links);
  assert.ok(strength.growth>workshop.growth);
  assert.deepEqual(discoveryState([1,0,0],0),visit);
});
