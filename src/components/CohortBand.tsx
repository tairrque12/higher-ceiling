import { useState, type FormEvent } from "react";
import { copy } from "../copy";
import { ROLES, nextStep, validateInterest, type InterestErrors, type RoleId } from "../interest/schema";

type Status = "idle" | "sending" | "done";

export function CohortBand() {
  const [role, setRole] = useState<RoleId | "">("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [place, setPlace] = useState("");
  const [company, setCompany] = useState("");
  const [errors, setErrors] = useState<InterestErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateInterest({ role, name, email, place, company });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (result.spam) {
      setMessage(nextStep("supporter"));
      setStatus("done");
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(result.value),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string; errors?: InterestErrors };
      if (!response.ok || !data.ok) {
        setErrors(data.errors ?? { form: "We could not send this. Write hello@higherceiling.org directly." });
        setStatus("idle");
        return;
      }
      setMessage(data.message || nextStep(result.value.role));
      setStatus("done");
    } catch {
      setErrors({ form: "We could not send this. Check your connection, or write hello@higherceiling.org directly." });
      setStatus("idle");
    }
  }

  return (
    <section className="chapter close" id="founding-list" aria-labelledby="band-title">
      <div className="close-inner">
        <h2 id="band-title">
          {copy.story.closeTitle.map((line) => (
            <span className="line" key={line}>
              {line}
            </span>
          ))}
        </h2>
        <p className="honest">{copy.story.closeNote}</p>
        <p className="place">{copy.story.closeMeta}</p>
        {status === "done" ? (
          <div className="confirm" role="status">
            <p>{message}</p>
          </div>
        ) : (
          <form action="mailto:hello@higherceiling.org" method="post" encType="text/plain" onSubmit={onSubmit} noValidate>
            <fieldset>
              <legend>{copy.band.legend}</legend>
              <div className="choices" role="radiogroup" aria-describedby={errors.role ? "role-error" : undefined}>
                {ROLES.map((item) => (
                  <label key={item.id} className="choice">
                    <input
                      type="radio"
                      name="role"
                      value={item.id}
                      checked={role === item.id}
                      onChange={() => setRole(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              {errors.role ? (
                <p id="role-error" className="field-error">
                  {errors.role}
                </p>
              ) : null}
            </fieldset>
            <div className="fields">
              <label className="field">
                <span>{copy.band.name}</span>
                <input
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "name-error" : undefined}
                />
                {errors.name ? (
                  <small id="name-error">{errors.name}</small>
                ) : null}
              </label>
              <label className="field field-email">
                <span>{copy.band.email}</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
                {errors.email ? (
                  <small id="email-error">{errors.email}</small>
                ) : null}
              </label>
              <label className="field">
                <span>{copy.band.place}</span>
                <input
                  name="place"
                  autoComplete="address-level2"
                  value={place}
                  onChange={(event) => setPlace(event.target.value)}
                  aria-invalid={errors.place ? true : undefined}
                  aria-describedby={errors.place ? "place-error" : undefined}
                />
                {errors.place ? (
                  <small id="place-error">{errors.place}</small>
                ) : null}
              </label>
              <div className="hp" aria-hidden="true">
                <label>
                  {copy.band.company}
                  <input tabIndex={-1} autoComplete="off" value={company} onChange={(event) => setCompany(event.target.value)} />
                </label>
              </div>
              {errors.form ? (
                <p className="field-error" role="alert">
                  {errors.form}
                </p>
              ) : null}
              <button className="btn band-btn" type="submit" disabled={status === "sending"}>
                {status === "sending" ? copy.band.sending : copy.band.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
