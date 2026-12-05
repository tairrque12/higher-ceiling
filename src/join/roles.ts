import { ROLE_COPY } from "./roleCopy.ts";

/** The keys remain the IDs already used by saved submissions and the API. */
export const roles = {
  student: {
    title: ROLE_COPY.student.label,
    description: "I want to try real work and explore my options after high school.",
    question: "What are you curious about?",
    hint: "You don’t need to have it figured out.",
    interests: ["Two-year or four-year college", "Skilled trades", "Military service", "Going straight to work", "Starting a business", "I’m still figuring it out"],
    next: ROLE_COPY.student.nextStep,
  },
  family: {
    title: ROLE_COPY.family.label,
    description: "I’m interested in the Fellowship for my student.",
    question: "What would you like your student to get out of the Fellowship?",
    hint: "",
    interests: ["Explore career options", "Compare paths after high school", "Visit workplaces and try real tasks", "Get guidance from a mentor", "I’d like to learn more"],
    next: ROLE_COPY.family.nextStep,
  },
  mentor: {
    title: ROLE_COPY.mentor.label,
    description: "I’d like to guide a student who’s exploring a path I’ve taken.",
    question: "What experience could you share?",
    hint: "Tell us which paths you’ve taken and could help a student explore.",
    interests: ["Two-year or four-year college", "Skilled trades", "Military service", "Going straight to work after high school", "Starting a business"],
    next: ROLE_COPY.mentor.nextStep,
  },
  host: {
    title: ROLE_COPY.host.label,
    description: "I’d like to host students or give them a firsthand look at my work.",
    question: "How could you help students explore what’s next?",
    hint: "",
    interests: ["Host a workplace visit", "Offer a job shadow", "Lead a hands-on workshop", "Speak with students about your work", "Demonstrate a task from your field"],
    next: ROLE_COPY.host.nextStep,
  },
  supporter: {
    title: ROLE_COPY.supporter.label,
    description: "I’d like to help with funding, materials, transportation, volunteering, or introductions.",
    question: "How would you like to help?",
    hint: "Help students get to a workplace, get the materials they need to try the work, or connect with people who can show them a new path.",
    interests: ["Help fund student grants and scholarships", "Help cover Fellowship costs", "Provide equipment or workshop materials", "Help with transportation for visits", "Connect us with a school or community organization", "Volunteer at a visit or workshop", "I’d like to learn more"],
    next: ROLE_COPY.supporter.nextStep,
  },
} as const;
export type Role = keyof typeof roles;
export function isRole(value: string | null): value is Role {
  return value !== null && Object.hasOwn(roles, value);
}

/** Additional context for choices whose funding purpose should be clear. */
export const interestHelp: Readonly<Record<string, string>> = {
  "Help fund student grants and scholarships": "Help a student pay for a specific next step, such as an application, tools, or training.",
  "Help cover Fellowship costs": "Help pay for workplace visits, transportation, or materials students use during the program.",
};
