/** Display copy for the five involvement ids. Stored values stay student, family, mentor, host, supporter. */

export const CONTACT_EMAIL = "info@higherceiling.org";

export const ROLE_COPY = {
  student: { label: "Student", roleLine: "You don’t need to have it figured out.", nextStep: "We’ll let you know when applications open for the first Fellowship and how to apply." },
  family: { label: "Parent or guardian", roleLine: "Helping a student see what’s possible starts here.", nextStep: "We’ll share what the first Fellowship involves and how your student can apply." },
  mentor: { label: "Mentor", roleLine: "Your journey could help someone understand their own.", nextStep: "We’ll share what mentoring involves and how to take the next step." },
  host: { label: "Partner", roleLine: "Your workplace could help students understand what real work looks like.", nextStep: "We’ll follow up about what students could do with you, such as a workplace visit, a job shadow, or a hands-on workshop." },
  supporter: { label: "Supporter", roleLine: "There are many ways to help expand someone’s possibilities.", nextStep: "We’ll follow up with ways to help launch the first Fellowship based on what you’re interested in." },
} as const;

export type RoleId = keyof typeof ROLE_COPY;

export const COPY = {
  eyebrow: "Interest registered",
  founding: "Your interest has been registered.",
  emailLabel: "Confirmation email",
  sentBefore: "A confirmation email is on its way to",
  sentAfter: "If it doesn’t arrive, check your spam folder or write",
  failedBefore: "Your details are saved, but we couldn’t send the confirmation email to",
  failedAfter: "You don’t need to submit again. Write",
  failedEnd: "and we’ll follow up.",
  nextTitle: "What happens next",
  sooner: "If you need us sooner, write",
  return: "Return to the story",
  liveSent: "Your interest has been registered. A confirmation email is on its way.",
  liveFailed: "Your interest has been registered. We couldn’t send the confirmation email.",
  liveQuiet: "Your interest has been registered.",
  saveError: "We couldn’t save your details. Please try again, or write",
  rail: ["Your role", "Your interests", "Contact info"] as const,
  complete: "Complete",
  lockup: ["HIGHER CEILING", "THINK BIGGER.", "DREAM BIGGER."] as const,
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
