import { useEffect, useRef, useState, type FormEvent } from "react";
import { captureProductEvent, conversionEventForInvolvement } from "@/analytics/posthog";
import { ROLE_COPY } from "@/interest/email-roles";
import { buildPayload, emptyDetails, submitJoin, validateDetails, type Details, type JoinStatus } from "@/join/submit";
import { EMAIL, launch, type LaunchRole } from "./content";

type Key = "first" | "last" | "email" | "field";
type Errors = Partial<Record<Key | "role", string>>;
const { sign, done } = launch;

/** The visitor's own mark. It only ever appears on their screen. */
function Frame({ name, role, marked }: { name: string; role: string; marked: boolean }) {
  const [date, setDate] = useState("");
  useEffect(() => { if (marked) setDate(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })); }, [marked]);
  const size = Math.min(104, 640 / Math.max(5, name.length || 9));
  return (
    <div className="frame" data-marked={marked ? "" : undefined} aria-hidden="true">
      <svg className="pencil" viewBox="0 0 420 230">
        {[-300, -200, -100, 330, 430, 530].map((y) => <path key={y} className="tick" d={`M0 ${y}h36`} />)}
        <text x="34" y="104" fontSize={size} className={name ? "" : "ghost"}>{name || sign.ghost}</text>
        <path className="ink-line my-mark" pathLength="1" d="M8 134q160-9 392 3" />
        <text x="36" y="186" fontSize="42">{[role.toLowerCase(), date].filter(Boolean).join(", ")}</text>
      </svg>
    </div>
  );
}

export function SignUp({ role, setRole }: { role: LaunchRole | null; setRole: (role: LaunchRole) => void }) {
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [errors, setErrors] = useState<Errors>({});
  const [failed, setFailed] = useState("");
  const [status, setStatus] = useState<JoinStatus>("idle");
  const [emailed, setEmailed] = useState<boolean>();
  const [company, setCompany] = useState("");
  const [copied, setCopied] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const success = status === "success";
  useEffect(() => { if (!success) return; document.getElementById("sign-up")?.scrollIntoView(); thanks.current?.focus({ preventScroll: true }); }, [success]);

  const set = (key: Key, value: string) => {
    setDetails((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const show = (next: Errors) => {
    setErrors(next);
    const first = (["role", "first", "last", "email", "field"] as const).find((key) => next[key]);
    if (first) form.current?.querySelector<HTMLElement>(first === "role" ? "[name=role]" : `[name=${first}]`)?.focus();
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    setFailed("");
    const found: Errors = validateDetails(details);
    if (!details.email.trim()) found.email = "Enter your email address.";
    if (!role) found.role = sign.roleError;
    if (!role || Object.values(found).some(Boolean)) return show(found);
    setErrors({});
    const result = await submitJoin({ ...buildPayload(role, [], details), company }, fetch, setStatus);
    if (result.kind === "error") {
      const { first, last, email, field, involvement } = result.fieldErrors;
      show({ first, last, email, field, role: involvement });
      setFailed(result.message);
      return;
    }
    setEmailed(result.emailed);
    captureProductEvent(conversionEventForInvolvement(role), { involvement: role });
  }

  async function share() {
    const url = "https://higherceiling.org/";
    try {
      if (navigator.share) await navigator.share({ title: "Higher Ceiling", text: done.shareText, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); }
    } catch { /* closed the share sheet */ }
  }

  const input = (key: Key, label: string, type: string, autoComplete: string, max: number, optional = false) => (
    <div className={`field field-${key}`}>
      <label htmlFor={`su-${key}`}>{label}{optional && <span> ({sign.optional})</span>}</label>
      <input id={`su-${key}`} name={key} type={type} autoComplete={autoComplete} maxLength={max} value={details[key]} onChange={(e) => set(key, e.target.value)} aria-required={!optional} aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `su-${key}-error` : undefined} />
      {errors[key] && <p className="error" id={`su-${key}-error`}>{errors[key]}</p>}
    </div>
  );

  return (
    <section id="sign-up" className="sign" aria-labelledby="sign-title">
      <div className="sign-main">
        {success && role ? (
          <div className="thanks">
            <h2 id="sign-title" tabIndex={-1} ref={thanks}>{done.title}, {details.first.trim()}.</h2>
            <h3>{done.next}</h3>
            <p>{ROLE_COPY[role].next_step}</p>
            {emailed === true && <p>A confirmation email is on its way to {details.email.trim()}.</p>}
            {emailed === false && <p>Your details are saved, but the confirmation email didn’t send. You don’t need to sign up again.</p>}
            <h3>{done.share}</h3>
            <button type="button" className="btn btn-ink" onClick={share}>{copied ? done.copied : done.shareAction}</button>
            <p className="sr" role="status">{copied ? done.copied : ""}</p>
          </div>
        ) : (
          <>
            <h2 id="sign-title">{sign.title}</h2>
            <p className="lead">{sign.lead}</p>
            <form ref={form} onSubmit={submit} noValidate>
              <fieldset aria-describedby={errors.role ? "su-role-error" : undefined}>
                <legend>{sign.roleLabel}</legend>
                <div className="picks">
                  {sign.roles.map((item) => (
                    <label key={item.id} className="pick">
                      <input type="radio" name="role" value={item.id} checked={role === item.id} onChange={() => { setRole(item.id); setErrors((e) => ({ ...e, role: undefined })); }} />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
                {errors.role && <p className="error" id="su-role-error">{errors.role}</p>}
                {role === "family" && <p className="hint">{sign.familyNote}</p>}
              </fieldset>
              {input("first", sign.first, "text", "given-name", 80)}
              {input("last", sign.last, "text", "family-name", 80)}
              {input("email", sign.email, "email", "email", 120)}
              {role !== "family" && input("field", sign.field, "text", "off", 120, true)}
              <div className="trap" aria-hidden="true"><label>Company<input tabIndex={-1} autoComplete="off" name="company" value={company} onChange={(e) => setCompany(e.target.value)} /></label></div>
              <div className="send">
                <button className="btn btn-ink" type="submit" aria-disabled={status === "sending"}>{status === "sending" ? sign.sending : sign.submit}</button>
                <p>{sign.privacy} <a href="/privacy">Privacy</a></p>
              </div>
              <p className="error" role="alert">{failed && <>{failed.replace(`, or write ${EMAIL}.`, "")}{failed.includes(EMAIL) && <>, or write <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</>}</>}</p>
            </form>
          </>
        )}
      </div>
      <Frame name={details.first.trim().slice(0, 24)} role={sign.roles.find((r) => r.id === role)?.label ?? ""} marked={success} />
    </section>
  );
}
