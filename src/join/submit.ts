/** Form state and the POST to /api/interest, kept free of React so it can be tested. */


export type Details = {
  first: string;
  last: string;
  email: string;
  phone: string;
  year: string;
  field: string;
  organization: string;
  website: string;
  grade: string;
  school: string;
  guardianName: string;
  guardianContact: string;
  curious: string;
  referredBy: string;
};

export const emptyDetails: Details = { first: "", last: "", email: "", phone: "", year: "", field: "", organization: "", website: "", grade: "", school: "", guardianName: "", guardianContact: "", curious: "", referredBy: "" };

export type DetailsErrors = Partial<Record<keyof Details, string>>;

export type JoinStatus = "idle" | "sending" | "success" | "error";

export type JoinPayload = {
  involvement: string;
  interests: string[];
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organization: string;
  graduationYear: string;
  field: string;
  website: string;
  grade: string;
  school: string;
  guardianName: string;
  guardianContact: string;
  curious: string;
  referredBy: string;
  /** Honeypot. Real people never see this field, so it is always empty here. */
  /** Optional answers a guide adds after signing, and the signup they belong to. */
  location?: string;
  offer?: string;
  update?: string;
  company: string;
};

export type SubmitResult =
  | { kind: "success"; id?: string; message: string; stored: boolean | undefined; emailed: boolean | undefined }
  | {
      kind: "error";
      message: string;
      fieldErrors: Record<string, string>;
      /** Distinguishes server rejection from fetch/parse failure; not shown to visitors. */
      errorReason: "server" | "network";
    };

export const GENERIC_ERROR = "We couldn’t save your details. Please try again, or write info@higherceiling.org.";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export function validateDetails(d: Details, role?: string): DetailsErrors {
  const errors: DetailsErrors = {};
  if (role === "student") {
    if (!d.grade) errors.grade = "Choose your grade.";
    if (!d.school.trim()) errors.school = "Enter your school.";
    if (!d.guardianName.trim()) errors.guardianName = "Enter a parent or guardian’s name.";
    if (!d.guardianContact.trim()) errors.guardianContact = "Enter their phone number or email.";
  }
  if (!d.first.trim()) errors.first = "Enter your first name.";
  if (!d.last.trim()) errors.last = "Enter your last name.";
  if (!d.email.trim() && !d.phone.trim()) errors.email = "Enter an email address or phone number.";
  else if (d.email.trim() && !EMAIL.test(d.email.trim())) errors.email = "Enter a valid email address.";
  const digits = d.phone.replace(/\D/g, "");
  if (d.phone.trim() && (!/^[+\d\s().-]+$/u.test(d.phone.trim()) || digits.length < 7 || digits.length > 15)) errors.phone = "Enter a valid phone number.";
  if (d.website.trim()) {
    try {
      const u = new URL(d.website.trim());
      if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) throw new Error();
    } catch {
      errors.website = "Enter a valid website URL beginning with https://.";
    }
  }
  return errors;
}

export function buildPayload(role: string, interests: string[], d: Details): JoinPayload {
  return {
    involvement: role,
    interests,
    firstName: d.first.trim(),
    lastName: d.last.trim(),
    email: d.email.trim(),
    phone: d.phone.trim(),
    organization: d.organization.trim(),
    graduationYear: d.year.trim(),
    field: d.field.trim(),
    website: d.website.trim(),
    grade: d.grade,
    school: d.school.trim(),
    guardianName: d.guardianName.trim(),
    guardianContact: d.guardianContact.trim(),
    curious: d.curious.trim(),
    referredBy: d.referredBy.trim(),
    company: "",
  };
}

export function submitButton(status: JoinStatus, role?: string): { disabled: boolean; label: string } {
  return status === "sending" ? { disabled: true, label: "Sending…" } : { disabled: false, label: role === "student" ? "Send my application" : "Send" };
}

function flag(value: unknown): boolean | undefined {
  if (value === true) return true;
  if (value === false) return false;
  return undefined;
}

/** Map API field names back to the form's field names. */
export const API_TO_FORM: Record<string, keyof Details | "form"> = {
  firstName: "first",
  lastName: "last",
  email: "email",
  phone: "phone",
  organization: "organization",
  graduationYear: "year",
  field: "field",
  website: "website",
  grade: "grade",
  school: "school",
  guardianName: "guardianName",
  guardianContact: "guardianContact",
  curious: "curious",
  referredBy: "referredBy",
  form: "form",
};

/**
 * POST the signup. Success only on a 2xx JSON response with ok:true and stored:true. The server
 * returns 5xx {stored:false} when nothing was saved. Anything else, including a
 * network failure or an HTML fallback page, is an error, so the person is never
 * told they are on the list when they are not.
 */
export async function submitJoin(
  payload: JoinPayload,
  fetchFn: typeof fetch,
  onStatus: (status: JoinStatus) => void,
): Promise<SubmitResult> {
  onStatus("sending");
  try {
    const res = await fetchFn("/api/interest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => null)) as { ok?: boolean; id?: unknown; stored?: unknown; emailed?: unknown; message?: string; errors?: Record<string, string> } | null;
    if (res.ok && body?.ok === true && body.stored === true) {
      onStatus("success");
      return { kind: "success", ...(typeof body.id === "string" && { id: body.id }), message: body.message ?? "", stored: flag(body.stored), emailed: flag(body.emailed) };
    }
    const fieldErrors: Record<string, string> = {};
    for (const [key, value] of Object.entries(body?.errors ?? {})) {
      if (typeof value === "string" && key in API_TO_FORM) fieldErrors[API_TO_FORM[key]!] = value;
    }
    onStatus("error");
    return {
      kind: "error",
      message: fieldErrors.form ?? GENERIC_ERROR,
      fieldErrors,
      errorReason: "server",
    };
  } catch {
    onStatus("error");
    return { kind: "error", message: GENERIC_ERROR, fieldErrors: {}, errorReason: "network" };
  }
}
