import { useEffect, useState, type FormEvent } from "react";
import { copy } from "@/copy";
import { INTERESTS, INVOLVEMENT, showsInterests, type Field, type InterestErrors, type InterestId, type InvolvementId } from "@/interest/schema";

const ORDER = ["involvement", "interests", "email", "form"] as const;

function fieldId(field: Field): string {
  if (field === "email") return "join-email";
  if (field === "form") return "join-form-error";
  return `join-${field}-error`;
}

export function SignupForm() {
  const [involvement, setInvolvement] = useState<InvolvementId | "">("");
  const [picked, setPicked] = useState<InterestId[]>([]);
  const [errors, setErrors] = useState<InterestErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string; n: number }>();
  const interestsOpen = showsInterests(involvement);

  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  function chooseInvolvement(id: InvolvementId) {
    const next = involvement === id ? "" : id;
    setInvolvement(next);
    if (!showsInterests(next)) setPicked([]);
    setErrors((current) => ({ ...current, involvement: undefined, interests: undefined }));
  }

  function toggleInterest(id: InterestId) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    setErrors((current) => ({ ...current, interests: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const body = {
      involvement,
      interests: interestsOpen ? picked : [],
      email: String(data.get("email") ?? ""),
      company: String(data.get("company") ?? ""),
    };
    setPending(true);
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; errors?: InterestErrors };
      if (!res.ok || !json.ok) {
        const next = json.errors ?? { form: copy.join.fallback };
        setErrors(next);
        const first = ORDER.find((field) => next[field]) ?? "form";
        setFocusRequest({ id: fieldId(first), n: Date.now() });
        return;
      }
      setErrors({});
      setMessage(json.message ?? "");
      setFocusRequest({ id: "join-status", n: Date.now() });
    } catch {
      setErrors({ form: copy.join.fallback });
      setFocusRequest({ id: "join-form-error", n: Date.now() });
    } finally {
      setPending(false);
    }
  }

  if (message) {
    return (
      <p id="join-status" className="ld-status-msg" tabIndex={-1} role="status">
        {message}
      </p>
    );
  }

  return (
    <form className="ld-form" noValidate onSubmit={onSubmit}>
      <div className="ld-hp" aria-hidden="true">
        <label htmlFor="company">{copy.join.company}</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <fieldset className="ld-field">
        <legend id="join-involvement">{copy.join.involvement}</legend>
        <div className="ld-chips" role="group" aria-labelledby="join-involvement">
          {INVOLVEMENT.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ld-chip"
              aria-pressed={involvement === item.id}
              onClick={() => chooseInvolvement(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {errors.involvement ? (
          <p id="join-involvement-error" className="ld-field-error" role="alert" tabIndex={-1}>
            {errors.involvement}
          </p>
        ) : null}
      </fieldset>
      {interestsOpen ? (
        <fieldset className="ld-field" id="join-interests">
          <legend>{copy.join.interests}</legend>
          <div className="ld-chips" role="group" aria-label={copy.join.interests}>
            {INTERESTS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`ld-chip${item.id === "figuring" ? " is-open" : ""}`}
                aria-pressed={picked.includes(item.id)}
                onClick={() => toggleInterest(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {errors.interests ? (
            <p id="join-interests-error" className="ld-field-error" role="alert" tabIndex={-1}>
              {errors.interests}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      <div className="ld-field">
        <label htmlFor="join-email">{copy.join.email}</label>
        <input
          id="join-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "join-email-error" : undefined}
        />
        {errors.email ? (
          <p id="join-email-error" className="ld-field-error" role="alert">
            {errors.email}
          </p>
        ) : null}
      </div>
      {errors.form ? (
        <p id="join-form-error" className="ld-field-error" role="alert" tabIndex={-1}>
          {errors.form}
        </p>
      ) : null}
      <button className="ld-cta ld-submit" type="submit" disabled={pending} aria-busy={pending}>
        <span className="ld-cta-text">{pending ? copy.join.sending : copy.cta}</span>
      </button>
    </form>
  );
}
