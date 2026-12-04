import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextStep, validateInterest } from "./schema.ts";

describe("validateInterest", () => {
  it("accepts a complete note", () => {
    const result = validateInterest({
      role: "student-or-parent",
      name: "  Ada  Baker ",
      email: "ada@example.com",
      place: "Austin, TX",
      company: "",
    });
    assert.equal(result.ok, true);
    if (!result.ok || result.spam) return;
    assert.equal(result.value.name, "Ada Baker");
    assert.equal(result.value.role, "student-or-parent");
  });

  it("rejects a missing email and an unknown role", () => {
    const result = validateInterest({ role: "donor", name: "A", email: "not-an-email", place: "" });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors.role, "Choose how you want to take part.");
    assert.equal(result.errors.email, "Enter a valid email address.");
    assert.equal(result.errors.place, "Enter your city and state.");
  });

  it("rejects an email that is longer than 120 characters", () => {
    const email = `${"a".repeat(64)}@${"b".repeat(50)}.example.com`;
    assert.ok(email.length > 120);
    const result = validateInterest({
      role: "student-or-parent",
      name: "Ada Baker",
      email,
      place: "Austin, TX",
    });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors.email, "That email address is too long.");
  });

  it("treats a filled honeypot as spam", () => {
    const result = validateInterest({
      role: "supporter",
      name: "Bot",
      email: "bot@example.com",
      place: "Austin, TX",
      company: "Acme",
    });
    assert.deepEqual(result, { ok: true, spam: true });
  });
});

describe("nextStep", () => {
  it("names the inbox and stays clear of unsettled legal claims", () => {
    const message = nextStep("student-or-parent");
    assert.match(message, /hello@higherceiling.org/);
    assert.match(message, /10–12/);
    assert.doesNotMatch(message, /tax-exempt|deduction|\bJAG\b/i);
  });
});
