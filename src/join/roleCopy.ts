/** Display copy for the involvement ids. Stored values stay student, family, mentor, guide, host, school, supporter. */

export const CONTACT_EMAIL = "info@higherceiling.org";

export const ROLE_COPY = {
  student: { label: "Student", roleLine: "You don’t need to have it figured out.", nextStep: "We’ll contact you and your parent or guardian about what comes next." },
  family: { label: "Parent or guardian", roleLine: "Helping a student see what’s possible starts here.", nextStep: "We’ll contact you about the first cohort and how your student can apply." },
  mentor: { label: "Mentor", roleLine: "Your journey could help someone understand their own.", nextStep: "We’ll contact you about mentoring, including the background check and training." },
  guide: { label: "Guide", roleLine: "An afternoon with you could show a student something they’ve never seen.", nextStep: "We’ll contact you about what you’d like to share and when it would fit into our first cohort." },
  host: { label: "Employer", roleLine: "Your workplace could help students understand what real work looks like.", nextStep: "We’ll follow up about what students could do with you, such as a visit, work experience, or an interview." },
  school: { label: "School or coach", roleLine: "You may know a student who hasn’t found a direction yet.", nextStep: "We’ll contact you about how to connect students with our first cohort." },
  supporter: { label: "Donor or supporter", roleLine: "There are many ways to help expand someone’s possibilities.", nextStep: "We’ll follow up with ways to help launch our first cohort." },
} as const;

export type RoleId = keyof typeof ROLE_COPY;

export const COPY = {
  eyebrow: "Thank you",
  founding: "We have your details.",
  emailLabel: "Confirmation email",
  sentBefore: "A confirmation email is on its way to",
  sentAfter: "If it doesn’t arrive, check your spam folder or write",
  failedBefore: "Your details are saved, but we couldn’t send the confirmation email to",
  failedAfter: "You don’t need to submit again. Write",
  failedEnd: "and we’ll follow up.",
  nextTitle: "What happens next",
  sooner: "If you need us sooner, write",
  return: "Back to the site",
  liveSent: "We have your details. A confirmation email is on its way.",
  liveFailed: "We have your details. We couldn’t send the confirmation email.",
  liveQuiet: "We have your details.",
  saveError: "We couldn’t save your details. Please try again, or write",
  rail: ["Who you are", "A little more", "How to reach you"] as const,
  complete: "Complete",
} as const;

export type EmailNotice = "sent" | "failed" | "none";

/**
 * emailed true shows the on-its-way line, false shows the saved note.
 * A missing emailed field shows neither. A stored:false response has no email claim.
 */
export function emailNotice(body: { stored?: boolean; emailed?: unknown }): EmailNotice {
  if (body.stored === false) return "none";
  if (body.emailed === true) return "sent";
  if (body.emailed === false) return "failed";
  return "none";
}

export function confirmationLive(notice: EmailNotice): string {
  if (notice === "sent") return COPY.liveSent;
  if (notice === "failed") return COPY.liveFailed;
  return COPY.liveQuiet;
}

export function foundingLede(role: RoleId): string {
  return `${COPY.founding} ${ROLE_COPY[role].roleLine}`;
}

/** Plain-text email status. Null when the response did not say whether mail went out. */
export function emailPlain(notice: EmailNotice, email: string): string | null {
  if (notice === "sent") {
    return `${COPY.sentBefore} ${email}. ${COPY.sentAfter} ${CONTACT_EMAIL}.`;
  }
  if (notice === "failed") {
    return `${COPY.failedBefore} ${email}. ${COPY.failedAfter} ${CONTACT_EMAIL} ${COPY.failedEnd}`;
  }
  return null;
}

export function roleLabel(id: RoleId): string {
  return ROLE_COPY[id].label;
}
