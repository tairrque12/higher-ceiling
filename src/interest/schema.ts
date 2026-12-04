export const INVOLVEMENT = [
  { id: "student", label: "Student", group: "family" },
  { id: "family", label: "Family", group: "family" },
  { id: "mentor", label: "Mentor", group: "support" },
  { id: "host", label: "Host", group: "support" },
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
  host: "host",
  supporter: "supporter",
};

export type Interest = {
  involvement: InvolvementId;
  email: string;
  interests: InterestId[];
  name: string;
  place: string;
};

export type Field = "involvement" | "interests" | "email" | "form";
export type InterestErrors = Partial<Record<Field, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 120;
const INVOLVEMENT_IDS = new Set<string>(INVOLVEMENT.map((item) => item.id));
const INTEREST_IDS = new Set<string>(INTERESTS.map((item) => item.id));

const FAMILY =
  "You're on the founding list. You'll hear when fellowship applications open. If you need us sooner, write hello@higherceiling.org.";
const SUPPORT =
  "You're on the founding list. You'll hear how you can help launch the first chapter cohort. If you need us sooner, write hello@higherceiling.org.";

export function involvementGroup(id: InvolvementId): InvolvementGroup {
  return INVOLVEMENT.find((item) => item.id === id)?.group ?? "support";
}

export function showsInterests(id: InvolvementId | ""): boolean {
  return id === "student" || id === "family";
}

export function nextStep(involvement: InvolvementId): string {
  return involvementGroup(involvement) === "family" ? FAMILY : SUPPORT;
}

function text(value: unknown, max: number): string {
  return plain(value).slice(0, max);
}

/** Trim only. Never shorten an email before it is checked. */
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

function readInterests(value: unknown): { ids: InterestId[]; error?: string } {
  if (value == null || value === "") return { ids: [] };
  const list = Array.isArray(value) ? value : [value];
  const ids: InterestId[] = [];
  for (const item of list) {
    if (typeof item !== "string" || !INTEREST_IDS.has(item)) {
      return { ids: [], error: "Choose an interest from the list." };
    }
    const id = item as InterestId;
    if (!ids.includes(id)) ids.push(id);
  }
  return { ids };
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
  const email = plain(body.email);
  const parsed = readInterests(body.interests);
  if (!involvement) errors.involvement = "Choose how you want to be involved.";
  if (email.length > EMAIL_MAX) errors.email = "That email address is too long.";
  else if (!EMAIL.test(email)) errors.email = "Enter a valid email address.";
  if (parsed.error && involvement && showsInterests(involvement)) errors.interests = parsed.error;

  if (Object.keys(errors).length > 0 || !involvement) return { ok: false, errors };
  return {
    ok: true,
    spam: false,
    value: {
      involvement,
      email,
      interests: showsInterests(involvement) ? parsed.ids : [],
      name: text(body.name, 80),
      place: text(body.place, 80),
    },
  };
}
