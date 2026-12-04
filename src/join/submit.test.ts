import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildPayload, emptyDetails, submitButton, submitJoin, validateDetails, type Details, type JoinStatus } from "./submit.ts";

const details: Details = { ...emptyDetails, first: " Ada ", last: "Baker", email: "ada@example.com", phone: "(512) 555-0100", organization: "Acme" };

function fetchReturning(status: number, body: unknown): typeof fetch {
  return (async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })) as typeof fetch;
}

describe("validateDetails", () => {
  it("requires first name, last name and a valid email; phone is optional", () => {
    assert.deepEqual(validateDetails({ ...emptyDetails, first: "Ada", last: "Baker", email: "ada@example.com" }), {});
    const errors = validateDetails(emptyDetails);
    assert.equal(errors.first, "Enter your first name.");
    assert.equal(errors.last, "Enter your last name.");
    assert.equal(errors.email, "Enter a valid email address.");
  });

  it("rejects a phone number that is not a phone number, and a bad website", () => {
    assert.equal(validateDetails({ ...details, phone: "abc" }).phone, "Enter a valid phone number.");
    assert.equal(validateDetails({ ...details, website: "nope" }).website, "Enter a valid website URL beginning with https://.");
  });
});

describe("buildPayload", () => {
  it("maps the form to the API fields, trimmed, with the honeypot empty", () => {
    const payload = buildPayload("mentor", ["Skilled trades"], details);
    assert.deepEqual(payload, {
      involvement: "mentor",
      interests: ["Skilled trades"],
      firstName: "Ada",
      lastName: "Baker",
      email: "ada@example.com",
      phone: "(512) 555-0100",
      organization: "Acme",
      graduationYear: "",
      field: "",
      website: "",
      company: "",
    });
  });
});

describe("submitJoin states", () => {
  it("goes sending then success on a stored response", async () => {
    const seen: JoinStatus[] = [];
    const result = await submitJoin(buildPayload("student", [], details), fetchReturning(200, { ok: true, stored: true, message: "x" }), (s) => seen.push(s));
    assert.deepEqual(seen, ["sending", "success"]);
    assert.equal(result.kind, "success");
  });

  it("goes sending then error on a 503 {stored:false} and keeps a clear message", async () => {
    const seen: JoinStatus[] = [];
    const result = await submitJoin(buildPayload("student", [], details), fetchReturning(503, { ok: false, stored: false, errors: { form: "We couldn't save your details." } }), (s) => seen.push(s));
    assert.deepEqual(seen, ["sending", "error"]);
    assert.equal(result.kind, "error");
    if (result.kind === "error") assert.match(result.message, /couldn't save|try again/i);
  });

  it("surfaces field errors from a 400 so the form can show them", async () => {
    const result = await submitJoin(buildPayload("student", [], details), fetchReturning(400, { ok: false, stored: false, errors: { email: "Enter a valid email address." } }), () => {});
    assert.equal(result.kind, "error");
    if (result.kind === "error") assert.equal(result.fieldErrors.email, "Enter a valid email address.");
  });

  it("treats a network failure as an error, not a success", async () => {
    const failing = (async () => { throw new TypeError("network down"); }) as typeof fetch;
    const seen: JoinStatus[] = [];
    const result = await submitJoin(buildPayload("student", [], details), failing, (s) => seen.push(s));
    assert.deepEqual(seen, ["sending", "error"]);
    assert.equal(result.kind, "error");
  });

  it("treats a 200 without ok:true (for example an HTML fallback) as an error", async () => {
    const html = (async () => new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } })) as typeof fetch;
    assert.equal((await submitJoin(buildPayload("student", [], details), html, () => {})).kind, "error");
  });

  it("POSTs JSON to /api/interest", async () => {
    let call: { url: string; init?: RequestInit } | undefined;
    const spy = (async (url: string, init?: RequestInit) => { call = { url, init }; return new Response(JSON.stringify({ ok: true, stored: true }), { status: 200 }); }) as unknown as typeof fetch;
    await submitJoin(buildPayload("student", [], details), spy, () => {});
    assert.equal(call?.url, "/api/interest");
    assert.equal(call?.init?.method, "POST");
    assert.equal((call?.init?.headers as Record<string, string>)["content-type"], "application/json");
    assert.equal(JSON.parse(String(call?.init?.body)).email, "ada@example.com");
  });
});

describe("submitButton", () => {
  it("is disabled and says Sending while sending, enabled otherwise", () => {
    assert.deepEqual(submitButton("sending"), { disabled: true, label: "Sending…" });
    for (const status of ["idle", "error"] as const) {
      assert.equal(submitButton(status).disabled, false);
      assert.equal(submitButton(status).label, "Register my interest");
    }
  });
});

describe("JoinPage source", () => {
  it("has no development-preview or simulated labels and uses the submit module", () => {
    const source = readFileSync(new URL("./JoinPage.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(source, /development preview/i);
    assert.doesNotMatch(source, /simulate/i);
    assert.doesNotMatch(source, /has not been (registered|saved)|will not be sent/i);
    assert.match(source, /submitJoin/);
    assert.match(source, /disabled=\{/);
  });
});
