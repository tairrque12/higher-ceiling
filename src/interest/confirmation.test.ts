import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FROM, PREHEADER, renderConfirmation, sendConfirmation, type InterestRecord } from "./confirmation.ts";
import { CONTACT_EMAIL, ROLE_COPY, STORY_URL } from "./email-roles.ts";

const base: InterestRecord = {
  involvement: "mentor",
  firstName: "Ada",
  lastName: "Lovelace-Surname",
  email: "ada@example.com",
  phone: "(512) 555-0142",
  organization: "Orgname-Secret Inc",
  graduationYear: "2031-secret",
  field: "Field-Secret",
  website: "https://website-secret.example.com",
  grade: "Grade-Secret",
  school: "School-Secret",
  guardianName: "Guardian-Secret",
  guardianContact: "guardian-secret@example.com",
  curious: "Curious-Secret",
  referredBy: "Referred-Secret",
  interests: ["Skilled trades", "Military service"],
  at: "2026-12-04T18:00:00.000Z",
};
const FORBIDDEN = [
  "555-0142",
  "Orgname-Secret",
  "2031-secret",
  "Field-Secret",
  "website-secret",
  "Grade-Secret",
  "School-Secret",
  "Guardian-Secret",
  "guardian-secret",
  "Curious-Secret",
  "Referred-Secret",
  "2026-12-04T18",
  "Lovelace-Surname",
  "501(c)(3)",
  "tax-deductible",
  "tax deductible",
  "background check",
  "cohort",
  "work experience",
];
const ROLES = ["student", "family", "mentor", "host", "school", "supporter"] as const;
const SIGNED = "Tairrque";
const HELP = `If you need us sooner, or this isn't you, write ${CONTACT_EMAIL}.`;

/** Expected plain-text note, with straight apostrophes, for a named recipient. */
function expectedText(role: (typeof ROLES)[number], name: string): string {
  const copy = ROLE_COPY[role];
  const opening = `Thanks for reaching out to Higher Ceiling. ${copy.role_line}`.replace(/\u2019/g, "'");
  const next = copy.next_step.replace(/\u2019/g, "'");
  return [PREHEADER, "", name + ",", "", opening, "", next, "", HELP, "", STORY_URL, "", SIGNED].join("\n");
}

function sentenceCount(text: string): number {
  const body = text
    .replace(PREHEADER + "\n\n", "")
    .replace(/^.*,\n\n/, "") // drop "Ada," greeting
    .replace(/\nhttps?:\/\/\S+\n/, "\n")
    .replace(/\nTairrque\s*$/, "");
  return body
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

type Call = { url: string; init: RequestInit; body: Record<string, any> };
function mockFetch(respond: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {}, body: JSON.parse(String(init?.body ?? "{}")) });
    return respond();
  }) as typeof fetch;
  return { fn, calls };
}
const accepted = () => Response.json({ id: "email-id-1" }, { status: 200 });
const env = { RESEND_API_KEY: "re_test_key_not_real" };

