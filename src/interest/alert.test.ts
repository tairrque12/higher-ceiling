import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderAlert, sendAlert } from "./alert.ts";
import type { InterestRecord } from "./confirmation.ts";

const guide: InterestRecord = {
  involvement: "guide", firstName: "Jasmine", lastName: "Cole", email: "jasmine@example.com", phone: "", organization: "", graduationYear: "", field: "Welder", website: "",
  grade: "", school: "", guardianName: "", guardianContact: "", curious: "", referredBy: "", interests: [], at: "2026-12-24T00:00:00.000Z",
};
const live = { updating: false, test: false };

describe("signup alert", () => {
  it("says who signed and leaves out empty answers", () => {
    const { subject, text } = renderAlert(guide, live);
    assert.equal(subject, "New guide: Jasmine Cole, Welder");
    assert.match(text, /Email: jasmine@example\.com/);
    assert.doesNotMatch(text, /Phone|City/);
  });
  it("names later answers and test signups", () => {
    const { subject, text } = renderAlert({ ...guide, location: "Lanett, Alabama", offer: "A day in the shop" }, { updating: true, test: true });
    assert.equal(subject, "[Test] More from Jasmine Cole, Welder");
    assert.match(text, /see, learn, or do:\nA day in the shop\n[^]*City and state: Lanett, Alabama/);
  });
  it("names other roles plainly, and only guides are on the door", () => {
    const employer = renderAlert({ ...guide, involvement: "host", organization: "Ellis Steel" }, live);
    assert.match(employer.subject, /^New employer: /);
    assert.match(employer.text, /Organization: Ellis Steel/);
    assert.doesNotMatch(employer.html, /on the door/);
    assert.match(renderAlert(guide, live).html, /New guide on the door/);
  });

  it("keeps a student's private answers out of email", () => {
    const { text, html } = renderAlert({ ...guide, involvement: "student", school: "Secret High", guardianName: "Secret Parent", guardianContact: "secret", curious: "Secret answer", grade: "Secret 9" }, live);
    assert.doesNotMatch(text + html, /secret/i);
  });
  it("shows the answer in the designed version, and treats everything typed as text", () => {
    const { html } = renderAlert({ ...guide, field: "<b>Welder</b>", offer: `<img src=x onerror="alert(1)">`, website: "javascript:alert(1)" }, live, "https://preview.example");
    assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;") && html.includes("&lt;b&gt;Welder"));
    assert.doesNotMatch(html, /<img|<b>|href="javascript/);
    assert.ok(html.includes("https://preview.example/email/"));
  });
  it("keeps an odd address from adding to the reply", () => {
    const { html } = renderAlert({ ...guide, email: "a?bcc=x@evil.example" }, live);
    assert.doesNotMatch(html, /href="mailto:[^"]*\?bcc/);
    assert.ok(html.includes('href="mailto:a%3Fbcc%3Dx@evil.example"'));
  });
  it("sends to Higher Ceiling with replies going to the person, and skips without a key", async () => {
    const bodies: Record<string, unknown>[] = [];
    const ok = (async (_url: unknown, init?: RequestInit) => { bodies.push(JSON.parse(String(init?.body))); return Response.json({ id: "1" }); }) as typeof fetch;
    assert.equal(await sendAlert({ RESEND_API_KEY: "test" }, guide, live, ok), true);
    assert.deepEqual([bodies[0]!.to, bodies[0]!.reply_to, bodies[0]!.from], [["info@higherceiling.org"], "jasmine@example.com", "Higher Ceiling signups <info@higherceiling.org>"]);
    assert.equal(await sendAlert({}, guide, live, ok), false);
    assert.equal(bodies.length, 1);
    await assert.rejects(sendAlert({ RESEND_API_KEY: "test" }, guide, live, (async () => new Response("", { status: 500 })) as typeof fetch), (e: Error) => !e.message.includes("jasmine"));
  });
});
