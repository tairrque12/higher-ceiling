/**
 * Per-role email copy. Don't promise a background check, training, visits, dates or a
 * cohort here until Tairrque confirms them. Keys are the stored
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
    next_step: "We’ll contact you when program details are ready.",
  },
  mentor: {
    role_label: "Mentor",
    role_line: "What you know could help a student see what’s possible.",
    next_step: "We’ll contact you when program details are ready.",
  },
  guide: {
    role_label: "Guide",
    role_line: "Your name’s on the door.",
    next_step: "Program details for our founding guides are coming soon. We’ll email them to you, then schedule a conversation. Signing isn’t a commitment.",
  },
  host: {
    role_label: "Partner",
    role_line: "Your workplace could help students understand what real work looks like.",
    next_step: "We’ll contact you to talk about how your workplace could help.",
  },
  school: {
    role_label: "School or coach",
    role_line: "You may know a student who hasn’t seen what’s possible yet.",
    next_step: "We’ll contact you about how to connect students with Higher Ceiling.",
  },
  supporter: {
    role_label: "Supporter",
    role_line: "There are many ways to help expand someone’s possibilities.",
    next_step: "We’ll contact you about ways to help.",
  },
};
