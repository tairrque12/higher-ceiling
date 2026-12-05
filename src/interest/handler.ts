import { sendConfirmation as defaultSendConfirmation, type ConfirmationEnv, type InterestRecord } from "./confirmation.ts";
import { nextStep, validateInterest } from "./schema.ts";

export type { InterestRecord } from "./confirmation.ts";

/** The slice of a Workers KV namespace this endpoint needs. */
export interface KvLike {
  put(key: string, value: string): Promise<void>;
}

export interface InterestEnv extends ConfirmationEnv {
  /** KV binding named INTEREST. Production and preview are bound to separate namespaces in wrangler.toml. */
  INTEREST?: KvLike;
}

export interface HandlerDeps {
  now: () => Date;
  id: () => string;
  /** Resolves true only after the email provider accepted the send. */
  sendConfirmation: (env: unknown, record: InterestRecord) => Promise<boolean>;
}

const MAX_BODY = 6000;
const SAVE_FAILED = "We couldn't save your details. Please try again in a moment, or write info@higherceiling.org.";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

function fail(status: number, errors: Record<string, string>): Response {
  return json({ ok: false, stored: false, errors }, status);
}

/**
 * POST /api/interest. Returns {stored:true} only after the KV write succeeded,
 * and {emailed:true} only after the confirmation email was accepted.
 * Never echoes submitted values and never logs them.
 */
export async function handleInterest(
  request: Request,
  env: InterestEnv,
  deps: Partial<HandlerDeps> = {},
): Promise<Response> {
  const now = deps.now ?? (() => new Date());
  const id = deps.id ?? (() => crypto.randomUUID());
  const sendConfirmation = deps.sendConfirmation ?? defaultSendConfirmation;

  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) return fail(415, { form: "Send JSON." });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, { form: "That submission is too long." });
  let body: unknown;
  try {
    body = JSON.parse(raw || "{}");
  } catch {
    return fail(400, { form: "Send JSON." });
  }

  const result = validateInterest(body);
  if (!result.ok) return fail(400, result.errors);
  // Bots that fill the hidden field get a quiet success and nothing is kept.
  if (result.spam) return json({ ok: true, stored: false, emailed: false, message: nextStep("supporter") });

  if (!env.INTEREST) {
    console.error("interest: INTEREST KV binding is missing");
    return fail(503, { form: SAVE_FAILED });
  }

  const record: InterestRecord = { ...result.value, at: now().toISOString() };
  try {
    await env.INTEREST.put(`interest:${id()}`, JSON.stringify(record));
  } catch (error) {
    // Log the error class only. KV messages can contain keys or values.
    console.error("interest: KV write failed", error instanceof Error ? error.name : "unknown");
    return fail(500, { form: SAVE_FAILED });
  }

  // The signup is already saved. A failed or skipped email never undoes that;
  // the screen uses emailed:false to show "saved, email didn't send".
  let emailed = false;
  try {
    if (record.email) emailed = (await sendConfirmation(env, record)) === true;
  } catch (error) {
    console.error("interest: confirmation send failed", error instanceof Error ? error.name : "unknown");
  }
  return json({ ok: true, stored: true, emailed, message: nextStep(record.involvement) });
}
