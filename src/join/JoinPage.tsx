import { useEffect, useRef, useState, type FormEvent, type HTMLInputTypeAttribute } from "react";
import { captureProductEvent, conversionEventForInvolvement } from "@/analytics/posthog";
import { SiteFooter, SiteHeader } from "@/site/Chrome";
import { Mentor, Student } from "@/site/Figures";
import { Confirmation, ContactLink } from "./Confirmation";
import { COPY, emailNotice, type EmailNotice } from "./roleCopy";
import { interestHelp, isRole, roles, type Role } from "./roles";
import { buildPayload, emptyDetails, submitButton, submitJoin, validateDetails, type Details, type JoinStatus } from "./submit";
import "./join.css";

const GRADES = ["10th", "11th", "12th"];
const ROLE_ERROR = "Choose how you would like to be involved.";

type InputOptions = { type?: HTMLInputTypeAttribute; autoComplete?: string; inputMode?: "tel"; max?: number; hint?: string };

export function JoinPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [errors, setErrors] = useState<Partial<Record<keyof Details | "role", string>>>({});
  const [status, setStatus] = useState<JoinStatus>("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [company, setCompany] = useState("");
  const [notice, setNotice] = useState<EmailNotice>("none");
  const [moved, setMoved] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const complete = status === "success";

  // A link that already names the role skips the first question.
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("role");
    if (isRole(value)) { setRole(value); setStep(1); }
  }, []);
  useEffect(() => { if (moved && !complete) title.current?.focus(); }, [step, complete, moved]);

  function go(next: number) {
    setMoved(true); setErrors({}); setSaveFailed(false); setStep(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function changeRole(value: Role) {
    if (role !== value) {
      setInterests([]);
      setDetails((d) => ({ ...emptyDetails, first: d.first, last: d.last, email: d.email, phone: d.phone }));
    }
    setRole(value); setErrors({});
  }
  const focusError = () => requestAnimationFrame(() => document.querySelector<HTMLElement>(".join-error")?.focus());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    if (!role) { setErrors({ role: ROLE_ERROR }); return; }
    if (step < 2) { go(step + 1); return; }
    const found = validateDetails(details, role);
    setErrors(found);
    setSaveFailed(false);
    if (Object.keys(found).length) { focusError(); return; }
    const result = await submitJoin({ ...buildPayload(role, interests, details), company }, (...args) => fetch(...args), setStatus);
    if (result.kind === "success") {
      // Zero-PII conversion only: involvement id is a role enum, never names/emails/form text.
      captureProductEvent(conversionEventForInvolvement(role), { involvement: role });
      setMoved(true);
      setNotice(details.email.trim() ? emailNotice(result) : "none");
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    // Keep everything the person typed. Show what went wrong and let them retry.
    const fields: Partial<Record<keyof Details, string>> = {};
    for (const [key, value] of Object.entries(result.fieldErrors)) if (key !== "form") fields[key as keyof Details] = value;
    setErrors(fields);
    setSaveFailed(Object.keys(fields).length === 0);
    if (fields.curious) setStep(1);
    focusError();
  }

  const data = role ? roles[role] : null;
  const student = role === "student";
  const field = (key: keyof Details, text: string, { type = "text", autoComplete, inputMode, max = 120, hint }: InputOptions = {}) => (
    <div className="join-input" key={key}>
      <label htmlFor={`join-${key}`}>{text}</label>
      {hint && <small id={`hint-${key}`}>{hint}</small>}
      <input id={`join-${key}`} type={type} maxLength={max} autoComplete={autoComplete} inputMode={inputMode} value={details[key]} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : hint ? `hint-${key}` : undefined} onChange={(e) => setDetails({ ...details, [key]: e.target.value })} />
      {errors[key] && <span className="join-field-error" id={`error-${key}`}>{errors[key]}</span>}
    </div>
  );
  const button = submitButton(status, role ?? undefined);

  return (
    <div className="join">
      <SiteHeader />
      <main className="join-main">
        <aside className={`join-room open-${complete ? 3 : step}`} aria-hidden="true">
          <div className="join-sky" />
          <div className="join-light" />
          <div className="join-people">{complete && <Mentor />}<Student /></div>
        </aside>
        <div className="join-side">
          {complete && role ? <Confirmation email={details.email.trim()} involvement={role} notice={notice} /> : (
            <form className="ph-no-capture" noValidate onSubmit={submit}>
              <p className="join-step">Step {step + 1} of 3: {COPY.rail[step]}</p>

              {step === 0 && <>
                <h1 ref={title} tabIndex={-1}>Your next step starts here.</h1>
                <p className="join-lede">We’re building our first cohort in Chambers County, Alabama. The program is for students in grades 10–12, and it’s free. Dates and spots are still being set.</p>
                <fieldset className="join-options">
                  <legend>How would you like to be involved?</legend>
                  {(Object.keys(roles) as Role[]).map((key) => (
                    <label className="join-choice" key={key}>
                      <input type="radio" name="role" value={key} checked={role === key} onChange={() => changeRole(key)} />
                      <span><strong>{roles[key].title}</strong><small>{roles[key].description}</small></span>
                    </label>
                  ))}
                </fieldset>
                {errors.role && <p role="alert" className="join-field-error">{errors.role}</p>}
              </>}

              {step === 1 && data && <>
                <h1 ref={title} tabIndex={-1}>{data.question}</h1>
                {data.hint && <p className="join-lede" id="step-hint">{data.hint}</p>}
                {student ? (
                  <label className="join-input">
                    <span className="sr">Your answer</span>
                    <textarea rows={5} maxLength={600} value={details.curious} aria-describedby="step-hint" onChange={(e) => setDetails({ ...details, curious: e.target.value })} />
                  </label>
                ) : (
                  <fieldset className="join-options">
                    <legend>Choose any that apply, or skip this step.</legend>
                    {data.interests.map((item: string) => (
                      <label className="join-choice" key={item}>
                        <input type="checkbox" checked={interests.includes(item)} onChange={(e) => setInterests(e.target.checked ? [...interests, item] : interests.filter((x) => x !== item))} />
                        <span><strong>{item}</strong>{interestHelp[item] && <small>{interestHelp[item]}</small>}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
              </>}

              {step === 2 && data && <>
                <h1 ref={title} tabIndex={-1}>{student ? "Tell us how to reach you." : "How can we reach you?"}</h1>
                <p className="join-lede">{data.next}</p>
                {(saveFailed || Object.keys(errors).length > 0) && <p className="join-error" role="alert" tabIndex={-1}>{saveFailed ? <>{COPY.saveError} <ContactLink />.</> : "Please check the fields below."}</p>}
                <div className="join-hp" aria-hidden="true"><label>Leave this field empty<input type="text" name="hp-leave-empty" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label></div>
                <div className="join-fields">
                  {field("first", "First name", { autoComplete: "given-name", max: 80 })}
                  {field("last", "Last name", { autoComplete: "family-name", max: 80 })}
                  {student && <>
                    <div className="join-input">
                      <label htmlFor="join-grade">Grade</label>
                      <select id="join-grade" value={details.grade} aria-invalid={Boolean(errors.grade)} aria-describedby={errors.grade ? "error-grade" : undefined} onChange={(e) => setDetails({ ...details, grade: e.target.value })}>
                        <option value="">Choose one</option>
                        {GRADES.map((grade) => <option key={grade}>{grade}</option>)}
                      </select>
                      {errors.grade && <span className="join-field-error" id="error-grade">{errors.grade}</span>}
                    </div>
                    {field("school", "School")}
                  </>}
                  {field("email", "Email address", { type: "email", autoComplete: "email" })}
                  {field("phone", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel", max: 30 })}
                  {student && <>
                    {field("guardianName", "Parent or guardian’s name")}
                    {field("guardianContact", "Their phone number or email")}
                    {field("referredBy", "Who told you about us? (optional)")}
                  </>}
                  {(role === "mentor" || role === "host") && field("field", "Field or industry (optional)")}
                  {(role === "mentor" || role === "host" || role === "school") && field("organization", role === "school" ? "School or team (optional)" : "Organization (optional)", { autoComplete: "organization" })}
                </div>
                <p className="join-small">An email address or a phone number is enough. We only need one. <a href="/privacy">How we handle your details</a></p>
              </>}

              <div className="join-actions">
                {step < 2 ? <button type="submit" className="btn btn-ink">Continue</button> : <button type="submit" className="btn btn-ink" disabled={button.disabled} aria-busy={status === "sending"}>{button.label}</button>}
                {step > 0 && <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>Back</button>}
              </div>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
