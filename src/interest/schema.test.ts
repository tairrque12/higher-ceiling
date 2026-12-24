import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextStep, validateInterest } from "./schema.ts";

const valid = {
  involvement: "student",
  firstName: "Ada",
  lastName: "Baker",
  email: "ada@example.com",
};

function ok(input: unknown) {
  const result = validateInterest(input);
  assert.equal(result.ok, true);
  if (!result.ok || result.spam) throw new Error("expected a valid, non-spam result");
  return result.value;
}

function bad(input: unknown) {
  const result = validateInterest(input);
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("expected a rejection");
  return result.errors;
}

describe("validateInterest: accepted submissions", () => {
  it("accepts the required fields alone and defaults the optional ones to empty", () => {
    const value = ok(valid);
    assert.deepEqual(value, {
      involvement: "student",
      firstName: "Ada",
      lastName: "Baker",
      email: "ada@example.com",
      phone: "",
      organization: "",
      graduationYear: "",
      field: "",
      website: "",
      grade: "",
      school: "",
      guardianName: "",
      guardianContact: "",
      curious: "",
      referredBy: "",
      interests: [],
    });
  });

  it("trims and collapses whitespace in every text field", () => {
    const value = ok({
      ...valid,
      firstName: "  Ada  ",
      lastName: " Lovelace   Baker ",
      email: "  ada@example.com ",
      organization: "  Acme   Works ",
    });
    assert.equal(value.firstName, "Ada");
    assert.equal(value.lastName, "Lovelace Baker");
    assert.equal(value.email, "ada@example.com");
    assert.equal(value.organization, "Acme Works");
  });

  it("accepts an optional phone written in common formats", () => {
    for (const phone of ["(512) 555-0100", "+1 512-555-0100", "512.555.0100", "5125550100"]) {
      assert.equal(ok({ ...valid, phone }).phone, phone);
    }
  });

  it("accepts email only, phone only, or both", () => {
    assert.equal(ok(valid).phone, "");
    assert.equal(ok({ ...valid, email: "", phone: "5125550100" }).email, "");
    assert.equal(ok({ ...valid, phone: "5125550100" }).phone, "5125550100");
  });

  it("accepts every role and keeps interests for all of them", () => {
    for (const involvement of ["student", "family", "mentor", "host", "supporter"]) {
      const value = ok({ ...valid, involvement, interests: ["Skilled trades", "Still exploring"] });
      assert.equal(value.involvement, involvement);
      assert.deepEqual(value.interests, ["Skilled trades", "Still exploring"]);
    }
  });

  it("de-duplicates interests and treats a missing list as empty", () => {
    assert.deepEqual(ok({ ...valid, interests: ["College", "College", "Military service"] }).interests, ["College", "Military service"]);
    assert.deepEqual(ok({ ...valid, interests: null }).interests, []);
  });

  it("accepts the optional graduation year, field and an https website", () => {
    const value = ok({ ...valid, graduationYear: "2027", field: "Welding", website: "https://example.org/about" });
    assert.equal(value.graduationYear, "2027");
    assert.equal(value.field, "Welding");
    assert.equal(value.website, "https://example.org/about");
  });

  it("still accepts a legacy combined role", () => {
    assert.equal(ok({ ...valid, involvement: undefined, role: "student-or-parent" }).involvement, "student");
    assert.equal(ok({ ...valid, involvement: undefined, role: "mentor-or-host" }).involvement, "mentor");
  });
});

