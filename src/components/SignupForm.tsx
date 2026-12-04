import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { copy } from "@/copy";
import { ROLES, type Field, type InterestErrors } from "@/interest/schema";

const ORDER = ["role", "name", "email", "place"] as const;

function fieldId(field: Field): string {
  return field === "form" ? "join-form-error" : `join-${field}`;
}

function FieldWrap({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="rq-inquiry-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="ld-field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SignupForm() {
  const [errors, setErrors] = useState<InterestErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string; n: number }>();

  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const body = {
      role: String(data.get("role") ?? ""),
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      place: String(data.get("place") ?? ""),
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

  const described = (id: string, error?: string) => (error ? `${id}-error` : undefined);

  return (
    <form className="ld-form" noValidate onSubmit={onSubmit}>
      <div className="ld-hp" aria-hidden="true">
        <label htmlFor="company">{copy.join.company}</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <FieldWrap id="join-role" label={copy.join.role} error={errors.role}>
        <div className="rq-inquiry-select">
          <select
            id="join-role"
            name="role"
            defaultValue=""
            aria-invalid={errors.role ? true : undefined}
            aria-describedby={described("join-role", errors.role)}
          >
            <option value="">{copy.join.rolePlaceholder}</option>
            {ROLES.map((role) => (
              <option key={role.id} value={role.id}>
                {role.label}
              </option>
            ))}
          </select>
        </div>
      </FieldWrap>
      <FieldWrap id="join-name" label={copy.join.name} error={errors.name}>
        <input
          id="join-name"
          name="name"
          type="text"
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={described("join-name", errors.name)}
        />
      </FieldWrap>
      <FieldWrap id="join-email" label={copy.join.email} error={errors.email}>
        <input
          id="join-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={described("join-email", errors.email)}
        />
      </FieldWrap>
      <FieldWrap id="join-place" label={copy.join.place} error={errors.place}>
        <input
          id="join-place"
          name="place"
          type="text"
          autoComplete="address-level2"
          aria-invalid={errors.place ? true : undefined}
          aria-describedby={described("join-place", errors.place)}
        />
      </FieldWrap>
      {errors.form ? (
        <p id="join-form-error" className="ld-field-error" role="alert" tabIndex={-1}>
          {errors.form}
        </p>
      ) : null}
      <button className="ld-cta ld-submit" type="submit" disabled={pending} aria-busy={pending}>
        <span className="ld-cta-text">
          {pending ? copy.join.sending : copy.cta}
          <Arrow />
        </span>
      </button>
    </form>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
