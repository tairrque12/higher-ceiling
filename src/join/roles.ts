import { ROLE_COPY } from "./roleCopy.ts";

/** The keys remain the IDs already used by saved submissions and the API. */
export const roles = {
  student: {
    title: ROLE_COPY.student.label,
    description: "I’m in high school and I want to apply.",
    question: "What’s one thing you’re curious about or good at?",
    hint: "“I don’t know yet” is a fine answer.",
    interests: [],
    next: ROLE_COPY.student.nextStep,
  },
  family: {
    title: ROLE_COPY.family.label,
    description: "I’m interested in the program for my student.",
    question: "What would you like your student to get out of the program?",
    hint: "",
    interests: ["Explore career options", "Compare paths after high school", "Visit workplaces and try real tasks", "Get guidance from a mentor", "I’d like to learn more"],
    next: ROLE_COPY.family.nextStep,
  },
  mentor: {
    title: ROLE_COPY.mentor.label,
    description: "I’d like to guide a student through the program and their first year out.",
    question: "What experience could you share?",
    hint: "Tell us which paths you’ve taken and could help a student explore.",
    interests: ["Two-year or four-year college", "Skilled trades", "Military service", "Going straight to work after high school", "Starting a business"],
    next: ROLE_COPY.mentor.nextStep,
  },
  guide: {
    title: ROLE_COPY.guide.label,
    description: "I’d like to share what I know with students, once or now and then.",
    question: "What could you share?",
    hint: "",
    interests: ["Give a talk about my work", "Lead a hands-on afternoon", "Run practice interviews", "I’d like to learn more"],
    next: ROLE_COPY.guide.nextStep,
  },
  host: {
    title: ROLE_COPY.host.label,
    description: "I’d like to host a visit, offer work experience, or interview graduates.",
    question: "How could you help students explore what’s next?",
    hint: "",
    interests: ["Host a workplace visit", "Offer a student work experience", "Interview graduates", "Lead a hands-on workshop", "Speak with students about your work"],
    next: ROLE_COPY.host.nextStep,
  },
  school: {
    title: ROLE_COPY.school.label,
    description: "I know students with potential who haven’t found a direction yet.",
    question: "How would you like to work together?",
    hint: "Please don’t send a student’s personal details here. We’ll set that up with you and their family.",
    interests: ["Refer a student", "Share the program at my school", "Host an information session", "I’d like to learn more"],
    next: ROLE_COPY.school.nextStep,
  },
  supporter: {
    title: ROLE_COPY.supporter.label,
    description: "I’d like to help fund exam fees, laptops, work clothes, or transportation.",
    question: "How would you like to help?",
    hint: "Help students get to a workplace, get the materials they need to try the work, or connect with people who can show them a new path.",
    interests: ["Help fund student grants and scholarships", "Help cover program costs", "Provide equipment or workshop materials", "Help with transportation for visits", "Connect us with a school or community organization", "Volunteer at a visit or workshop", "I’d like to learn more"],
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
  "Help cover program costs": "Help pay for workplace visits, transportation, or materials students use during the program.",
};
