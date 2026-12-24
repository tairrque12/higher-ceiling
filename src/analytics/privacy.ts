/** Concise privacy disclosure for analytics, heatmaps, and session replay. */
export const privacyCopy = {
  title: "Privacy",
  eyebrow: "How we use analytics",
  form:
    "When you apply or get in touch, we keep what you type in the form so we can contact you and, for students, the parent, guardian, or school contact you name. Please ask a parent or guardian before you apply.",
  summary:
    "Higher Ceiling uses PostHog for product analytics, heatmaps, and session replays so we can understand how the site is used and improve it.",
  masking:
    "Public page text is recorded in session replays. Form inputs, signer details (such as name and email on the thank-you screen), and personal responses stay masked or blocked from recording. Autocapture does not record form field values.",
  sale: "Visitor data is never sold.",
  contact: "Questions about this notice can be sent to info@higherceiling.org.",
  footerLink: "Privacy",
  footerNotice:
    "We use PostHog for analytics, heatmaps, and session replays. Public page text may appear in replays; form inputs and personal details stay masked or blocked. Visitor data is never sold.",
} as const;

export function privacyPageText(): string {
  return [privacyCopy.summary, privacyCopy.masking, privacyCopy.sale, privacyCopy.contact].join(" ");
}
