export const ROLES = [
  { id: "student-or-parent", label: "Student or parent" },
  { id: "mentor-or-host", label: "Mentor or host" },
  { id: "school-or-partner", label: "School or community partner" },
  { id: "supporter", label: "Supporter" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

export type Interest = {
  role: RoleId;
  name: string;
  email: string;
  place: string;
};

export type Field = "role" | "name" | "email" | "place" | "form";
export type InterestErrors = Partial<Record<Field, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 120;
const ROLE_IDS = new Set<string>(ROLES.map((role) => role.id));

const DETAIL: Record<RoleId, string> = {
  "student-or-parent": "what Cohort 1 asks of a student or parent, and how the 10–12 fellows are chosen",
  "mentor-or-host": "what Cohort 1 asks of a mentor or host, including site visits",
  "school-or-partner": "what Cohort 1 asks of a school or community partner",
  supporter: "what support Cohort 1 can use, such as a workplace visit or a ride that gets a student there",
};

export function nextStep(role: RoleId): string {
  return `Count you in. Next is a note from hello@higherceiling.org: ${DETAIL[role]}. We send it when there is something specific to say. The list is free, and it decides nothing for you. If a note does not arrive, write hello@higherceiling.org and mention Cohort 1.`;
}

function text(value: unknown, max: number): string {
  return plain(value).slice(0, max);
}

/** Trim only. Never shorten an email before it is checked. */
function plain(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

export type InterestResult =
  | { ok: true; spam: true }
  | { ok: true; spam: false; value: Interest }
  | { ok: false; errors: InterestErrors };

export function validateInterest(input: unknown): InterestResult {
  const body = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  if (typeof body.company === "string" && body.company.trim() !== "") return { ok: true, spam: true };

  const errors: InterestErrors = {};
  const role = typeof body.role === "string" ? body.role : "";
  const name = text(body.name, 80);
  const email = plain(body.email);
  const place = text(body.place, 80);

  if (!ROLE_IDS.has(role)) errors.role = "Choose how you want to take part.";
  if (name.length < 2) errors.name = "Enter your full name.";
  if (email.length > EMAIL_MAX) errors.email = "That email address is too long.";
  else if (!EMAIL.test(email)) errors.email = "Enter a valid email address.";
  if (place.length < 2) errors.place = "Enter your city and state.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, spam: false, value: { role: role as RoleId, name, email, place } };
}
