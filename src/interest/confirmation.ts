import { HTML_TEMPLATE, TEXT_TEMPLATE } from "./confirmation-templates.ts";
import { CONTACT_EMAIL, ROLE_COPY, STORY_URL, SUBJECT_TEMPLATE } from "./email-roles.ts";
import type { Interest } from "./schema.ts";

export type InterestRecord = Interest & { at: string };

/** Only what sending needs. Production and preview each get their own secret in Pages. */
export interface ConfirmationEnv {
  RESEND_API_KEY?: string;
}

export const FROM = `Higher Ceiling <${CONTACT_EMAIL}>`;
const RESEND_URL = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 8000;

/**
 * Hidden inbox-preview line. NOT approved yet, so it stays empty and the block
 * is left out of the HTML. To turn it on, change this to the approved line
 * (the recommended option was "We saved your details. Here’s what happens next.").
 */
export const PREHEADER = "";

export class ConfirmationSendError extends Error {
  override name = "ConfirmationSendError";
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (char) => ESCAPES[char]!);

function fill(template: string, values: Record<string, string>, html: boolean): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? (html ? escapeHtml(values[key]!) : values[key]!) : match,
  );
}

export type RenderedConfirmation = { subject: string; html: string; text: string };

/**
 * Pure: builds the subject, HTML and plain-text bodies from a stored record.
 * Uses only first name, email, role and interests. Phone, organization,
 * graduation year, field, website, last name and timestamp never reach the email.
 */
export function renderConfirmation(record: InterestRecord, preheader: string = PREHEADER): RenderedConfirmation {
  if (!Object.hasOwn(ROLE_COPY, record.involvement)) throw new ConfirmationSendError("unknown role");
  const role = ROLE_COPY[record.involvement];
  const subject = SUBJECT_TEMPLATE.replace("{{first_name}}", record.firstName);
  const values: Record<string, string> = {
    first_name: record.firstName,
    email: record.email,
    role_label: role.role_label,
    role_line: role.role_line,
    next_step: role.next_step,
    interests: record.interests.length > 0 ? record.interests.join(", ") : "None selected",
    contact_email: CONTACT_EMAIL,
    story_url: STORY_URL,
    subject,
  };
  const preheaderBlock = preheader
    ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>`
    : "";
  // The approved plain-text previews use straight apostrophes.
  const text = fill(TEXT_TEMPLATE, values, false).replace(/\u2019/g, "'");
  const html = fill(HTML_TEMPLATE.replace("{{preheader_block}}", preheaderBlock), values, true).replace(/\u2019/g, "&#8217;");
  return { subject, html, text };
}

/**
 * Sends the confirmation through Resend's REST API, called once after a signup
 * is stored. Resolves true only after Resend accepted the send (2xx). Resolves
 * false when nothing was sent on purpose (no email, or no API key configured).
 * Throws ConfirmationSendError on a non-2xx answer and rethrows network errors;
 * messages never include the address, body or key. The caller logs the class only.
 */
export async function sendConfirmation(
  env: ConfirmationEnv | null | undefined,
  record: InterestRecord,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!record.email.trim()) return false;
  const apiKey = env?.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error("interest: RESEND_API_KEY is missing, confirmation not sent");
    return false;
  }
  const { subject, html, text } = renderConfirmation(record);
  const response = await fetchFn(RESEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [record.email.trim()], reply_to: CONTACT_EMAIL, subject, html, text }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new ConfirmationSendError(`Resend answered ${response.status}`);
  return true;
}
