/** Display copy for the five involvement ids. Stored values stay student, family, mentor, host, supporter. */

export const CONTACT_EMAIL = "info@higherceiling.org";

export const ROLE_COPY = {
  student: {
    label: "Student",
    roleLine: "You don’t need to have it figured out.",
    nextStep: "You’ll hear when fellowship applications open.",
  },
  family: {
    label: "Family",
    roleLine: "Helping a student see what’s possible starts here.",
    nextStep: "You’ll hear when fellowship applications open. We’ll share information about how families can get involved.",
  },
  mentor: {
    label: "Mentor",
    roleLine: "Your journey could help someone understand their own.",
    nextStep: "You’ll hear how you can help launch the first chapter cohort. We’ll share future opportunities to mentor students.",
  },
  host: {
    label: "Partner",
    roleLine: "Your workplace could help students understand what real work looks like.",
    nextStep: "You’ll hear how you can help launch the first chapter cohort. We’ll be in touch about potential firsthand exposure opportunities.",
  },
  supporter: {
    label: "Supporter",
    roleLine: "There are many ways to help expand someone’s possibilities.",
    nextStep: "You’ll hear how you can help launch the first chapter cohort. We’ll share ways to support Higher Ceiling as it develops.",
  },
} as const;

export type RoleId = keyof typeof ROLE_COPY;

export const COPY = {
  eyebrow: "You’re in",
  founding: "You’re on the founding list.",
  emailLabel: "Confirmation email",
  sentBefore: "A confirmation email is on its way to",
  sentAfter: "If it doesn’t arrive, check your spam folder or write",
  failedBefore: "Your details are saved, but we couldn’t send the confirmation email to",
  failedAfter: "You don’t need to submit again. Write",
  failedEnd: "and we’ll follow up.",
  nextTitle: "What happens next",
  sooner: "If you need us sooner, write",
  return: "Return to the story",
  liveSent: "You’re on the founding list. A confirmation email is on its way.",
  liveFailed: "You’re on the founding list. We couldn’t send the confirmation email.",
  liveQuiet: "You’re on the founding list.",
  saveError: "We couldn’t save your details. Please try again, or write",
  rail: ["Role", "Interests", "Details"] as const,
  complete: "Complete",
  lockup: ["HIGHER CEILING", "THINK BIGGER.", "DREAM BIGGER."] as const,
} as const;

export type EmailNotice = "sent" | "failed" | "none";

/**
 * emailed true shows the on-its-way line, false shows the saved note.
 * A missing emailed field shows neither. stored false is the honeypot:
 * the confirmation still renders, with no email claim.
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
