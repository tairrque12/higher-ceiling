export const INVOLVEMENT = [
  { id: "student", label: "Student", group: "family" },
  { id: "family", label: "Family", group: "family" },
  { id: "mentor", label: "Mentor", group: "support" },
  { id: "guide", label: "Guide", group: "support" },
  { id: "host", label: "Host", group: "support" },
  { id: "school", label: "School", group: "support" },
  { id: "supporter", label: "Supporter", group: "support" },
] as const;

export const INTERESTS = [
  { id: "college", label: "College" },
  { id: "trades", label: "Trades" },
  { id: "military", label: "Military service" },
  { id: "work-build", label: "Working or building something" },
  { id: "figuring", label: "I'm still figuring it out" },
] as const;

export type InvolvementId = (typeof INVOLVEMENT)[number]["id"];
export type InterestId = (typeof INTERESTS)[number]["id"];
export type InvolvementGroup = (typeof INVOLVEMENT)[number]["group"];

/** Older clients sent a combined role. Map them onto the brief's roles. */
const LEGACY_ROLE: Record<string, InvolvementId> = {
  "student-or-parent": "student",
  "mentor-or-host": "mentor",
  "school-or-partner": "supporter",
  student: "student",
  family: "family",
  mentor: "mentor",
  guide: "guide",
  host: "host",
  school: "school",
  supporter: "supporter",
};

export type Interest = {
  involvement: InvolvementId;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organization: string;
  graduationYear: string;
  field: string;
  website: string;
  /** Student application answers. Empty for every other role. */
  grade: string;
  school: string;
  guardianName: string;
  guardianContact: string;
  curious: string;
  referredBy: string;
  /** Optional answers from a guide after signing. */
  location?: string;
  offer?: string;
  /** Labels the person chose on the form. Role-specific, so they are length-limited rather than enumerated. */
  interests: string[];
};

export type Field =
  | "involvement"
  | "interests"
  | "firstName"
  | "lastName"
  | "email"
  | "phone"
  | "organization"
  | "graduationYear"
  | "field"
  | "website"
  | "grade"
  | "school"
  | "guardianName"
  | "guardianContact"
  | "curious"
  | "referredBy"
  | "location"
  | "offer"
  | "form";
export type InterestErrors = Partial<Record<Field, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS = /^[+\d\s().-]+$/;
const EMAIL_MAX = 120;
const NAME_MAX = 80;
const ORGANIZATION_MAX = 120;
const FIELD_MAX = 120;
const YEAR_MAX = 10;
const WEBSITE_MAX = 200;
const PHONE_MAX = 30;
const INTEREST_MAX = 80;
const INTERESTS_MAX = 12;
const CURIOUS_MAX = 600;
const TOO_LONG = "That is too long.";
const INVOLVEMENT_IDS = new Set<string>(INVOLVEMENT.map((item) => item.id));

const FAMILY =
  "We have your details. We'll contact you about our first cohort and what comes next. If you need us sooner, write info@higherceiling.org.";
const SUPPORT =
  "We have your details. We'll contact you about how you can help launch our first cohort. If you need us sooner, write info@higherceiling.org.";

export function involvementGroup(id: InvolvementId): InvolvementGroup {
  return INVOLVEMENT.find((item) => item.id === id)?.group ?? "support";
}

export function showsInterests(id: InvolvementId | ""): boolean {
  return id === "student" || id === "family";
}

export function nextStep(involvement: InvolvementId): string {
  return involvementGroup(involvement) === "family" ? FAMILY : SUPPORT;
}

