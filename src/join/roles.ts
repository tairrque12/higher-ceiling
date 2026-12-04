import { ROLE_COPY } from "./roleCopy.ts";

export const roles = {
  student: { title: ROLE_COPY.student.label, description: "Explore what comes after high school.", question: "What are you curious about?", hint: "You don't need to have it figured out.", interests: ["College", "Skilled trades", "Military service", "Employment", "Entrepreneurship", "Still exploring"], next: "We'll keep you informed about fellowship opportunities." },
  family: { title: ROLE_COPY.family.label, description: "Help a student discover their possibilities.", question: "How can we help your student?", hint: "Tell us what you're hoping they'll discover.", interests: ["Exploring career paths", "Understanding education options", "Finding mentorship", "Gaining firsthand experience", "Learning more about the fellowship"], next: "We'll share information about fellowship opportunities and how families can get involved." },
  mentor: { title: ROLE_COPY.mentor.label, description: "Share your experience with someone starting out.", question: "What experience could you share?", hint: "Your journey could help someone understand their own.", interests: ["College and higher education", "Skilled trades", "Military service", "Professional careers", "Entrepreneurship", "Personal and professional development"], next: "We'll share future opportunities to mentor students." },
  host: { title: ROLE_COPY.host.label, description: "Open your workplace to the next generation.", question: "What could students experience with you?", hint: "Help students understand what real work looks like.", interests: ["Workplace visits", "Job shadowing", "Hands-on workshops", "Career conversations", "Industry demonstrations"], next: "We'll be in touch about potential firsthand exposure opportunities." },
  supporter: { title: ROLE_COPY.supporter.label, description: "Help make these opportunities possible.", question: "How would you like to contribute?", hint: "There are many ways to help expand someone's possibilities.", interests: ["Financial support", "Equipment and materials", "Transportation", "Community connections", "Volunteering", "Learning more"], next: "We'll share ways to support Higher Ceiling as it develops." },
} as const;
export type Role = keyof typeof roles;
export function isRole(value: string | null): value is Role {
  return value !== null && Object.hasOwn(roles, value);
}
