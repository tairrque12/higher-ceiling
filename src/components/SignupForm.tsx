import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { copy } from "@/copy";
import { roleLabel } from "@/join/roleCopy";
import {
  INTERESTS,
  INVOLVEMENT,
  showsInterests,
  type InterestErrors,
  type InterestId,
  type InvolvementId,
} from "@/interest/schema";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 254;

type StepId = "who" | "interests" | "email";

function stepsFor(involvement: InvolvementId | ""): StepId[] {
  if (involvement === "mentor" || involvement === "host" || involvement === "supporter") return ["who", "email"];
  return ["who", "interests", "email"];
}

function interestLabel(id: InterestId, label: string): string {
  return id === "figuring" ? copy.join.figuring : label;
}

function MailLink() {
  return (
    <a className="ld-inline" href={`mailto:${copy.footer.email}`}>
      {copy.footer.email}
    </a>
  );
}

export function JoinSection() {
  const [done, setDone] = useState(false);
  return (
    <div className="join-grid">
      <header className="join-head rv">
        <p className="ld-eyebrow">{copy.join.eyebrow}</p>
        <h2 className="ld-h2" id="join-title">
          {copy.cta}
        </h2>
        <p className="ld-sec-lede">{copy.join.lede}</p>
      </header>
      <div className="join-form rv">
        <SignupForm onDone={() => setDone(true)} />
      </div>
      <aside className="ld-next" aria-label={copy.join.nextTitle}>
        <h3>{copy.join.nextTitle}</h3>
        <p>{copy.join.nextFamily}</p>
        <p>{copy.join.nextSupport}</p>
        <p className="ld-fallback" hidden={done}>
          {copy.join.fallbackBefore} <MailLink />.
        </p>
      </aside>
    </div>
  );
}

