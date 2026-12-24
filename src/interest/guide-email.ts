/** The email a guide gets the moment they sign the door. */
import { button, escapeHtml, heading, label, link, paragraph, READ, row, shell, SITE, TALL } from "./email-html.ts";
import { CONTACT_EMAIL } from "./email-roles.ts";

export const guideEmail = {
  subject: (first: string) => (first ? `Your name’s on the door, ${first}` : "Your name’s on the door"),
  preheader: "Thank you for signing. Here’s what happens next.",
  body: "Thank you for signing. Somewhere there’s a student who wants to do work like yours and hasn’t seen it up close yet.",
  next: "What happens next",
  steps: [
    ["We read your answers.", "They help us see which student you could open a door for."],
    ["We share the details.", "Program details for our founding guides are coming soon. We’ll email them to you."],
    ["We schedule a conversation.", "It’s your chance to ask questions. Signing is an expression of interest, not a commitment."],
  ],
  reply: "Something to add? Just reply to this email. It comes to us.",
  ask: "Who else belongs on this door?",
  share: "Forward this email to them, or send them the link below.",
  cta: "higherceiling.org",
  name: "Tairrque Baker",
  role: "Founder, Higher Ceiling",
  wrong: `You’re getting this because this address was used to sign the door at higherceiling.org. If that wasn’t you, write ${CONTACT_EMAIL}.`,
} as const;

/** Only the first name is used, so nobody can use the form to send a stranger their own message. */
export function renderGuideEmail(first: string, site: string = SITE): { subject: string; html: string; text: string } {
  const g = guideEmail, subject = g.subject(first), url = `${SITE}/`;
  const step = ([title, body]: readonly [string, string] | readonly string[], i: number) =>
    `<tr><td width="44" valign="top" style="width:44px;padding:0 0 18px;font-family:${TALL};font-size:40px;line-height:.95;color:#ffca75;">${i + 1}</td><td valign="top" style="padding:2px 0 18px;font-family:${READ};font-size:17px;line-height:1.5;color:#ffffff;"><strong>${escapeHtml(title!)}</strong><br><span style="color:#d9d2c9;">${escapeHtml(body!)}</span></td></tr>`;
  const rows =
    `<tr><td style="padding:14px 0 0;"><a href="${url}"><img src="${site}/email/door.jpg" width="600" alt="An open door with light pouring through it." style="display:block;width:100%;height:auto;border:0;color:#d9d2c9;font-family:${READ};font-size:14px;"></a></td></tr>\n` +
    row(heading(`${subject}.`, 54), 14) +
    row(paragraph(g.body, 18), 18) +
    row(label(g.next), 34) +
    row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${g.steps.map(step).join("")}</table>`, 6) +
    row(paragraph(g.reply), 4) +
    row(`<img src="${site}/email/signature.png" width="230" alt="${g.name}" style="display:block;width:230px;height:auto;border:0;color:#ffdc9d;font-family:${READ};font-size:20px;">`, 22) +
    row(paragraph(`${g.name}, ${g.role}`, 15), 0) +
    row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #5a4a35;padding:28px 0 0;">${label(g.ask)}${paragraph(g.share)}<div style="height:18px;font-size:0;">&nbsp;</div>${button(url, g.cta)}</td></tr></table>`, 32);
  const [before, after] = g.wrong.split(CONTACT_EMAIL) as [string, string];
  const footer = `${escapeHtml(before)}${link(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL)}${escapeHtml(after)}`;
  const text = [`${subject}.`, "", g.body, "", `${g.next}:`, ...g.steps.map(([a, b], i) => `${i + 1}. ${a} ${b}`), "", g.reply, "", g.name, g.role, "", `${g.ask} ${g.share}`, url, "", g.wrong].join("\n").replace(/\u2019/g, "'");
  return { subject, html: shell({ title: subject, preheader: g.preheader, rows, footer, site }), text };
}
