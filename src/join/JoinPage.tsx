import { useEffect, useRef, useState, type FormEvent } from "react";
import { isRole, roles, type Role } from "./roles";
import { ParticleField } from "./ParticleField";
import "./join.css";

type Details = { first: string; last: string; email: string; phone: string; year: string; field: string; organization: string; website: string };
const emptyDetails: Details = { first: "", last: "", email: "", phone: "", year: "", field: "", organization: "", website: "" };
type Errors = Partial<Record<keyof Details | "contact" | "role", string>>;

function validate(d: Details): Errors {
  const errors: Errors = {};
  if (!d.first.trim()) errors.first = "Enter your first name.";
  if (!d.last.trim()) errors.last = "Enter your last name.";
  if (!d.email.trim() && !d.phone.trim()) errors.contact = "Provide an email address or phone number.";
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(d.email.trim())) errors.email = "Enter a valid email address.";
  const digits = d.phone.replace(/\D/g, "");
  if (d.phone.trim() && (!/^[+\d\s().-]+$/u.test(d.phone.trim()) || digits.length < 7 || digits.length > 15)) errors.phone = "Enter a valid phone number.";
  if (d.website.trim()) {
    try { const u = new URL(d.website.trim()); if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) throw new Error(); }
    catch { errors.website = "Enter a valid website URL beginning with https://."; }
  }
  return errors;
}

