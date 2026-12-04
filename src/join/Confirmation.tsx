import { useEffect, useRef, useState, type ReactElement } from "react";
import { CONTACT_EMAIL, COPY, ROLE_COPY, confirmationLive, type EmailNotice, type RoleId } from "./roleCopy";
import "./confirmation.css";

export function ContactLink(): ReactElement {
  return (
    <a className="cf-inline" href={`mailto:${CONTACT_EMAIL}`}>
      {CONTACT_EMAIL}
    </a>
  );
}

export function Confirmation({
  firstName,
  email,
  involvement,
  notice,
}: {
  firstName: string;
  email: string;
  involvement: RoleId;
  notice: EmailNotice;
}): ReactElement {
  const copy = ROLE_COPY[involvement];
  const heading = useRef<HTMLHeadingElement>(null);
  const [live, setLive] = useState("");

  useEffect(() => {
    heading.current?.focus();
    setLive(confirmationLive(notice));
  }, [notice]);

  return (
    <div className="cf-center">
      <ol className="cf-rail" aria-label="Progress: complete">
        {COPY.rail.map((name, index) => (
          <li key={name} className="cf-step">
            {index > 0 ? <span className="cf-bar" aria-hidden="true" /> : null}
            <span className="cf-dot" aria-hidden="true">
              ✓
            </span>
            <span className="cf-lbl">
              {name}
              <span className="sr">, done</span>
            </span>
          </li>
        ))}
        <li className="cf-count">{COPY.complete}</li>
      </ol>

      <div className="cf-done">
        <p className="cf-eyebrow">{COPY.eyebrow}</p>
        <h2 className="cf-q" id="confirmation-heading" tabIndex={-1} ref={heading}>
          Thanks, {firstName}.
        </h2>
        <p className="cf-msg">
          {COPY.founding} {copy.roleLine}
        </p>
        {notice === "none" ? null : (
          <div className={notice === "failed" ? "cf-mail is-warn" : "cf-mail"}>
            <p className="cf-mail-label">{COPY.emailLabel}</p>
            <p className="cf-mail-text">
              {notice === "sent" ? (
                <>
                  {COPY.sentBefore} <b className="cf-addr">{email}</b>. {COPY.sentAfter} <ContactLink />.
                </>
              ) : (
                <>
                  {COPY.failedBefore} <b className="cf-addr">{email}</b>. {COPY.failedAfter} <ContactLink /> {COPY.failedEnd}
                </>
              )}
            </p>
          </div>
        )}
      </div>

      <aside className="cf-next" aria-labelledby="cf-next-h">
        <h3 id="cf-next-h">{COPY.nextTitle}</h3>
        <p>{copy.nextStep}</p>
        <p className="cf-sooner">
          {COPY.sooner} <ContactLink />.
        </p>
      </aside>

      <div className="cf-actions">
        <a className="cf-story" href="/">
          {COPY.return} <span aria-hidden="true">↗</span>
        </a>
      </div>

      <p className="cf-lockup" aria-label="Higher Ceiling. Think Bigger, Dream Bigger.">
        {COPY.lockup.map((line, index) => (
          <span key={line} className={`l${index}`} aria-hidden="true">
            {line}
          </span>
        ))}
      </p>

      <div className="sr" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </div>
    </div>
  );
}
