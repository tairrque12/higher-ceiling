import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextStep, validateInterest } from "./schema.ts";

describe("validateInterest", () => {
  it("accepts a student who only chooses still figuring it out", () => {
    const result = validateInterest({
      involvement: "student",
      email: "ada@example.com",
      interests: ["figuring"],
    });
    assert.equal(result.ok, true);
    if (!result.ok || result.spam) return;
    assert.equal(result.value.involvement, "student");
    assert.deepEqual(result.value.interests, ["figuring"]);
    assert.equal(result.value.name, "");
    assert.equal(result.value.place, "");
  });

  it("accepts a family with several interests and does not require a city", () => {
    const result = validateInterest({
      involvement: "family",
      email: "  parent@example.com ",
      interests: ["college", "trades", "figuring"],
    });
    assert.equal(result.ok, true);
    if (!result.ok || result.spam) return;
    assert.deepEqual(result.value.interests, ["college", "trades", "figuring"]);
    assert.equal(result.value.email, "parent@example.com");
  });

  it("accepts a mentor or host with email only", () => {
    for (const involvement of ["mentor", "host", "supporter"] as const) {
      const result = validateInterest({ involvement, email: "host@example.com", interests: ["college"] });
      assert.equal(result.ok, true);
      if (!result.ok || result.spam) return;
      assert.deepEqual(result.value.interests, []);
    }
  });

  it("still accepts a legacy role, name, email, and place", () => {
    const result = validateInterest({
      role: "student-or-parent",
      name: "  Ada  Baker ",
      email: "ada@example.com",
      place: "Somewhere",
      company: "",
    });
    assert.equal(result.ok, true);
    if (!result.ok || result.spam) return;
    assert.equal(result.value.involvement, "student");
    assert.equal(result.value.name, "Ada Baker");
    assert.equal(result.value.place, "Somewhere");
  });

  it("rejects a missing involvement and an invalid email, and does not require a place", () => {
    const result = validateInterest({ email: "not-an-email" });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors.involvement, "Choose how you want to be involved.");
    assert.equal(result.errors.email, "Enter a valid email address.");
    assert.equal("place" in result.errors, false);
    assert.equal("name" in result.errors, false);
  });

  it("rejects an unknown interest for a student", () => {
    const result = validateInterest({
      involvement: "student",
      email: "ada@example.com",
      interests: ["figuring", "secret-path"],
    });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors.interests, "Choose an interest from the list.");
  });

  it("rejects an email that is longer than 120 characters", () => {
    const email = `${"a".repeat(64)}@${"b".repeat(50)}.example.com`;
    assert.ok(email.length > 120);
    const result = validateInterest({ involvement: "student", email, interests: ["figuring"] });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors.email, "That email address is too long.");
  });

  it("rejects prototype keys instead of treating them as a role", () => {
    for (const role of ["__proto__", "constructor", "toString"]) {
      const byRole = validateInterest({ role, email: "ada@example.com" });
      const byInvolvement = validateInterest({ involvement: role, email: "ada@example.com" });
      assert.equal(byRole.ok, false);
      assert.equal(byInvolvement.ok, false);
      if (byRole.ok || byInvolvement.ok) return;
      assert.equal(byRole.errors.involvement, "Choose how you want to be involved.");
      assert.equal(byInvolvement.errors.involvement, "Choose how you want to be involved.");
    }
  });

  it("treats a filled honeypot as spam and does not keep a signup", () => {
    const result = validateInterest({
      involvement: "supporter",
      email: "bot@example.com",
      company: "Acme",
    });
    assert.deepEqual(result, { ok: true, spam: true });
  });
});

describe("nextStep", () => {
  it("matches what happens next and names no city", () => {
    const family = nextStep("student");
    const support = nextStep("mentor");
    assert.match(family, /fellowship applications open/);
    assert.match(family, /hello@higherceiling.org/);
    assert.match(support, /first chapter cohort/);
    assert.match(support, /hello@higherceiling.org/);
    assert.equal(nextStep("family"), family);
    assert.equal(nextStep("host"), support);
    assert.equal(nextStep("supporter"), support);
    assert.doesNotMatch(`${family} ${support}`, /Austin|Texas|Lanett|Alabama|tax-exempt|deduction|\bJAG\b/i);
  });
});
