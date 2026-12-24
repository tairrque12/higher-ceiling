/** Concise privacy disclosure for analytics, heatmaps, and session replay. */
export const privacyCopy = {
  title: "Privacy",
  eyebrow: "How we use analytics",
  form:
    "When you apply or get in touch, we keep what you type in the form so we can contact you and, for students, the parent, guardian, or school contact you name. Please ask a parent or guardian before you apply.",
  summary:
    "Higher Ceiling uses PostHog for product analytics, heatmaps, and session replays so we can understand how the site is used and improve it.",
  masking:
    "All form inputs and on-page text are masked in session replays. Autocapture does not record form field values.",
  sale: "Visitor data is never sold.",
  contact: "Questions about this notice can be sent to info@higherceiling.org.",
  footerLink: "Privacy",
  footerNotice:
    "We use PostHog for analytics, heatmaps, and session replays. Inputs and text are masked. Visitor data is never sold.",
} as const;

export function privacyPageText(): string {
  return [privacyCopy.summary, privacyCopy.masking, privacyCopy.sale, privacyCopy.contact].join(" ");
}
