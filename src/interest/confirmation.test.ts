import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PREHEADER, renderConfirmation, sendConfirmation, type InterestRecord } from "./confirmation.ts";
import { ROLE_COPY } from "./email-roles.ts";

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
  interests: ["Skilled trades", "Military service"],
  at: "2026-12-04T18:00:00.000Z",
};
const FORBIDDEN = ["555-0142", "Orgname-Secret", "2031-secret", "Field-Secret", "website-secret", "2026-12-04T18", "Lovelace-Surname"];
const ROLES = ["student", "family", "mentor", "host", "supporter"] as const;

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
  it("renders every role with the shared label, line and next step, and no raw ids or leftover placeholders", () => {
    for (const role of ROLES) {
      const { subject, html, text } = renderConfirmation({ ...base, involvement: role });
      const copy = ROLE_COPY[role];
      assert.equal(subject, "You\u2019re on the founding list, Ada");
      for (const part of [html, text]) {
        assert.ok(part.includes(copy.role_label), `${role} label`);
        assert.ok(part.includes("Skilled trades, Military service"));
        assert.ok(part.includes("ada@example.com"));
        assert.ok(part.includes("info@higherceiling.org"));
        assert.ok(part.includes("https://higherceiling.org/"));
        assert.doesNotMatch(part, /\{\{\w+\}\}/, `${role} leftover placeholder`);
      }
      assert.ok(html.includes(copy.role_line.replace(/\u2019/g, "&#8217;")), `${role} line`);
      assert.ok(text.includes(copy.next_step.replace(/\u2019/g, "'")));
      assert.ok(html.includes("<title>You&#8217;re on the founding list, Ada</title>"));
    }
  });

  it("shows host as Partner and never prints the stored id", () => {
    const { html, text } = renderConfirmation({ ...base, involvement: "host" });
    assert.match(html, />Partner</);
    assert.match(text, /Role:\s+Partner/);
    assert.doesNotMatch(html, />host</i);
    assert.doesNotMatch(text, /Role:\s+host/i);
  });

  it("uses None selected when there are no interests", () => {
    const { html, text } = renderConfirmation({ ...base, interests: [] });
    assert.ok(html.includes("None selected"));
    assert.ok(text.includes("None selected"));
  });

  it("HTML-escapes filled values in the HTML part only", () => {
    const evil = `<script>alert("x")</script> & 'q'`;
    const { subject, html, text } = renderConfirmation({ ...base, firstName: evil, email: "a<b>@example.com", interests: ["<b>bold</b>"] });
    assert.doesNotMatch(html, /<script>/);
    assert.doesNotMatch(html, /<b>bold<\/b>/);
    assert.ok(html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;q&#39;"));
    assert.ok(html.includes("a&lt;b&gt;@example.com"));
    assert.ok(text.includes(evil), "plain text part is not escaped");
    assert.ok(subject.includes(evil), "subject is a header, not HTML");
  });

  it("never includes phone, organization, graduation year, field, website, last name or timestamp", () => {
    const { subject, html, text } = renderConfirmation(base);
    for (const secret of FORBIDDEN) {
      for (const [name, part] of [["subject", subject], ["html", html], ["text", text]] as const) {
        assert.equal(part.includes(secret), false, `${name} leaked ${secret}`);
      }
    }
  });

  it("omits the hidden preheader block while the preheader is empty (not yet approved)", () => {
    assert.equal(PREHEADER, "");
    const { html } = renderConfirmation(base);
    assert.doesNotMatch(html, /display:none/);
    assert.doesNotMatch(html, /&#8199;/);
  });

  it("renders the preheader block when one is supplied", () => {
    const { html } = renderConfirmation(base, "We saved <your> details.");
    assert.match(html, /display:none/);
    assert.ok(html.includes("We saved &lt;your&gt; details."));
  });

  it("does not put the preview-only Subject line in the text part", () => {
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
    assert.equal(call.body.from, "Higher Ceiling <info@higherceiling.org>");
    assert.equal(call.body.reply_to, "info@higherceiling.org");
    assert.deepEqual(call.body.to, ["ada@example.com"]);
    assert.equal(call.body.subject, "You\u2019re on the founding list, Ada");
    assert.match(call.body.html, /<!doctype html>/i);
    assert.match(call.body.text, /You're on the founding list/);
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
