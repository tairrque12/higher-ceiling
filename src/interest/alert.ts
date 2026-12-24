import { ConfirmationSendError, FROM, type ConfirmationEnv, type InterestRecord } from "./confirmation.ts";
import { CONTACT_EMAIL } from "./email-roles.ts";
import { INVOLVEMENT } from "./schema.ts";

export type AlertKind = { updating: boolean; test: boolean };

/**
 * The note Higher Ceiling gets about a signup. Replying writes to the person who signed up.
 * An application comes from a minor, so their school, guardian and answers stay out of email.
 */
export function renderAlert(record: InterestRecord, { updating, test }: AlertKind): { subject: string; text: string } {
  const role = INVOLVEMENT.find((item) => item.id === record.involvement)?.label ?? "Signup";
  const name = `${record.firstName} ${record.lastName}`.trim();
  const work = record.field ? `, ${record.field}` : "";
  const subject = `${test ? "[Test] " : ""}${updating ? "More from" : `New ${role.toLowerCase()}:`} ${name}${work}`;
  const rows: [string, string | undefined][] = [
    ["Name", name],
    ["Role", role],
    ["Email", record.email],
    ["Phone", record.phone],
    ["What they do", record.field],
    ["Organization", record.organization],
    ["City and state", record.location],
    ["Link to their work", record.website],
    ["What they could show a student", record.offer],
    ["Interests", record.interests.join(", ")],
  ];
  const lines = rows.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
  if (record.involvement === "student") lines.push("", "This is a student application. The rest of their answers are saved with the signup, not in this email.");
  if (record.email) lines.push("", `Reply to this email to write to ${record.firstName}.`);
  return { subject, text: lines.join("\n") };
}

/** Same contract as sendConfirmation: true only once Resend accepts, false without a key, throws without personal details. */
export async function sendAlert(env: ConfirmationEnv | null | undefined, record: InterestRecord, kind: AlertKind, fetchFn: typeof fetch = fetch): Promise<boolean> {
  const apiKey = env?.RESEND_API_KEY?.trim();
  if (!apiKey) return false;
  const response = await fetchFn("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM.replace(/^[^<]+/, "Higher Ceiling signups "), to: [CONTACT_EMAIL], ...(record.email && { reply_to: record.email }), ...renderAlert(record, kind) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new ConfirmationSendError(`Resend answered ${response.status}`);
  return true;
}
