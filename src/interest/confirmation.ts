import { CONTACT_EMAIL, ROLE_COPY, STORY_URL, SUBJECT_TEMPLATE } from "./email-roles.ts";
import { SITE } from "./email-html.ts";
import { renderGuideEmail } from "./guide-email.ts";
import type { Interest } from "./schema.ts";

export type InterestRecord = Interest & { at: string };

/** Only what sending needs. Production and preview each get their own secret in Pages. */
export interface ConfirmationEnv {
  RESEND_API_KEY?: string;
}

export const FROM = `Tairrque Baker <${CONTACT_EMAIL}>`;
const RESEND_URL = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 8000;
const SIGN_OFF = "Tairrque";
const SUBJECT_WITHOUT_NAME = "We have your details";
const HELP = `If you need us sooner, or this isn't you, write ${CONTACT_EMAIL}.`;

/** Inbox-preview line for HTML and plain-text confirmation emails. */
export const PREHEADER = "We saved your details. Here's what happens next.";

export class ConfirmationSendError extends Error {
  override name = "ConfirmationSendError";
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ESCAPES[char]!).replace(/\u2019/g, "&#8217;");

function typographicHtml(value: string): string {
  return escapeHtml(value);
}

export type RenderedConfirmation = { subject: string; html: string; text: string };

function givenName(record: InterestRecord): string {
  return record.firstName.trim();
}

function paragraphs(record: InterestRecord): string[] {
  if (!Object.hasOwn(ROLE_COPY, record.involvement)) throw new ConfirmationSendError("unknown role");
  const role = ROLE_COPY[record.involvement];
  return [`Thanks for reaching out to Higher Ceiling. ${role.role_line}`, role.next_step, HELP];
}

function asText(name: string, parts: string[], preheader: string): string {
  const lines = [
    ...(preheader ? [preheader, ""] : []),
    ...(name ? [name + ",", ""] : []),
    parts[0]!,
    "",
    parts[1]!,
    "",
    parts[2]!,
    "",
    STORY_URL,
    "",
    SIGN_OFF,
  ];
  return lines.join("\n").replace(/\u2019/g, "'");
}

function asHtml(subject: string, name: string, parts: string[], preheader: string): string {
  const preheaderBlock = preheader
    ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${typographicHtml(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>\n`
    : "";
  const greeting = name ? `<p>${typographicHtml(name)},</p>\n` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${typographicHtml(subject)}</title>
</head>
<body style="margin:0;padding:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;">
${preheaderBlock}${greeting}<p>${typographicHtml(parts[0]!)}</p>
<p>${typographicHtml(parts[1]!)}</p>
<p>${typographicHtml(parts[2]!)}</p>
<p><a href="${STORY_URL}">${typographicHtml(STORY_URL)}</a></p>
<p>${SIGN_OFF}</p>
</body>
</html>
`;
}

/**
 * Pure: builds the subject, HTML and plain-text bodies from a stored record.
 * A short personal note from Tairrque. Uses only first name, role line and
 * next step. Phone, organization, graduation year, field, website, last name,
 * student application answers (school, guardian, and so on),
 * interests, recipient address and timestamp never reach the email.
 */
export function renderConfirmation(record: InterestRecord, preheader: string = PREHEADER, site: string = SITE): RenderedConfirmation {
  if (record.involvement === "guide") return renderGuideEmail(givenName(record), site);
  const name = givenName(record);
  const parts = paragraphs(record);
  const subject = name ? SUBJECT_TEMPLATE.replace("{{first_name}}", name) : SUBJECT_WITHOUT_NAME;
  return { subject, html: asHtml(subject, name, parts, preheader), text: asText(name, parts, preheader) };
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
  site: string = SITE,
): Promise<boolean> {
  if (!record.email.trim()) return false;
  const apiKey = env?.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error("interest: RESEND_API_KEY is missing, confirmation not sent");
    return false;
  }
  const { subject, html, text } = renderConfirmation(record, PREHEADER, site);
  const response = await fetchFn(RESEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [record.email.trim()], reply_to: CONTACT_EMAIL, subject, html, text }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new ConfirmationSendError(`Resend answered ${response.status}`);
  return true;
}
