/**
 * Per-role email copy. Copied verbatim from the approved handoff (roles.json,
 * DESIGN TEAM via Technology Office, Dec 4 2026). Keys are the stored
 * involvement ids, so the screen and the email share one source and cannot
 * drift. The stored value for partners stays "host"; only the label is Partner.
 */
import type { InvolvementId } from "./schema.ts";

export type RoleCopy = { role_label: string; role_line: string; next_step: string };

export const CONTACT_EMAIL = "info@higherceiling.org";
export const STORY_URL = "https://higherceiling.org/";
/** `{{first_name}}` is filled per recipient. */
export const SUBJECT_TEMPLATE = "You’re on the founding list, {{first_name}}";

export const ROLE_COPY: Record<InvolvementId, RoleCopy> = {
  student: {
    role_label: "Student",
    role_line: "You don’t need to have it figured out.",
    next_step: "You’ll hear when fellowship applications open.",
  },
  family: {
    role_label: "Family",
    role_line: "Helping a student see what’s possible starts here.",
    next_step: "You’ll hear when fellowship applications open. We’ll share information about how families can get involved.",
  },
  mentor: {
    role_label: "Mentor",
    role_line: "Your journey could help someone understand their own.",
    next_step: "You’ll hear how you can help launch the first chapter cohort. We’ll share future opportunities to mentor students.",
  },
  host: {
    role_label: "Partner",
    role_line: "Your workplace could help students understand what real work looks like.",
    next_step: "You’ll hear how you can help launch the first chapter cohort. We’ll be in touch about potential firsthand exposure opportunities.",
  },
  supporter: {
    role_label: "Supporter",
    role_line: "There are many ways to help expand someone’s possibilities.",
    next_step: "You’ll hear how you can help launch the first chapter cohort. We’ll share ways to support Higher Ceiling as it develops.",
  },
};