describe("renderConfirmation", () => {
  it("renders a short personal note for every role, with the role line and next step, and no leftover placeholders", () => {
    for (const role of ROLES) {
      const { subject, html, text } = renderConfirmation({ ...base, involvement: role });
      const copy = ROLE_COPY[role];
      assert.equal(subject, "We have your details, Ada");
      assert.equal(text, expectedText(role, "Ada"));
      const sentences = sentenceCount(text);
      assert.ok(sentences >= 3 && sentences <= 5, `${role} has ${sentences} sentences`);
      assert.ok(text.startsWith(PREHEADER + "\n\nAda,\n"));
      assert.match(text, new RegExp(`\\n${SIGNED}$`));
      assert.ok(html.includes(copy.role_line.replace(/\u2019/g, "&#8217;")), `${role} line`);
      assert.ok(html.includes(copy.next_step.replace(/\u2019/g, "&#8217;")));
      assert.ok(html.includes(CONTACT_EMAIL));
      assert.ok(html.includes(STORY_URL));
      assert.ok(html.includes(SIGNED));
      assert.ok(html.includes("<title>We have your details, Ada</title>"));
      assert.doesNotMatch(html, /\{\{\w+\}\}/);
      assert.doesNotMatch(text, /\{\{\w+\}\}/);
    }
  });

  it("uses the host role line in prose and never prints the stored id", () => {
    const { html, text } = renderConfirmation({ ...base, involvement: "host" });
    assert.ok(text.includes(ROLE_COPY.host.role_line.replace(/\u2019/g, "'")));
    assert.doesNotMatch(text, /\bhost\b/i);
    assert.doesNotMatch(html, /\bhost\b/i);
  });

  it("greets by first name only when one is given, and keeps the subject clean when it is not", () => {
    const named = renderConfirmation(base);
    assert.ok(named.text.startsWith(PREHEADER + "\n\nAda,\n"));
    assert.match(named.html, /<p>Ada,<\/p>/);
    const empty = renderConfirmation({ ...base, firstName: "   " });
    assert.doesNotMatch(empty.text, /^Ada,/);
    assert.doesNotMatch(empty.text, /^,/m);
    assert.equal(empty.subject, "We have your details");
    assert.ok(empty.text.startsWith(PREHEADER + "\n\nThanks for reaching out to Higher Ceiling."));
    assert.ok(empty.text.endsWith(SIGNED));
    assert.doesNotMatch(empty.html, /<p>,<\/p>/);
  });

  it("does not recap interests, the recipient address, or form labels", () => {
    const { subject, html, text } = renderConfirmation({ ...base, interests: [] });
    for (const part of [subject, html, text]) {
      assert.equal(part.includes("None selected"), false);
      assert.equal(part.includes("Skilled trades"), false);
      assert.equal(part.includes("ada@example.com"), false);
      assert.equal(part.includes("What you sent"), false);
      assert.equal(part.includes("Think Bigger"), false);
    }
  });

  it("HTML-escapes filled values in the HTML part only", () => {
    const evil = `<script>alert("x")</script> & 'q'`;
    const { subject, html, text } = renderConfirmation({ ...base, firstName: evil });
    assert.doesNotMatch(html, /<script>/);
    assert.ok(html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;q&#39;"));
    assert.ok(text.includes(evil), "plain text part is not escaped");
    assert.ok(subject.includes(evil), "subject is a header, not HTML");
  });

  it("never includes phone, organization, graduation year, field, website, last name, timestamp, or tax status", () => {
    const { subject, html, text } = renderConfirmation(base);
    for (const secret of FORBIDDEN) {
      for (const [name, part] of [["subject", subject], ["html", html], ["text", text]] as const) {
        assert.equal(part.includes(secret), false, `${name} leaked ${secret}`);
      }
    }
  });

  it("keeps the HTML to plain paragraphs in a system font, with at most one link and no chrome", () => {
    const { html } = renderConfirmation(base);
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /font-family:[^;]*-apple-system/);
    assert.doesNotMatch(html, /<table|<img|<button|<svg/i);
    assert.doesNotMatch(html, /background-color|bgcolor/i);
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs, [STORY_URL]);
    assert.doesNotMatch(html, /mailto:/);
  });

  it("includes the approved inbox preview in both email formats", () => {
    assert.equal(PREHEADER, "We saved your details. Here's what happens next.");
    const { html, text } = renderConfirmation(base);
    assert.match(html, /<div style="display:none;[^"]*">We saved your details\. Here&#39;s what happens next\./);
    assert.ok(text.startsWith(PREHEADER + "\n\n"));
  });

  it("renders the preheader block when one is supplied", () => {
    const { html, text } = renderConfirmation(base, "We saved <your> details.");
    assert.match(html, /display:none/);
    assert.ok(html.includes("We saved &lt;your&gt; details."));
    assert.ok(text.startsWith("We saved <your> details.\n\n"));
    const without = renderConfirmation(base, "");
    assert.doesNotMatch(without.html, /display:none/);
    assert.ok(without.text.startsWith("Ada,\n"));
  });

  it("does not put a Subject line in the text part", () => {
    assert.doesNotMatch(renderConfirmation(base).text, /^Subject:/m);
  });

  it("throws for an unknown role so nothing half-filled is sent", () => {
    assert.throws(() => renderConfirmation({ ...base, involvement: "nobody" as never }));
  });
});

