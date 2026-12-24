import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleInterest, type InterestRecord, type KvLike } from "./handler.ts";

const valid = { involvement: "mentor", firstName: "Ada", lastName: "Baker", email: "ada@example.com", phone: "(512) 555-0100", organization: "Acme", interests: ["Skilled trades"] };
const NOW = new Date("2026-12-04T18:00:00.000Z");

function post(body: unknown, init: { type?: string; raw?: string } = {}): Request {
  return new Request("https://higherceiling.org/api/interest", {
    method: "POST",
    headers: { "content-type": init.type ?? "application/json" },
    body: init.raw ?? JSON.stringify(body),
  });
}

function memoryKv(): KvLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, async put(key, value) { data.set(key, value); } };
}

function deps(extra: { sent?: InterestRecord[] } = {}) {
  return { now: () => NOW, id: () => "fixed-id", sendConfirmation: async (_env: unknown, record: InterestRecord) => { extra.sent?.push(record); return true; } };
}

async function read(res: Response) { return (await res.json()) as Record<string, any>; }

describe("handleInterest: stored", () => {
  it("stores a valid submission under interest:<id> with a timestamp and returns stored:true", async () => {
    const kv = memoryKv();
    const res = await handleInterest(post(valid), { INTEREST: kv }, deps());
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const body = await read(res);
    assert.equal(body.ok, true);
    assert.equal(body.stored, true);
    assert.match(body.message, /We have your details/);
    assert.deepEqual([...kv.data.keys()], ["interest:fixed-id"]);
    const record = JSON.parse(kv.data.get("interest:fixed-id")!);
    assert.equal(record.firstName, "Ada");
    assert.equal(record.lastName, "Baker");
    assert.equal(record.email, "ada@example.com");
    assert.equal(record.phone, "(512) 555-0100");
    assert.equal(record.organization, "Acme");
    assert.deepEqual(record.interests, ["Skilled trades"]);
    assert.equal(record.at, NOW.toISOString());
  });

  it("stores the role and all selected interests for every involvement", async () => {
    for (const involvement of ["student", "family", "mentor", "host", "supporter"]) {
      const kv = memoryKv();
      const selected = ["Skilled trades", "I’m still figuring it out"];
      const response = await handleInterest(post({ ...valid, involvement, interests: selected }), { INTEREST: kv }, deps());
      assert.equal((await read(response)).stored, true);
      const record = JSON.parse(kv.data.get("interest:fixed-id")!);
      assert.equal(record.involvement, involvement);
      assert.deepEqual(record.interests, selected);
    }
  });

  it("stores each supporter funding choice separately or together", async () => {
    const grants = "Help fund student grants and scholarships";
    const costs = "Help cover program costs";
    for (const interests of [[grants], [costs], [grants, costs]]) {
      const kv = memoryKv();
      const response = await handleInterest(post({ ...valid, involvement: "supporter", interests }), { INTEREST: kv }, deps());
      assert.equal((await read(response)).stored, true);
      const record = JSON.parse(kv.data.get("interest:fixed-id")!);
      assert.deepEqual(record.interests, interests);
    }
  });

  it("adds a guide's later answers to the same signup, without a second email", async () => {
    const kv = memoryKv(), sent: InterestRecord[] = [], uuid = "0b9a6c1e-6f0e-4d1b-9d0a-3f5f0f0a1b2c";
    const guide = { ...valid, involvement: "guide", field: "Welder" };
    const first = await read(await handleInterest(post(guide), { INTEREST: kv }, { ...deps({ sent }), id: () => uuid }));
    assert.equal(first.id, uuid);
    const next = await read(await handleInterest(post({ ...guide, location: "Lanett, Alabama", offer: "A day in the shop", update: uuid }), { INTEREST: kv }, deps({ sent })));
    assert.equal(next.stored, true);
    assert.equal(sent.length, 1);
    assert.deepEqual([...kv.data.keys()], [`interest:${uuid}`]);
    const record = JSON.parse(kv.data.get(`interest:${uuid}`)!);
    assert.deepEqual([record.field, record.location, record.offer], ["Welder", "Lanett, Alabama", "A day in the shop"]);
  });

  it("alerts Higher Ceiling after saving, and a failed alert never affects the signup", async () => {
    const seen: unknown[] = [];
    const sendAlert = async (_env: unknown, record: InterestRecord, kind: unknown) => { seen.push([record.firstName, kind]); throw new Error("mail down"); };
    const body = await read(await handleInterest(post(valid), { INTEREST: memoryKv() }, { ...deps(), sendAlert }));
    assert.deepEqual([body.stored, body.emailed], [true, true]);
    assert.deepEqual(seen, [["Ada", { updating: false, test: false }]]);
    await handleInterest(post({}), { INTEREST: memoryKv() }, { ...deps(), sendAlert });
    await handleInterest(post({ ...valid, company: "bot" }), { INTEREST: memoryKv() }, { ...deps(), sendAlert });
    assert.equal(seen.length, 1);
  });

  it("refuses an update with a made-up id or for another role", async () => {
    const kv = memoryKv(), uuid = "0b9a6c1e-6f0e-4d1b-9d0a-3f5f0f0a1b2c";
    for (const body of [{ ...valid, involvement: "guide", update: "../x" }, { ...valid, involvement: "guide", update: 5 }, { ...valid, update: uuid }]) {
      assert.equal((await handleInterest(post(body), { INTEREST: kv }, deps())).status, 400);
    }
    assert.equal(kv.data.size, 0);
  });

  it("does not store the honeypot field", async () => {
    const kv = memoryKv();
    await handleInterest(post(valid), { INTEREST: kv }, deps());
    assert.equal("company" in JSON.parse([...kv.data.values()][0]!), false);
  });

  it("stores a phone-only registration without attempting email", async () => {
    const sent: InterestRecord[] = [];
    const kv = memoryKv();
    const response = await handleInterest(post({ ...valid, email: "" }), { INTEREST: kv }, deps({ sent }));
    const body = await read(response);
    assert.equal(body.stored, true);
    assert.equal(body.emailed, false);
    assert.equal(sent.length, 0);
    const record = JSON.parse(kv.data.get("interest:fixed-id")!);
    assert.equal(record.email, "");
    assert.equal(record.phone, valid.phone);
  });

  it("calls the confirmation hook once, after the write, with the stored record", async () => {
    const kv = memoryKv();
    const sent: InterestRecord[] = [];
    const order: string[] = [];
    const put = kv.put.bind(kv);
    kv.put = async (k, v) => { order.push("put"); await put(k, v); };
    const res = await handleInterest(post(valid), { INTEREST: kv }, {
      ...deps(),
      sendConfirmation: async (_env, record) => { order.push("send"); sent.push(record); return true; },
    });
    assert.equal(res.status, 200);
    assert.deepEqual(order, ["put", "send"]);
    assert.equal(sent.length, 1);
    assert.equal(sent[0]!.email, "ada@example.com");
  });

  it("still reports stored:true if the confirmation hook throws", async () => {
    const kv = memoryKv();
    const res = await handleInterest(post(valid), { INTEREST: kv }, {
      ...deps(),
      sendConfirmation: async () => { throw new Error("mail down for ada@example.com"); },
    });
    assert.equal(res.status, 200);
    const body = await read(res);
    assert.equal(body.stored, true);
    assert.equal(body.emailed, false);
    assert.equal(kv.data.size, 1);
  });

  it("returns emailed:true only after the confirmation send is accepted", async () => {
    const res = await handleInterest(post(valid), { INTEREST: memoryKv() }, deps());
    const body = await read(res);
    assert.equal(body.stored, true);
    assert.equal(body.emailed, true);
  });

  it("returns emailed:false with stored:true when the send is skipped (for example the key is missing)", async () => {
    const res = await handleInterest(post(valid), { INTEREST: memoryKv() }, { ...deps(), sendConfirmation: async () => false });
    const body = await read(res);
    assert.equal(body.stored, true);
    assert.equal(body.emailed, false);
  });

  it("waits for the send before answering, so emailed is never optimistic", async () => {
    let finished = false;
    const res = await handleInterest(post(valid), { INTEREST: memoryKv() }, {
      ...deps(),
      sendConfirmation: async () => { await new Promise((r) => setTimeout(r, 20)); finished = true; return true; },
    });
    assert.equal(finished, true);
    assert.equal((await read(res)).emailed, true);
  });

  it("logs only the error class when the send throws, and the response carries no PII", async () => {
    const logged: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
    try {
      const res = await handleInterest(post(valid), { INTEREST: memoryKv() }, {
        ...deps(),
        sendConfirmation: async () => { throw new Error("mail down for ada@example.com"); },
      });
      const text = JSON.stringify(await read(res));
      for (const secret of ["ada@example.com", "Ada", "Baker", "555-0100", "Acme"]) {
        assert.equal(text.includes(secret), false, `body leaked ${secret}`);
        assert.equal(logged.join("\n").includes(secret), false, `log leaked ${secret}`);
      }
      assert.ok(logged.join("\n").includes("Error"));
    } finally {
      console.error = original;
    }
  });

  it("wires the real hook: key present -> Resend accepts -> emailed:true; key missing -> emailed:false", async () => {
    const realFetch = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => { calls.push(`${String(url)} ${JSON.parse(String(init?.body)).to}`); return Response.json({ id: "x" }); }) as typeof fetch;
    const original = console.error;
    console.error = () => {};
    try {
      const withKey = await read(await handleInterest(post(valid), { INTEREST: memoryKv(), RESEND_API_KEY: "re_test" }, { now: () => NOW, id: () => "a" }));
      assert.equal(withKey.emailed, true);
      const noKey = await read(await handleInterest(post(valid), { INTEREST: memoryKv() }, { now: () => NOW, id: () => "b" }));
      assert.equal(noKey.emailed, false);
      assert.equal(noKey.stored, true);
      // One to the person, one to Higher Ceiling.
      assert.deepEqual(calls.sort(), ["https://api.resend.com/emails ada@example.com", "https://api.resend.com/emails info@higherceiling.org"]);
    } finally {
      globalThis.fetch = realFetch;
      console.error = original;
    }
  });
});