export function SignupForm({ onDone }: { onDone: () => void }) {
  const [involvement, setInvolvement] = useState<InvolvementId | "">("");
  const [picked, setPicked] = useState<InterestId[]>([]);
  const [index, setIndex] = useState(0);
  const [leave, setLeave] = useState<StepId | null>(null);
  const [live, setLive] = useState(false);
  const [whoError, setWhoError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState(false);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState<"family" | "support" | "">("");
  const [announce, setAnnounce] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const skipFocus = useRef(true);
  const statusId = useId();
  const steps = stepsFor(involvement);
  const current = steps[Math.min(index, steps.length - 1)] ?? "who";
  const stepNumber = Math.min(index, steps.length - 1) + 1;

  useEffect(() => {
    setLive(true);
  }, []);

  const stepKey = `${index}:${current}`;
  useEffect(() => {
    if (skipFocus.current) {
      skipFocus.current = false;
      return;
    }
    const heading = panelsRef.current?.querySelector<HTMLElement>(".ld-panel.is-on .ld-q");
    heading?.focus();
    if (heading?.textContent) setAnnounce(`Step ${stepNumber} of ${steps.length}. ${heading.textContent}`);
  }, [stepKey]);

  useEffect(() => {
    if (!success) return;
    document.getElementById("join-status")?.focus();
  }, [success]);

  function go(next: number) {
    const from = steps[index];
    if (from) setLeave(from);
    setIndex(next);
    window.setTimeout(() => setLeave(null), 260);
  }

  function chooseInvolvement(id: InvolvementId) {
    const next = involvement === id ? "" : id;
    setInvolvement(next);
    if (!showsInterests(next)) setPicked([]);
    setWhoError("");
  }

  function toggleInterest(id: InterestId) {
    setPicked((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id]));
  }

  function back() {
    if (index > 0) go(index - 1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape" || index === 0) return;
    event.preventDefault();
    event.stopPropagation();
    back();
  }

  function forward() {
    if (current === "who") {
      if (!involvement) {
        setWhoError(copy.join.choose);
        return;
      }
      setWhoError("");
      go(1);
    } else if (current === "interests") {
      go(index + 1);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (current !== "email") {
      forward();
      return;
    }
    const email = emailRef.current?.value.trim() ?? "";
    if (email.length > EMAIL_MAX) {
      setEmailError(copy.join.emailLong);
      setFormError(false);
      emailRef.current?.focus();
      return;
    }
    if (!EMAIL.test(email)) {
      setEmailError(copy.join.emailInvalid);
      setFormError(false);
      emailRef.current?.focus();
      return;
    }
    const interests = showsInterests(involvement)
      ? INTERESTS.map((item) => item.id).filter((id) => picked.includes(id))
      : [];
    const data = new FormData(event.currentTarget);
    const body = {
      involvement,
      interests,
      email,
      company: String(data.get("company") ?? ""),
    };
    setPending(true);
    setEmailError("");
    setFormError(false);
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; errors?: InterestErrors };
      if (!res.ok || !json.ok) {
        const errors = json.errors ?? {};
        if (errors.email) {
          setEmailError(errors.email);
          emailRef.current?.focus();
        } else if (errors.involvement) {
          setWhoError(errors.involvement);
          go(0);
        } else {
          setFormError(true);
        }
        return;
      }
      const group = showsInterests(involvement) ? "family" : "support";
      setSuccess(group);
      onDone();
    } catch {
      setFormError(true);
    } finally {
      setPending(false);
    }
  }

  if (success) {
    return (
      <div className="ld-success" id="join-status" tabIndex={-1} role="status">
        <span className="ld-rule" aria-hidden="true" />
        <p className="ld-eyebrow">{copy.join.successEyebrow}</p>
        <p>
          {success === "family" ? copy.join.successFamily : copy.join.successSupport} <MailLink />.
        </p>
      </div>
    );
  }

  const role = INVOLVEMENT.find((item) => item.id === involvement);
  const chosen = INTERESTS.filter((item) => picked.includes(item.id)).map((item) => interestLabel(item.id, item.label));
  const recap = role
    ? chosen.length
      ? `${copy.join.recapYou} ${roleLabel(role.id)} · ${copy.join.recapInterests} ${chosen.join(", ")}`
      : `${copy.join.recapYou} ${roleLabel(role.id)}`
    : "";
  const hint =
    current === "interests" ? copy.join.hintSupport : current === "who" && role && !showsInterests(role.id) ? copy.join.hintSupport : current === "who" ? copy.join.hintFamily : "";

  function panelClass(id: StepId) {
    return `ld-panel${current === id ? " is-on" : ""}${leave === id ? " is-leave" : ""}`;
  }

  return (
    <form className={`ld-form${live ? " is-live" : ""}`} noValidate onSubmit={onSubmit} onKeyDown={onKeyDown} aria-busy={pending || undefined}>
      <div className="ld-hp" aria-hidden="true">
        <label htmlFor="company">{copy.join.company}</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="ld-rail-row">
        <ol className="ld-rail" aria-label={copy.join.progress}>
          {steps.map((id, step) => {
            const label = id === "who" ? copy.join.whoStep : id === "interests" ? copy.join.interestsStep : copy.join.emailStep;
            const status = step < index ? "done" : step === index ? "current" : "future";
            return (
              <li key={id}>
                {status === "done" ? (
                  <button type="button" className="ld-rail-btn" onClick={() => go(step)}>
                    <span className="ld-rail-dot is-done" aria-hidden="true">
                      ✓
                    </span>
                    <span className="ld-rail-name">{label}</span>
                  </button>
                ) : (
                  <span className="ld-rail-btn" aria-current={status === "current" ? "step" : undefined}>
                    <span className={`ld-rail-dot is-${status}`} aria-hidden="true">
                      {step + 1}
                    </span>
                    <span className="ld-rail-name">{label}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <p className="ld-stepcount">
          Step {stepNumber} of {steps.length}
        </p>
      </div>
      <div className="ld-panels" ref={panelsRef}>
        <fieldset className={panelClass("who")} inert={current === "who" ? undefined : true} aria-hidden={current === "who" ? undefined : true}>
          <legend className="sr">{copy.join.whoLegend}</legend>
          <h3 className="ld-q" tabIndex={-1} id="q-involvement">
            {copy.join.who}
          </h3>
          <div className="ld-chips" role="group" aria-labelledby="q-involvement">
            {INVOLVEMENT.map((item) => {
              const pressed = involvement === item.id;
              return (
                <button key={item.id} type="button" className="ld-chip" aria-pressed={pressed} onClick={() => chooseInvolvement(item.id)}>
                  {pressed ? (
                    <span className="ld-check" aria-hidden="true">
                      ✓
                    </span>
                  ) : null}
                  {roleLabel(item.id)}
                </button>
              );
            })}
          </div>
          {whoError ? (
            <p id="join-involvement-error" className="ld-field-error" role="alert">
              {whoError}
            </p>
          ) : null}
        </fieldset>
        <fieldset
          className={panelClass("interests")}
          inert={current === "interests" ? undefined : true}
          aria-hidden={current === "interests" ? undefined : true}
        >
          <legend className="sr">{copy.join.interestsLegend}</legend>
          <h3 className="ld-q" tabIndex={-1} id="q-interests">
            {copy.join.interests}
          </h3>
          <p className="ld-qnote">{copy.join.interestsNote}</p>
          <div className="ld-chips" role="group" aria-labelledby="q-interests">
            {INTERESTS.map((item) => {
              const pressed = picked.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ld-chip${item.id === "figuring" ? " is-open" : ""}`}
                  aria-pressed={pressed}
                  onClick={() => toggleInterest(item.id)}
                >
                  {pressed ? (
                    <span className="ld-check" aria-hidden="true">
                      ✓
                    </span>
                  ) : null}
                  {interestLabel(item.id, item.label)}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset className={panelClass("email")} inert={current === "email" ? undefined : true} aria-hidden={current === "email" ? undefined : true}>
          <legend className="sr">{copy.join.emailLegend}</legend>
          <h3 className="ld-q" tabIndex={-1} id="q-email">
            {copy.join.emailTitle}
          </h3>
          {recap ? <p className="ld-recap">{recap}</p> : null}
          <label className="ld-email-label" htmlFor="join-email">
            {copy.join.email}
          </label>
          <input
            ref={emailRef}
            className="ld-email"
            id="join-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={copy.join.emailPlaceholder}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "join-email-error" : undefined}
            onChange={() => {
              if (emailError) setEmailError("");
            }}
          />
          {emailError ? (
            <p id="join-email-error" className="ld-field-error" role="alert">
              {emailError}
            </p>
          ) : null}
          {formError ? (
            <p id="join-form-error" className="ld-field-error" role="alert">
              {copy.join.fallbackBefore} <MailLink />.
            </p>
          ) : null}
        </fieldset>
      </div>
      <div className="ld-form-actions">
        {index > 0 ? (
          <button className="ld-back" type="button" onClick={back}>
            <span aria-hidden="true">← </span>
            {copy.join.back}
          </button>
        ) : null}
        <button className="hero-invitation" type={current === "email" ? "submit" : "button"} onClick={current === "email" ? undefined : forward} disabled={pending}>
          <span>{pending ? copy.join.sending : current === "email" ? copy.cta : copy.join.continue}</span>
        </button>
        {hint ? <p className="ld-hint">{hint}</p> : null}
      </div>
      <div className="sr" id={statusId} aria-live="polite" aria-atomic="true">
        {announce}
      </div>
    </form>
  );
}
