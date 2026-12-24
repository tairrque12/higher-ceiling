import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { conversionEventForInvolvement, VOLUNTEER_SIGNUP_SUBMITTED } from "../analytics/posthog.ts";
import { renderConfirmation } from "../interest/confirmation.ts";
import { ROLE_COPY } from "../interest/email-roles.ts";
import { validateInterest } from "../interest/schema.ts";
import { buildPayload, emptyDetails } from "../join/submit.ts";
import { isLaunchRole, launch } from "./content.ts";
import { drawn, markY, progress, reach, studentHeight } from "./pose.ts";

const details = { ...emptyDetails, first: "Ana", last: "Cole", email: "ana@example.com", field: "Welder" };

describe("landing page signup", () => {
  it("sends a payload the API accepts for every role on the form", () => {
    for (const { id } of launch.sign.roles) {
      const result = validateInterest(buildPayload(id, [], details));
      assert.ok(result.ok && !result.spam, id);
      assert.equal(result.value.involvement, id);
      assert.equal(result.value.field, "Welder");
      assert.ok(ROLE_COPY[id].next_step);
    }
  });
  it("offers every role it describes, and ignores roles it doesn't know", () => {
    for (const { id } of launch.help.roles) assert.ok(isLaunchRole(id), id);
    for (const value of ["student", "toString", "", null]) assert.equal(isLaunchRole(value), false);
  });
  it("treats a guide as a volunteer and writes them their own email", () => {
    assert.equal(conversionEventForInvolvement("guide"), VOLUNTEER_SIGNUP_SUBMITTED);
    const result = validateInterest(buildPayload("guide", [], details));
    assert.ok(result.ok && !result.spam);
    const mail = renderConfirmation({ ...result.value, at: "2026-12-24T00:00:00.000Z" });
    assert.match(mail.text, /what you'd like to share/);
    assert.ok(!mail.text.includes("Welder") && !mail.text.includes("Cole"));
  });
});

describe("the doorway", () => {
  it("the student grows every year and each mark sits higher", () => {
    for (let i = 1; i < 4; i++) assert.ok(studentHeight(i) > studentHeight(i - 1) && markY(i) < markY(i - 1));
  });
  it("the mentor's hand always reaches the top of the student's head", () => {
    for (let q = 0; q <= 3; q += 0.1) {
      const { shoulder, elbow, hand } = reach(q);
      assert.ok([elbow.x, elbow.y].every(Number.isFinite));
      assert.ok(Math.hypot(hand.x - shoulder.x, hand.y - shoulder.y) < 208, `q ${q}`);
      assert.ok(Math.abs(hand.y - markY(q)) < 12);
    }
  });
  it("moves forward with the page, holds on each year, and draws marks once reached", () => {
    const at = (line: number) => progress([500, 1500, 2500, 3500], line);
    assert.deepEqual([0, 500, 1500, 2500, 3500, 9000].map(at), [0, 0, 1, 2, 3, 3]);
    assert.equal(at(1600), 1);
    for (let y = 0, last = 0; y < 4000; y += 50) { assert.ok(at(y) >= last); last = at(y); }
    assert.deepEqual([drawn(0, 0), drawn(1, 0), drawn(1, 1), drawn(3, 2), drawn(3, 3)], [1, 0, 1, 0, 1]);
  });
});
