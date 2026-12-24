import { sendConfirmation as defaultSendConfirmation, type ConfirmationEnv, type InterestRecord } from "./confirmation.ts";
import { sendAlert as defaultSendAlert, type AlertKind } from "./alert.ts";
import { SITE } from "./email-html.ts";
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
  /** Tells Higher Ceiling about the signup. Never changes what the visitor sees. */
  sendAlert: (env: unknown, record: InterestRecord, kind: AlertKind) => Promise<boolean>;
}

const MAX_BODY = 6000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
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
  // Emails from the live site use its own pictures. A preview uses the preview's.
  const url = new URL(request.url), test = !/^(www\.)?higherceiling\.org$/.test(url.hostname), site = test ? url.origin : SITE;
  const sendConfirmation = deps.sendConfirmation ?? ((e, record) => defaultSendConfirmation(e as InterestEnv, record, fetch, site));
  const sendAlert = deps.sendAlert ?? ((e, record, kind) => defaultSendAlert(e as InterestEnv, record, kind, fetch, site));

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

  // A guide who just signed can add answers. They send back the random id this endpoint gave them,
  // and the fuller signup replaces the first one, so there is one record per person.
  const given = (body as { update?: unknown }).update;
  const updating = given !== undefined;
  if (updating && (typeof given !== "string" || !UUID.test(given) || result.value.involvement !== "guide")) return fail(400, { form: "That signup wasn't found." });
  const key = updating ? (given as string) : id();

  const record: InterestRecord = { ...result.value, at: now().toISOString() };
  try {
    await env.INTEREST.put(`interest:${key}`, JSON.stringify(record));
  } catch (error) {
    // Log the error class only. KV messages can contain keys or values.
    console.error("interest: KV write failed", error instanceof Error ? error.name : "unknown");
    return fail(500, { form: SAVE_FAILED });
  }

  // The signup is already saved. A failed or skipped email never undoes that;
  // the screen uses emailed:false to show "saved, email didn't send".
  const attempt = async (what: string, send: () => Promise<boolean>): Promise<boolean> => {
    try {
      return (await send()) === true;
    } catch (error) {
      console.error(`interest: ${what} send failed`, error instanceof Error ? error.name : "unknown");
      return false;
    }
  };
  const [emailed] = await Promise.all([
    record.email && !updating ? attempt("confirmation", () => sendConfirmation(env, record)) : false,
    attempt("alert", () => sendAlert(env, record, { updating, test })),
  ]);
  return json({ ok: true, stored: true, emailed, id: key, message: nextStep(record.involvement) });
}