describe("handleInterest: storage unavailable", () => {
  it("returns 503 {stored:false} when INTEREST is not bound, never a fake success", async () => {
    const sent: InterestRecord[] = [];
    const res = await handleInterest(post(valid), {}, deps({ sent }));
    assert.equal(res.status, 503);
    const body = await read(res);
    assert.equal(body.ok, false);
    assert.equal(body.stored, false);
    assert.ok(body.errors.form);
    assert.equal(sent.length, 0);
  });

  it("returns 500 {stored:false} when the KV write fails, and does not send a confirmation", async () => {
    const sent: InterestRecord[] = [];
    const kv: KvLike = { async put() { throw new Error("KV PUT failed for ada@example.com"); } };
    const res = await handleInterest(post(valid), { INTEREST: kv }, deps({ sent }));
    assert.equal(res.status, 500);
    const body = await read(res);
    assert.equal(body.ok, false);
    assert.equal(body.stored, false);
    assert.equal(sent.length, 0);
  });

  it("never echoes PII in the failure body or in logs", async () => {
    const logged: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
    try {
      const kv: KvLike = { async put() { throw new Error("KV PUT failed for ada@example.com"); } };
      const res = await handleInterest(post(valid), { INTEREST: kv }, deps());
      const text = JSON.stringify(await read(res));
      for (const secret of ["ada@example.com", "Ada", "Baker", "555-0100"]) {
        assert.equal(text.includes(secret), false, `body leaked ${secret}`);
        assert.equal(logged.join("\n").includes(secret), false, `log leaked ${secret}`);
      }
      assert.ok(logged.length > 0, "a failure should be logged without PII");
    } finally {
      console.error = original;
    }
  });
});

