import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { emailNotice, emailPlain, foundingLede, ROLE_COPY, roleLabel } from "./roleCopy.ts";
import { interestHelp, roles } from "./roles.ts";
import { buildPayload, emptyDetails, submitButton, submitJoin, validateDetails, type Details, type JoinStatus } from "./submit.ts";

const details: Details = { ...emptyDetails, first: " Ada ", last: "Baker", email: "ada@example.com", phone: "(512) 555-0100", organization: "Acme" };

function fetchReturning(status: number, body: unknown): typeof fetch {
  return (async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })) as typeof fetch;
}

describe("validateDetails", () => {
  it("requires first and last name and at least one contact method", () => {
    assert.deepEqual(validateDetails({ ...emptyDetails, first: "Ada", last: "Baker", email: "ada@example.com" }), {});
    const errors = validateDetails(emptyDetails);
    assert.equal(errors.first, "Enter your first name.");
    assert.equal(errors.last, "Enter your last name.");
    assert.deepEqual(validateDetails({ ...emptyDetails, first: "Ada", last: "Baker", phone: "5125550100" }), {});
    assert.deepEqual(validateDetails(details), {});
    assert.equal(errors.email, "Enter an email address or phone number.");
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
      grade: "",
      school: "",
      guardianName: "",
      guardianContact: "",
      curious: "",
      referredBy: "",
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

  it("does not show success unless the server confirms a save", async () => {
    for (const body of [{ ok: true, stored: false }, { ok: true }]) {
      const seen: JoinStatus[] = [];
      const result = await submitJoin(buildPayload("student", [], details), fetchReturning(200, body), s => seen.push(s));
      assert.equal(result.kind, "error");
      assert.deepEqual(seen, ["sending", "error"]);
    }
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
    if (result.kind === "error") assert.equal(result.errorReason, "network");
  });

  it("labels a server rejection separately from a network failure", async () => {
    const server = await submitJoin(
      buildPayload("student", [], details),
      fetchReturning(400, { ok: false, stored: false, errors: { email: "bad" } }),
      () => {},
    );
    assert.equal(server.kind, "error");
    if (server.kind === "error") assert.equal(server.errorReason, "server");

    const network = await submitJoin(
      buildPayload("student", [], details),
      (async () => { throw new Error("offline"); }) as typeof fetch,
      () => {},
    );
    assert.equal(network.kind, "error");
    if (network.kind === "error") assert.equal(network.errorReason, "network");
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
  it("is disabled while sending and otherwise says what it does", () => {
    assert.deepEqual(submitButton("sending"), { disabled: true, label: "Sending…" });
    for (const status of ["idle", "error", "success"] as const) {
      assert.equal(submitButton(status).disabled, false);
      assert.equal(submitButton(status).label, "Send");
    }
  });
});

describe("email notice", () => {
  it("shows the on-its-way line when emailed is true", async () => {
    const result = await submitJoin(buildPayload("student", [], details), fetchReturning(200, { ok: true, stored: true, emailed: true }), () => {});
    assert.equal(result.kind, "success");
    if (result.kind !== "success") return;
    assert.equal(result.emailed, true);
    assert.equal(emailNotice(result), "sent");
    assert.equal(emailPlain("sent", "ada@example.com"), "A confirmation email is on its way to ada@example.com. If it doesn’t arrive, check your spam folder or write info@higherceiling.org.");
  });

  it("shows the saved note only when emailed is false", async () => {
    const result = await submitJoin(buildPayload("host", [], details), fetchReturning(200, { ok: true, stored: true, emailed: false }), () => {});
    assert.equal(result.kind, "success");
    if (result.kind !== "success") return;
    assert.equal(result.emailed, false);
    assert.equal(emailNotice(result), "failed");
    assert.match(emailPlain("failed", "ada@example.com") ?? "", /Your details are saved, but we couldn’t send the confirmation email to ada@example.com/);
    assert.match(emailPlain("failed", "ada@example.com") ?? "", /info@higherceiling.org/);
  });

  it("treats a missing emailed field as success with no email line and no failure note", async () => {
    const result = await submitJoin(buildPayload("student", [], details), fetchReturning(200, { ok: true, stored: true, message: "We have your details." }), () => {});
    assert.equal(result.kind, "success");
    if (result.kind !== "success") return;
    assert.equal(result.stored, true);
    assert.equal(result.emailed, undefined);
    assert.equal(emailNotice(result), "none");
    assert.equal(emailPlain("none", "ada@example.com"), null);
  });

  it("makes no email claim when nothing was stored", () => {
    assert.equal(emailNotice({ stored: false, emailed: true }), "none");
    assert.equal(emailNotice({ stored: false, emailed: false }), "none");
  });
});

describe("role label map", () => {
  it("shows host as Employer and supporter as Donor or supporter without renaming the stored ids", () => {
    assert.equal(roleLabel("host"), "Employer");
    assert.equal(roleLabel("supporter"), "Donor or supporter");
    assert.equal(roleLabel("student"), "Student");
    assert.equal(roleLabel("family"), "Parent or guardian");
    assert.equal(roleLabel("mentor"), "Mentor");
    assert.equal(roles.host.title, "Employer");
    assert.equal(Object.hasOwn(roles, "host"), true);
    assert.equal(Object.hasOwn(roles, "partner"), false);
    assert.equal(Object.hasOwn(ROLE_COPY, "host"), true);
    assert.equal(foundingLede("student"), "We have your details. You don’t need to have it figured out.");
    assert.match(foundingLede("host"), /We have your details/);
    assert.match(ROLE_COPY.host.roleLine, /workplace/);
    assert.match(ROLE_COPY.host.nextStep, /a visit, work experience, or an interview/);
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
    assert.match(source, /Confirmation/);

    assert.doesNotMatch(source, /Thanks, you're on the list/);
    assert.doesNotMatch(source, /YOUR FIRST STEP/);
  });
});

describe("supporter funding interests", () => {
  it("keeps grants and fellowship costs independently selectable and distinct in the payload", () => {
    const grants = "Help fund student grants and scholarships";
    const costs = "Help cover program costs";
    assert.ok((roles.supporter.interests as readonly string[]).includes(grants));
    assert.ok((roles.supporter.interests as readonly string[]).includes(costs));
    assert.ok(interestHelp[grants]);
    assert.ok(interestHelp[costs]);
    for (const interests of [[grants], [costs], [grants, costs]]) {
      assert.deepEqual(buildPayload("supporter", interests, details).interests, interests);
    }
  });
});

describe("student application", () => {
  it("asks students, and only students, for grade, school and a parent or guardian", () => {
    const errors = validateDetails(details, "student");
    assert.deepEqual(Object.keys(errors).sort(), ["grade", "guardianContact", "guardianName", "school"]);
    for (const role of ["family", "mentor", "host", "school", "supporter"]) assert.deepEqual(validateDetails(details, role), {});
    const full = { ...details, grade: "11th", school: "Example High", guardianName: "Pat", guardianContact: "5125550100" };
    assert.deepEqual(validateDetails(full, "student"), {});
    assert.equal(submitButton("idle", "student").label, "Send my application");
  });
});