describe("sendConfirmation", () => {
  it("POSTs multipart text+html to Resend with the key, From, Reply-To and subject, and resolves true on 2xx", async () => {
    const { fn, calls } = mockFetch(accepted);
    const sent = await sendConfirmation(env, base, fn);
    assert.equal(sent, true);
    assert.equal(calls.length, 1);
    const call = calls[0]!;
    assert.equal(call.url, "https://api.resend.com/emails");
    assert.equal(call.init.method, "POST");
    const headers = new Headers(call.init.headers);
    assert.equal(headers.get("authorization"), "Bearer re_test_key_not_real");
    assert.equal(headers.get("content-type"), "application/json");
    assert.equal(call.body.from, "Tairrque Baker <info@higherceiling.org>");
    assert.equal(FROM, "Tairrque Baker <info@higherceiling.org>");
    assert.equal(call.body.reply_to, "info@higherceiling.org");
    assert.deepEqual(call.body.to, ["ada@example.com"]);
    assert.equal(call.body.subject, "We have your details, Ada");
    assert.match(call.body.html, /<!doctype html>/i);
    assert.match(call.body.text, /Thanks for reaching out to Higher Ceiling/);
    assert.match(call.body.text, /Tairrque/);
  });

  it("never sends forbidden fields in the request body", async () => {
    const { fn, calls } = mockFetch(accepted);
    await sendConfirmation(env, base, fn);
    const wire = JSON.stringify(calls[0]!.body);
    for (const secret of FORBIDDEN) assert.equal(wire.includes(secret), false, `request leaked ${secret}`);
  });

  it("does not send when the email is empty", async () => {
    const { fn, calls } = mockFetch(accepted);
    assert.equal(await sendConfirmation(env, { ...base, email: "" }, fn), false);
    assert.equal(await sendConfirmation(env, { ...base, email: "   " }, fn), false);
    assert.equal(calls.length, 0);
  });

  it("does not send and resolves false when the key is missing or blank", async () => {
    const { fn, calls } = mockFetch(accepted);
    const logged: string[] = [];
    const original = console.error;
    console.error = (...a: unknown[]) => { logged.push(a.map(String).join(" ")); };
    try {
      assert.equal(await sendConfirmation({}, base, fn), false);
      assert.equal(await sendConfirmation({ RESEND_API_KEY: "" }, base, fn), false);
      assert.equal(await sendConfirmation(undefined, base, fn), false);
    } finally {
      console.error = original;
    }
    assert.equal(calls.length, 0);
    assert.ok(logged.length > 0);
    assert.equal(logged.join("\n").includes("ada@example.com"), false);
  });

  it("throws on a non-2xx response without leaking the body, email or key", async () => {
    const { fn } = mockFetch(() => Response.json({ message: "bad for ada@example.com re_test_key_not_real" }, { status: 422 }));
    await assert.rejects(sendConfirmation(env, base, fn), (error: Error) => {
      assert.equal(error.name, "ConfirmationSendError");
      assert.doesNotMatch(error.message, /ada@example\.com|re_test_key/);
      return true;
    });
  });

  it("throws when fetch itself fails", async () => {
    const fn = (async () => { throw new TypeError("network down for ada@example.com"); }) as typeof fetch;
    await assert.rejects(sendConfirmation(env, base, fn));
  });
});