describe("validateInterest: rejected submissions", () => {
  it("requires first name, last name and a contact method", () => {
    const errors = bad({ involvement: "student" });
    assert.equal(errors.firstName, "Enter your first name.");
    assert.equal(errors.lastName, "Enter your last name.");
    assert.equal(errors.email, "Enter an email address or phone number.");
  });

  it("rejects a missing involvement and an invalid email", () => {
    const errors = bad({ ...valid, involvement: undefined, email: "not-an-email" });
    assert.equal(errors.involvement, "Choose how you want to be involved.");
    assert.equal(errors.email, "Enter a valid email address.");
  });

  it("does not require a phone, organization or interests", () => {
    const errors = validateInterest(valid);
    assert.equal(errors.ok, true);
  });

  it("rejects a malformed phone and counts digits loosely (7 to 15)", () => {
    for (const phone of ["call me", "12345", "1".repeat(16), "555-0100 ext <b>"]) {
      assert.equal(bad({ ...valid, phone }).phone, "Enter a valid phone number.", phone);
    }
  });

  it("rejects a website that is not http or https", () => {
    for (const website of ["javascript:alert(1)", "ftp://example.org", "example", "https://nodots"]) {
      assert.equal(bad({ ...valid, website }).website, "Enter a valid website URL beginning with https://.", website);
    }
  });

  it("enforces a length limit on every text field", () => {
    assert.equal(bad({ ...valid, firstName: "a".repeat(81) }).firstName, "That is too long.");
    assert.equal(bad({ ...valid, lastName: "a".repeat(81) }).lastName, "That is too long.");
    assert.equal(bad({ ...valid, organization: "a".repeat(121) }).organization, "That is too long.");
    assert.equal(bad({ ...valid, field: "a".repeat(121) }).field, "That is too long.");
    assert.equal(bad({ ...valid, graduationYear: "2".repeat(11) }).graduationYear, "That is too long.");
    assert.equal(bad({ ...valid, website: `https://example.org/${"a".repeat(200)}` }).website, "That is too long.");
    assert.equal(bad({ ...valid, phone: "5".repeat(31) }).phone, "Enter a valid phone number.");
  });

  it("rejects an email longer than 120 characters", () => {
    const email = `${"a".repeat(64)}@${"b".repeat(50)}.example.com`;
    assert.ok(email.length > 120);
    assert.equal(bad({ ...valid, email }).email, "That email address is too long.");
  });

  it("rejects too many or oversized interests, and non-text interests", () => {
    assert.equal(bad({ ...valid, interests: Array.from({ length: 13 }, (_, i) => `Interest ${i}`) }).interests, "Choose fewer interests.");
    assert.equal(bad({ ...valid, interests: ["x".repeat(81)] }).interests, "Choose an interest from the list.");
    assert.equal(bad({ ...valid, interests: [{ a: 1 }] }).interests, "Choose an interest from the list.");
  });

  it("treats non-string fields as empty instead of throwing", () => {
    const errors = bad({ involvement: "student", firstName: 5, lastName: { a: 1 }, email: ["a@b.co"] });
    assert.equal(errors.firstName, "Enter your first name.");
    assert.equal(errors.lastName, "Enter your last name.");
    assert.equal(errors.email, "Enter an email address or phone number.");
    assert.deepEqual(bad(null).involvement, "Choose how you want to be involved.");
  });

  it("rejects prototype keys instead of treating them as a role", () => {
    for (const role of ["__proto__", "constructor", "toString"]) {
      assert.equal(bad({ ...valid, involvement: undefined, role }).involvement, "Choose how you want to be involved.");
      assert.equal(bad({ ...valid, involvement: role }).involvement, "Choose how you want to be involved.");
    }
  });

  it("never echoes submitted values in error messages", () => {
    const secret = "zz-private-value-zz";
    const errors = bad({ involvement: "student", firstName: "", lastName: "", email: secret, phone: secret, website: secret, interests: [secret.repeat(10)] });
    assert.doesNotMatch(JSON.stringify(errors), /zz-private-value-zz/);
  });
});

describe("validateInterest: honeypot", () => {
  it("treats a filled honeypot as spam, even when the rest is invalid", () => {
    assert.deepEqual(validateInterest({ ...valid, company: "Acme" }), { ok: true, spam: true });
    assert.deepEqual(validateInterest({ company: "Acme" }), { ok: true, spam: true });
  });

  it("does not treat a blank honeypot as spam", () => {
    ok({ ...valid, company: "   " });
  });
});

describe("nextStep", () => {
  it("matches what happens next and names no city", () => {
    const family = nextStep("student");
    const support = nextStep("mentor");
    assert.match(family, /what comes next/);
    assert.match(family, /info@higherceiling.org/);
    assert.match(support, /help launch our first cohort/);
    assert.match(support, /info@higherceiling.org/);
    assert.equal(nextStep("family"), family);
    assert.equal(nextStep("host"), support);
    assert.equal(nextStep("school"), support);
    assert.equal(nextStep("supporter"), support);
    assert.doesNotMatch(`${family} ${support}`, /Austin|Texas|Lanett|Alabama|tax-exempt|deduction|\bJAG\b/i);
  });
});

describe("student application answers", () => {
  const answers = {
    grade: "11th",
    school: " Example High ",
    guardianName: "Pat  Baker",
    guardianContact: "pat@example.com",
    curious: "I don't know yet",
    referredBy: "Coach",
  };

  it("keeps them, tidied, for a student", () => {
    const value = ok({ ...valid, ...answers });
    assert.equal(value.grade, "11th");
    assert.equal(value.school, "Example High");
    assert.equal(value.guardianName, "Pat Baker");
    assert.equal(value.guardianContact, "pat@example.com");
    assert.equal(value.curious, "I don't know yet");
    assert.equal(value.referredBy, "Coach");
  });

  it("never stores them for any other role", () => {
    for (const involvement of ["family", "mentor", "host", "school", "supporter"]) {
      const value = ok({ ...valid, ...answers, involvement });
      for (const key of Object.keys(answers) as (keyof typeof answers)[]) assert.equal(value[key], "", `${involvement} ${key}`);
    }
  });

  it("limits their length", () => {
    const errors = bad({ ...valid, ...answers, curious: "x".repeat(601), school: "x".repeat(121), guardianContact: "x".repeat(121) });
    assert.ok(errors.curious && errors.school && errors.guardianContact);
  });
});
