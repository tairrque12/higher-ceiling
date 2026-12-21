import { useEffect, useRef, useState, type FormEvent } from "react";
import { captureProductEvent, conversionEventForInvolvement } from "@/analytics/posthog";
import { Confirmation, ContactLink } from "./Confirmation";
import { ParticleField } from "./ParticleField";
import { COPY, emailNotice, type EmailNotice } from "./roleCopy";
import { interestHelp, isRole, roles, type Role } from "./roles";
import { buildPayload, emptyDetails, submitButton, submitJoin, validateDetails, type Details, type JoinStatus } from "./submit";
import "./join.css";

const MAX_LENGTH: Partial<Record<keyof Details, number>> = { first: 80, last: 80, email: 120, phone: 30, year: 10, field: 120, organization: 120, website: 200 };

export function JoinPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [chapter, setChapter] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [errors, setErrors] = useState<Partial<Record<keyof Details | "role", string>>>({});
  const [status, setStatus] = useState<JoinStatus>("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [company, setCompany] = useState("");
  const [notice, setNotice] = useState<EmailNotice>("none");
  const complete = status === "success";
  const title = useRef<HTMLHeadingElement>(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("role");
    if (isRole(value)) setRole(value);
  }, []);
  useEffect(() => { if (moved && !complete) title.current?.focus(); }, [chapter, complete, moved]);
  function changeRole(value: Role) {
    if (role !== value) {
      const available: readonly string[] = roles[value].interests;
      setInterests(previous => previous.filter(interest => available.includes(interest)));
      setDetails(d => ({ ...d, year: "", field: "", organization: "", website: "" }));
    }
    setRole(value); setErrors({});
  }
  function advance() {
    if (!role) { setErrors({ role: "Choose how you would like to be involved." }); return; }
    setMoved(true); setErrors({}); setChapter(c => Math.min(2, c + 1));
  }
  function back() { setMoved(true); setErrors({}); setSaveFailed(false); setChapter(c => Math.max(0, c - 1)); }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending" || !role) return;
    const found = validateDetails(details);
    setErrors(found);
    setSaveFailed(false);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".join-error")?.focus());
      return;
    }
    const result = await submitJoin({ ...buildPayload(role, interests, details), company }, (...args) => fetch(...args), setStatus);
    if (result.kind === "success") {
      // Zero-PII conversion only: involvement id is a role enum, never names/emails/form text.
      captureProductEvent(conversionEventForInvolvement(role), { involvement: role });
      setMoved(true);
      setNotice(details.email.trim() ? emailNotice(result) : "none");
      return;
    }
    // Keep everything the person typed. Show what went wrong and let them retry.
    const fields: Partial<Record<keyof Details, string>> = {};
    for (const [key, value] of Object.entries(result.fieldErrors)) {
      if (key !== "form") fields[key as keyof Details] = value;
    }
    setErrors(fields);
    setSaveFailed(Object.keys(fields).length === 0);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".join-error")?.focus());
  }
  const data = role ? roles[role] : null;
  const label = (key: keyof Details, text: string, options: { type?: string; autoComplete?: string; inputMode?: "tel" | "numeric" } = {}) => (
    <label className="join-input" key={key}>
      <span>{text}</span>
      <input type={options.type ?? "text"} maxLength={MAX_LENGTH[key]} autoComplete={options.autoComplete} inputMode={options.inputMode} value={details[key]} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : undefined} onChange={e => setDetails({ ...details, [key]: e.target.value })} />
      {errors[key] && <span className="join-field-error" id={`error-${key}`}>{errors[key]}</span>}
    </label>
  );
  return (
    <div className="join-page">
      <header className="join-header"><a href="/" className="join-wordmark">HIGHER CEILING</a><nav className="join-header-links" aria-label="Page links"><a href="/privacy" className="join-return">Privacy</a><a href="/" className="join-return">Return to the story <span aria-hidden="true">↗</span></a></nav></header>
      <main className="join-main">
        {complete && role ? <Confirmation email={details.email.trim()} involvement={role} notice={notice} /> : <>
        <div className="join-intro"><p className="join-eyebrow">THE FIRST STEP</p><h1>Join The Higher Ceiling Fellowship</h1><p>Tell us how you’d like to take part in the first Higher Ceiling Fellowship. Use this form to register your interest.</p></div>
        <div className="join-layout">
          <section className="join-content" aria-label="Registration">
            <div className="join-progress" aria-label={`Chapter ${chapter + 1} of 3: ${["Your role", "Your interests", "Contact info"][chapter]}`}>
              {["Your role", "Your interests", "Contact info"].map((name, i) => <span key={name} className={i === chapter ? "current" : i < chapter ? "done" : ""}><i aria-hidden="true" />{name}</span>)}
            </div>
            <form className="ph-no-capture" noValidate onSubmit={submit}>
              {chapter === 0 && <div className="join-chapter" key="role"><h2 ref={title} tabIndex={-1}>How would you like to be involved?</h2><p className="join-lede">Choose the option that best describes you.</p><fieldset className="join-options"><legend className="sr">Your role</legend>{(Object.keys(roles) as Role[]).map(key => <label className="join-choice" key={key}><input type="radio" name="role" value={key} checked={role === key} onChange={() => changeRole(key)} /><span className="join-indicator" aria-hidden="true" /><span><strong>{roles[key].title}</strong><small>{roles[key].description}</small></span></label>)}</fieldset>{errors.role && <p role="alert" className="join-field-error">{errors.role}</p>}</div>}
              {chapter === 1 && data && <div className="join-chapter" key="interests"><p className="join-eyebrow">{data.title} · YOUR INTERESTS</p><h2 ref={title} tabIndex={-1}>{data.question}</h2>{data.hint && <p className="join-lede">{data.hint}</p>}<fieldset className="join-options join-interests"><legend className="sr">Select any interests, or continue without selecting</legend>{data.interests.map(item => <label className="join-choice" key={item}><input type="checkbox" checked={interests.includes(item)} onChange={e => setInterests(e.target.checked ? [...interests, item] : interests.filter(x => x !== item))} /><span className="join-indicator" aria-hidden="true" /><span><strong>{item}</strong>{interestHelp[item] && <small>{interestHelp[item]}</small>}</span></label>)}</fieldset><p className="join-optional">Choose any that apply, or skip this step.</p></div>}
              {chapter === 2 && data && <div className="join-chapter" key="details"><p className="join-eyebrow">{data.title} · CONTACT INFO</p><h2 ref={title} tabIndex={-1}>How can we reach you?</h2><p className="join-lede">Share an email address or phone number so we can follow up.</p>{(saveFailed || Object.keys(errors).length > 0) && <p className="join-error" role="alert" tabIndex={-1}>{saveFailed ? <>{COPY.saveError} <ContactLink />.</> : "Please check the fields below."}</p>}<div className="join-hp" aria-hidden="true"><label>Leave this field empty<input type="text" name="hp-leave-empty" tabIndex={-1} autoComplete="off" value={company} onChange={e => setCompany(e.target.value)} /></label></div><div className="join-fields">{label("first", "First name", { autoComplete: "given-name" })}{label("last", "Last name", { autoComplete: "family-name" })}{label("email", "Email address", { type: "email", autoComplete: "email" })}{label("phone", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel" })}</div>{role && ["student", "mentor", "host"].includes(role) && <div className="join-extra"><div className="join-fields">{role === "student" && label("year", "Expected graduation year (optional)", { inputMode: "numeric" })}{(role === "mentor" || role === "host") && label("field", "Field or industry (optional)")}{(role === "mentor" || role === "host") && label("organization", "Organization name (optional)", { autoComplete: "organization" })}{role === "host" && label("website", "Organization website (optional)", { type: "url", autoComplete: "url" })}</div></div>}<aside className="join-expectation"><p className="join-eyebrow">WHAT HAPPENS NEXT</p><p>{data.next}</p></aside></div>}
              <div className="join-actions">{chapter > 0 && <button type="button" className="join-back" onClick={back}>Back</button>}{chapter < 2 ? <button type="button" className="join-primary" onClick={e => { e.preventDefault(); advance(); }}>Continue</button> : <button type="submit" className="join-primary" disabled={submitButton(status).disabled} aria-busy={status === "sending"}>{submitButton(status).label}</button>}</div>
            </form>
          </section>
          <aside className="join-art" aria-hidden="true"><ParticleField key={`${role}-${chapter}`} role={role} chapter={chapter} complete={false} /><p>{role ? roles[role].title.toUpperCase() : "POSSIBILITY"}</p></aside>
        </div>
        </>}
      </main>
    </div>
  );
}
