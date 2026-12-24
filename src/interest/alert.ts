import { ConfirmationSendError, FROM, type ConfirmationEnv, type InterestRecord } from "./confirmation.ts";
import { button, escapeHtml, heading, label, link, paragraph, plate, READ, row, shell, SITE } from "./email-html.ts";
import { CONTACT_EMAIL } from "./email-roles.ts";
import { INVOLVEMENT } from "./schema.ts";

export type AlertKind = { updating: boolean; test: boolean };

const QUESTION = "What they could help a student see, learn, or do";

/**
 * The note Higher Ceiling gets about a signup. Replying writes to the person who signed up.
 * An application comes from a minor, so their school, guardian and answers stay out of email.
 */
export function renderAlert(record: InterestRecord, { updating, test }: AlertKind, site: string = SITE): { subject: string; text: string; html: string } {
  const role = INVOLVEMENT.find((item) => item.id === record.involvement)?.label.replace("Host", "Employer") ?? "Signup";
  const name = `${record.firstName} ${record.lastName}`.trim();
  const work = record.field ? `, ${record.field}` : "";
  const subject = `${test ? "[Test] " : ""}${updating ? "More from" : `New ${role.toLowerCase()}:`} ${name}${work}`;
  // Encoded, so an odd address can't add recipients or text to the reply.
  const mailto = `mailto:${encodeURIComponent(record.email).replace("%40", "@")}`;
  const web = /^https?:\/\//i.test(record.website) ? record.website : "";
  const rows: [label: string, value: string | undefined, href?: string][] = [
    ["Email", record.email, mailto],
    ["Phone", record.phone, `tel:${record.phone.replace(/[^+\d]/g, "")}`],
    ["City and state", record.location],
    ["Link to their work", record.website, web],
    ["Organization", record.organization],
    ["Interests", record.interests.join(", ")],
  ];
  const given = rows.filter(([, value]) => value);
  const student = "This is a student. The adult they named and any other answers are saved with the signup, not in this email.";
  const lines = [`Name: ${name}`, `Role: ${role}`, ...(record.field ? [`Job title: ${record.field}`] : []), ...(record.offer ? ["", `${QUESTION}:`, record.offer, ""] : []), ...given.map(([label, value]) => `${label}: ${value}`)];
  if (record.involvement === "student") lines.push("", student);
  if (record.email) lines.push("", `Reply to this email to write to ${record.firstName}.`);

  const cell = "padding:12px 0;border-top:1px solid #4a4038;vertical-align:top;";
  const details = given.map(([title, value, href]) => `<tr><td style="${cell}font-family:${READ};font-size:15px;line-height:1.5;color:#d9d2c9;width:38%;padding-right:12px;">${escapeHtml(title)}</td><td style="${cell}font-family:${READ};font-size:17px;line-height:1.4;color:#ffffff;overflow-wrap:anywhere;">${href ? link(href, value!) : escapeHtml(value!)}</td></tr>`).join("");
  const kicker = `${test ? "Test signup. " : ""}${updating ? `${record.firstName} answered more questions` : `New ${role.toLowerCase()}${record.involvement === "guide" ? " on the door" : ""}`}`;
  const quote = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#fff6e4" style="padding:22px 24px 24px;background-color:#fff6e4;border-left:6px solid #ffb64d;">${label(QUESTION, "#7a4a08")}<p style="margin:0;font-family:${READ};font-size:21px;line-height:1.45;color:#241a10;overflow-wrap:anywhere;">${escapeHtml(record.offer ?? "")}</p></td></tr></table>`;
  const html = shell({
    title: subject,
    preheader: record.offer || [record.field, record.email || record.phone].filter(Boolean).join(", "),
    rows:
      row(label(kicker), 34) + row(heading(name, 60)) +
      (record.field ? row(plate(record.field), 16) : "") +
      (record.offer ? row(quote, 28) : "") +
      row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${details}</table>`, 28) +
      (record.involvement === "student" ? row(paragraph(student), 16) : "") +
      (record.email ? row(button(`${mailto}?subject=${encodeURIComponent("Your signup with Higher Ceiling")}`, `Write to ${record.firstName}`), 24) : ""),
    footer: escapeHtml(record.email ? `Replying to this email also writes to ${record.firstName}.` : "They left a phone number, not an email address."),
    site,
  });
  return { subject, text: lines.join("\n"), html };
}

/** Same contract as sendConfirmation: true only once Resend accepts, false without a key, throws without personal details. */
export async function sendAlert(env: ConfirmationEnv | null | undefined, record: InterestRecord, kind: AlertKind, fetchFn: typeof fetch = fetch, site: string = SITE): Promise<boolean> {
  const apiKey = env?.RESEND_API_KEY?.trim();
  if (!apiKey) return false;
  const response = await fetchFn("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM.replace(/^[^<]+/, "Higher Ceiling signups "), to: [CONTACT_EMAIL], ...(record.email && { reply_to: record.email }), ...renderAlert(record, kind, site) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new ConfirmationSendError(`Resend answered ${response.status}`);
  return true;
}