export function JoinPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [chapter, setChapter] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [errors, setErrors] = useState<Errors>({});
  const [complete, setComplete] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("role");
    if (isRole(value)) setRole(value);
  }, []);
  useEffect(() => { if (moved) title.current?.focus(); }, [chapter, complete, moved]);
  function changeRole(value: Role) {
    if (role !== value) {
      setInterests([]);
      setDetails(d => ({ ...d, year: "", field: "", organization: "", website: "" }));
    }
    setRole(value); setErrors({});
  }
  function advance() {
    if (!role) { setErrors({ role: "Choose how you would like to be involved." }); return; }
    setMoved(true); setErrors({}); setChapter(c => Math.min(2, c + 1));
  }
  function back() { setMoved(true); setErrors({}); setChapter(c => Math.max(0, c - 1)); }
  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate(details);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".join-error")?.focus());
      return;
    }
    // This preview deliberately has no network, persistence or production submission.
    setMoved(true); setComplete(true);
  }
  const data = role ? roles[role] : null;
  const label = (key: keyof Details, text: string, options: { type?: string; autoComplete?: string; inputMode?: "tel" | "numeric" } = {}) => (
    <label className="join-input" key={key}>
      <span>{text}</span>
      <input type={options.type ?? "text"} autoComplete={options.autoComplete} inputMode={options.inputMode} value={details[key]} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : undefined} onChange={e => setDetails({ ...details, [key]: e.target.value })} />
      {errors[key] && <span className="join-field-error" id={`error-${key}`}>{errors[key]}</span>}
    </label>
  );
  return (
    <div className="join-page">
      <header className="join-header"><a href="/" className="join-wordmark">HIGHER CEILING</a><a href="/" className="join-return">Return to the story <span aria-hidden="true">↗</span></a></header>
      <main className="join-main">
        <div className="join-intro"><p className="join-eyebrow">THE FIRST STEP</p><h1>Join The Higher Ceiling Fellowship</h1><p>Possibility begins with a first step.</p><p className="join-preview">Development preview · This form simulates registration. Your information will not be sent or saved.</p></div>
        <div className="join-layout">
          <section className="join-content" aria-label="Registration preview">
            <div className="join-progress" aria-label={complete ? "Preview complete" : `Chapter ${chapter + 1} of 3: ${["Your role", "Your interests", "Your details"][chapter]}`}>
              {["Your role", "Your interests", "Your details"].map((name, i) => <span key={name} className={i === chapter && !complete ? "current" : i < chapter ? "done" : ""}><i aria-hidden="true" />{name}</span>)}
            </div>
            {complete ? <div className="join-chapter"><p className="join-eyebrow">SIMULATED CONFIRMATION</p><h2 ref={title} tabIndex={-1}>Your first step.</h2><p className="join-lede">This is a preview. Your interest has not been registered and your information has not been saved.</p><p className="join-closing">Think bigger. Dream bigger.</p><a className="join-back-link" href="/">Return to the story</a></div> :
            <form noValidate onSubmit={submit}>
              {chapter === 0 && <div className="join-chapter" key="role"><h2 ref={title} tabIndex={-1}>How would you like to be involved?</h2><p className="join-lede">Choose the role that feels right for you. This is an interest registration, not a fellowship application.</p><fieldset className="join-options"><legend className="sr">Your role</legend>{(Object.keys(roles) as Role[]).map(key => <label className="join-choice" key={key}><input type="radio" name="role" value={key} checked={role === key} onChange={() => changeRole(key)} /><span className="join-indicator" aria-hidden="true" /><span><strong>{roles[key].title}</strong><small>{roles[key].description}</small></span></label>)}</fieldset>{errors.role && <p role="alert" className="join-field-error">{errors.role}</p>}</div>}
              {chapter === 1 && data && <div className="join-chapter" key="interests"><p className="join-eyebrow">{data.title} · YOUR INTERESTS</p><h2 ref={title} tabIndex={-1}>{data.question}</h2><p className="join-lede">{data.hint}</p><fieldset className="join-options join-interests"><legend className="sr">Select any interests, or continue without selecting</legend>{data.interests.map(item => <label className="join-choice" key={item}><input type="checkbox" checked={interests.includes(item)} onChange={e => setInterests(e.target.checked ? [...interests, item] : interests.filter(x => x !== item))} /><span className="join-indicator" aria-hidden="true" /><span><strong>{item}</strong></span></label>)}</fieldset><p className="join-optional">Select any that resonate, or continue without choosing.</p></div>}
              {chapter === 2 && data && <div className="join-chapter" key="details"><p className="join-eyebrow">{data.title} · YOUR DETAILS</p><h2 ref={title} tabIndex={-1}>Let's stay connected.</h2><p className="join-lede">Provide at least one way for us to reach you.</p>{Object.keys(errors).length > 0 && <p className="join-error" role="alert" tabIndex={-1}>Please check the fields below. {errors.contact}</p>}<div className="join-fields">{label("first", "First name", { autoComplete: "given-name" })}{label("last", "Last name", { autoComplete: "family-name" })}{label("email", "Email address", { type: "email", autoComplete: "email" })}{label("phone", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel" })}</div>{role && ["student", "mentor", "host"].includes(role) && <div className="join-extra"><p className="join-eyebrow">A LITTLE MORE · OPTIONAL</p><div className="join-fields">{role === "student" && label("year", "Expected graduation year", { inputMode: "numeric" })}{(role === "mentor" || role === "host") && label("field", role === "host" ? "Professional field or industry" : "Professional field")}{(role === "mentor" || role === "host") && label("organization", "Organization", { autoComplete: "organization" })}{role === "host" && label("website", "Organization website", { type: "url", autoComplete: "url" })}</div></div>}<aside className="join-expectation"><p className="join-eyebrow">WHAT HAPPENS NEXT</p><p>{data.next}</p></aside></div>}
              <div className="join-actions">{chapter > 0 && <button type="button" className="join-back" onClick={back}>Back</button>}{chapter < 2 ? <button type="button" className="join-primary" onClick={e => { e.preventDefault(); advance(); }}>Continue</button> : <button type="submit" className="join-primary">Register my interest</button>}</div>
            </form>}
          </section>
          <aside className="join-art" aria-hidden="true"><ParticleField key={`${role}-${chapter}-${complete}`} role={role} chapter={chapter} complete={complete} /><p>{complete ? "A FIRST STEP" : data ? data.title.toUpperCase() : "POSSIBILITY"}</p></aside>
        </div>
      </main>
    </div>
  );
}