/** Collapse whitespace and trim. Non-strings become empty. */
function plain(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

function legacyInvolvement(key: string): InvolvementId | "" {
  if (!Object.hasOwn(LEGACY_ROLE, key)) return "";
  const mapped = LEGACY_ROLE[key];
  return typeof mapped === "string" && INVOLVEMENT_IDS.has(mapped) ? mapped : "";
}

function readInvolvement(body: Record<string, unknown>): InvolvementId | "" {
  const direct = typeof body.involvement === "string" ? body.involvement : "";
  if (INVOLVEMENT_IDS.has(direct)) return direct as InvolvementId;
  const fromDirect = direct ? legacyInvolvement(direct) : "";
  if (fromDirect) return fromDirect;
  return typeof body.role === "string" ? legacyInvolvement(body.role) : "";
}

function readInterests(value: unknown): { list: string[]; error?: string } {
  if (value == null || value === "") return { list: [] };
  const raw = Array.isArray(value) ? value : [value];
  if (raw.length > INTERESTS_MAX) return { list: [], error: "Choose fewer interests." };
  const list: string[] = [];
  for (const item of raw) {
    const label = plain(item);
    if (!label || label.length > INTEREST_MAX) return { list: [], error: "Choose an interest from the list." };
    if (!list.includes(label)) list.push(label);
  }
  return { list };
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export type InterestResult =
  | { ok: true; spam: true }
  | { ok: true; spam: false; value: Interest }
  | { ok: false; errors: InterestErrors };

export function validateInterest(input: unknown): InterestResult {
  const body = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  if (typeof body.company === "string" && body.company.trim() !== "") return { ok: true, spam: true };

  const errors: InterestErrors = {};
  const involvement = readInvolvement(body);
  const firstName = plain(body.firstName);
  const lastName = plain(body.lastName);
  const email = plain(body.email);
  const phone = plain(body.phone);
  const organization = plain(body.organization);
  const graduationYear = plain(body.graduationYear);
  const field = plain(body.field);
  const website = plain(body.website);
  // Only an application carries details about a minor, so other roles never store these.
  const applying = involvement === "student";
  const answer = (key: string) => (applying ? plain(body[key]) : "");
  const grade = answer("grade");
  const school = answer("school");
  const guardianName = answer("guardianName");
  const guardianContact = answer("guardianContact");
  const curious = answer("curious");
  const referredBy = answer("referredBy");
  const location = involvement === "guide" ? plain(body.location) : "";
  const offer = involvement === "guide" ? plain(body.offer) : "";
  const parsed = readInterests(body.interests);

  if (!involvement) errors.involvement = "Choose how you want to be involved.";
  if (!firstName) errors.firstName = "Enter your first name.";
  else if (firstName.length > NAME_MAX) errors.firstName = TOO_LONG;
  if (!lastName) errors.lastName = "Enter your last name.";
  else if (lastName.length > NAME_MAX) errors.lastName = TOO_LONG;
  if (email.length > EMAIL_MAX) errors.email = "That email address is too long.";
  else if (!email && !phone) errors.email = "Enter an email address or phone number.";
  else if (email && !EMAIL.test(email)) errors.email = "Enter a valid email address.";
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (phone.length > PHONE_MAX || !PHONE_CHARS.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = "Enter a valid phone number.";
    }
  }
  if (organization.length > ORGANIZATION_MAX) errors.organization = TOO_LONG;
  if (field.length > FIELD_MAX) errors.field = TOO_LONG;
  if (graduationYear.length > YEAR_MAX) errors.graduationYear = TOO_LONG;
  if (website) {
    if (website.length > WEBSITE_MAX) errors.website = TOO_LONG;
    else if (!isHttpUrl(website)) errors.website = "Enter a valid website URL beginning with https://.";
  }
  if (grade.length > YEAR_MAX) errors.grade = TOO_LONG;
  if (school.length > ORGANIZATION_MAX) errors.school = TOO_LONG;
  if (guardianName.length > ORGANIZATION_MAX) errors.guardianName = TOO_LONG;
  if (guardianContact.length > EMAIL_MAX) errors.guardianContact = TOO_LONG;
  if (curious.length > CURIOUS_MAX) errors.curious = TOO_LONG;
  if (referredBy.length > ORGANIZATION_MAX) errors.referredBy = TOO_LONG;
  if (location.length > ORGANIZATION_MAX) errors.location = TOO_LONG;
  if (offer.length > CURIOUS_MAX) errors.offer = TOO_LONG;
  if (parsed.error) errors.interests = parsed.error;

  if (Object.keys(errors).length > 0 || !involvement) return { ok: false, errors };
  return {
    ok: true,
    spam: false,
    value: { involvement, firstName, lastName, email, phone, organization, graduationYear, field, website, grade, school, guardianName, guardianContact, curious, referredBy, interests: parsed.list, ...(location && { location }), ...(offer && { offer }) },
  };
}
