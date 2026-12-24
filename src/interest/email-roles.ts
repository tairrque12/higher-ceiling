/**
 * Per-role email copy. Next steps updated 24 Dec 2026 to match the site, where
 * students now apply instead of waiting for applications to open. Keys are the stored
 * involvement ids, so the screen and the email share one source and cannot
 * drift. The stored value for partners stays "host"; only the label is Partner.
 */
import type { InvolvementId } from "./schema.ts";

export type RoleCopy = { role_label: string; role_line: string; next_step: string };

export const CONTACT_EMAIL = "info@higherceiling.org";
export const STORY_URL = "https://higherceiling.org/";
/** `{{first_name}}` is filled per recipient. */
export const SUBJECT_TEMPLATE = "We have your details, {{first_name}}";

export const ROLE_COPY: Record<InvolvementId, RoleCopy> = {
  student: {
    role_label: "Student",
    role_line: "You don’t need to have it figured out.",
    next_step: "We’ll contact you and your parent or guardian about what comes next.",
  },
  family: {
    role_label: "Family",
    role_line: "Helping a student see what’s possible starts here.",
    next_step: "We’ll contact you about the first cohort and how your student can apply.",
  },
  mentor: {
    role_label: "Mentor",
    role_line: "Your journey could help someone understand their own.",
    next_step: "We’ll contact you about mentoring in our first cohort, including the background check and training.",
  },
  guide: {
    role_label: "Guide",
    role_line: "An afternoon with you could show a student something they’ve never seen.",
    next_step: "We’ll contact you about what you’d like to share and when it would fit into our first cohort.",
  },
  host: {
    role_label: "Partner",
    role_line: "Your workplace could help students understand what real work looks like.",
    next_step: "We’ll contact you about visits, work experience, and interviews with students in our first cohort.",
  },
  school: {
    role_label: "School or coach",
    role_line: "You may know a student who hasn’t found a direction yet.",
    next_step: "We’ll contact you about how to connect students with our first cohort.",
  },
  supporter: {
    role_label: "Supporter",
    role_line: "There are many ways to help expand someone’s possibilities.",
    next_step: "We’ll contact you about ways to help launch our first cohort.",
  },
};
