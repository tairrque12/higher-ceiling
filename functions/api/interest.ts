import { nextStep, validateInterest, type Interest } from "../../src/interest/schema";

interface Env {
  /** Optional. Bind a KV namespace named INTEREST to keep founding-list notes. */
  INTEREST?: KVNamespace;
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) return json({ ok: false, errors: { form: "Send JSON." } }, 415);
  const raw = await request.text();
  if (raw.length > 4000) return json({ ok: false, errors: { form: "That note is too long." } }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw || "{}");
  } catch {
    return json({ ok: false, errors: { form: "Send JSON." } }, 400);
  }
  const result = validateInterest(body);
  if (!result.ok) return json({ ok: false, errors: result.errors }, 400);
  if (result.spam) return json({ ok: true, stored: false, message: nextStep("supporter") });

  let stored = false;
  if (env.INTEREST) {
    const record: Interest & { at: string } = { ...result.value, at: new Date().toISOString() };
    await env.INTEREST.put(`interest:${crypto.randomUUID()}`, JSON.stringify(record));
    stored = true;
  }
  return json({ ok: true, stored, message: nextStep(result.value.involvement) });
};
