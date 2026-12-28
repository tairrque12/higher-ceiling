import { useEffect, useRef, useState, type FormEvent } from "react";
import { captureProductEvent, conversionEventForInvolvement, PROGRAM_CTA_CLICKED } from "@/analytics/posthog";
import { privacyCopy } from "@/analytics/privacy";
import { buildPayload, emptyDetails, submitJoin, validateDetails } from "@/join/submit";
import { EMAIL, others, splitName, working } from "./content";
import { onReturn } from "./keys";

type Role = (typeof others.roles)[number]["id"];
type Key = "name" | "email" | "organization" | "adult" | "contact";
const EMPTY: Record<Key, string> = { name: "", email: "", organization: "", adult: "", contact: "" };
const ORDER: Key[] = ["name", "email", "organization", "adult", "contact"];

/** Everyone who isn't a guide: who they are, their name, and their email. Students also name an adult we can write to. */
export function Others() {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [company, setCompany] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const [sent, setSent] = useState<{ first: string; message: string; email: string; emailed: boolean | undefined }>();
  const picked = others.roles.find((r) => r.id === role);
  const student = role === "student";
  const { first, last } = splitName(values.name);

  useEffect(() => { if (open && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [open]);
  useEffect(() => { if (sent) thanks.current?.focus(); }, [sent]);

  const show = (next: Partial<Record<Key, string>>) => {
    setErrors(next);
    const key = ORDER.find((k) => next[k]);
    if (key) form.current?.querySelector<HTMLElement>(`[name=${key}]`)?.focus();
    return Boolean(key);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || !role) return;
    setFailed("");
    // An adult's details are only sent for a student, even if they were typed before the choice changed.
    const details = { ...emptyDetails, first, last, email: values.email, ...(picked?.organization && { organization: values.organization }), ...(student && { guardianName: values.adult, guardianContact: values.contact }) };
    const found = validateDetails(details);
    if (show({
      name: found.first || found.last ? working.nameError : undefined,
      email: values.email.trim() ? found.email : working.emailError,
      adult: student && !values.adult.trim() ? others.adultError : undefined,
      contact: student && !values.contact.trim() ? others.contactError : undefined,
    })) return;
    setSending(true);
    const result = await submitJoin({ ...buildPayload(role, [], details), company }, fetch, () => {});
    setSending(false);
    if (result.kind === "error") {
      const f = result.fieldErrors;
      setFailed(result.message);
      show({ name: f.first || f.last, email: f.email, organization: f.organization, adult: f.guardianName, contact: f.guardianContact });
      return;
    }
    captureProductEvent(conversionEventForInvolvement(role), { involvement: role });
    setSent({ first, message: result.message, email: values.email.trim(), emailed: result.emailed });
    // Nothing about the last person stays in the form on a shared device.
    setValues(EMPTY); setRole(undefined);
  }

  const input = (key: Key, label: string, autoComplete: string, max: number, required = true) => (
    <div className="field">
      <label htmlFor={`o-${key}`}>{label}</label>
      <input id={`o-${key}`} name={key} type={key === "email" ? "email" : "text"} autoComplete={autoComplete} maxLength={max} value={values[key]} readOnly={sending} aria-required={required} aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `o-${key}-error` : undefined}
        onChange={(e) => { const value = e.target.value; setValues((v) => ({ ...v, [key]: value })); if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined })); }} />
      {errors[key] && <p className="error" id={`o-${key}-error`}>{errors[key]}</p>}
    </div>
  );

  return (
    <>
      <button type="button" className="others-link" onClick={() => { setSent(undefined); setFailed(""); setOpen(true); captureProductEvent(PROGRAM_CTA_CLICKED, { cta: "not_a_guide" }); }}>{`${others.link[0]} `}<span>{others.link[1]}</span></button>
      <dialog ref={dialog} className="others" aria-labelledby="others-title" onClose={() => setOpen(false)}>
        {open && <div className="others-bar"><button type="button" className="shut" onClick={() => dialog.current?.close()}>{others.close}</button></div>}
        {open && <div className="others-in">
          {sent ? (
            <div className="others-done">
              <h2 id="others-title" tabIndex={-1} ref={thanks}>{others.thanks(sent.first)}</h2>
              <p className="large">{sent.message}</p>
              {sent.emailed === true && <p>{working.emailed(sent.email)}</p>}
              {sent.emailed === false && <p>{others.notEmailed}</p>}
            </div>
          ) : (
            <form ref={form} onSubmit={submit} onKeyDown={onReturn} noValidate>
              <fieldset disabled={sending}>
                <legend><h2 id="others-title">{others.title}</h2></legend>
                {others.roles.map((r) => (
                  <label key={r.id}><input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => { setRole(r.id); setErrors({}); setFailed(""); }} /><span>{r.label}</span></label>
                ))}
              </fieldset>
              {role && <div className="others-fields">
                {student && <p>{others.studentNote}</p>}
                {input("name", others.name, "name", 90)}
                {input("email", others.email, "email", 120)}
                {picked?.organization && input("organization", picked.organization, "organization", 120, false)}
                {student && input("adult", others.adult, "off", 120)}
                {student && input("contact", others.contact, "off", 120)}
                <div className="trap" aria-hidden="true"><label>Company<input tabIndex={-1} autoComplete="off" name="company" value={company} onChange={(e) => setCompany(e.target.value)} /></label></div>
                <div className="others-send"><button className="btn" type="submit" aria-disabled={sending}><span className="leaf">{sending ? working.saving : others.send}</span></button><p className="error" role="alert">{failed && <>{failed.replace(`, or write ${EMAIL}.`, "")}{failed.includes(EMAIL) && <>, or write <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</>}</>}</p></div>
                <p className="note"><a href="/privacy/" target="_blank" rel="noopener">{privacyCopy.footerLink}</a></p>
              </div>}
            </form>
          )}
        </div>}
      </dialog>
    </>
  );
}