describe("handleInterest: honeypot", () => {
  it("accepts silently without storing or sending", async () => {
    const kv = memoryKv();
    const sent: InterestRecord[] = [];
    const res = await handleInterest(post({ ...valid, company: "Acme" }), { INTEREST: kv }, deps({ sent }));
    assert.equal(res.status, 200);
    const body = await read(res);
    assert.equal(body.ok, true);
    assert.equal(body.stored, false);
    assert.equal(body.emailed, false);
    assert.equal(kv.data.size, 0);
    assert.equal(sent.length, 0);
  });
});

describe("handleInterest: invalid input", () => {
  it("returns 400 with field errors and writes nothing", async () => {
    const kv = memoryKv();
    const res = await handleInterest(post({ involvement: "mentor", email: "nope" }), { INTEREST: kv }, deps());
    assert.equal(res.status, 400);
    const body = await read(res);
    assert.equal(body.ok, false);
    assert.equal(body.stored, false);
    assert.ok(body.errors.firstName && body.errors.lastName && body.errors.email);
    assert.equal(kv.data.size, 0);
  });

  it("does not echo submitted values in the error body", async () => {
    const res = await handleInterest(post({ involvement: "mentor", firstName: "", lastName: "", email: "zz-private@@" }), { INTEREST: memoryKv() }, deps());
    assert.doesNotMatch(JSON.stringify(await read(res)), /zz-private/);
  });

  it("returns 415 for a non-JSON content type, 400 for broken JSON and 413 for an oversized body", async () => {
    const kv = memoryKv();
    assert.equal((await handleInterest(post(valid, { type: "text/plain" }), { INTEREST: kv }, deps())).status, 415);
    assert.equal((await handleInterest(post(null, { raw: "{not json" }), { INTEREST: kv }, deps())).status, 400);
    assert.equal((await handleInterest(post(null, { raw: JSON.stringify({ ...valid, field: "x".repeat(7000) }) }), { INTEREST: kv }, deps())).status, 413);
    assert.equal(kv.data.size, 0);
  });
});
