import { useEffect, useRef, useState, type ReactElement } from "react";
import { CONTACT_EMAIL, COPY, ROLE_COPY, confirmationLive, type EmailNotice, type RoleId } from "./roleCopy";

export function ContactLink(): ReactElement {
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}

export function Confirmation({ email, involvement, notice }: { email: string; involvement: RoleId; notice: EmailNotice }): ReactElement {
  const copy = ROLE_COPY[involvement];
  const heading = useRef<HTMLHeadingElement>(null);
  const [live, setLive] = useState("");

  useEffect(() => {
    heading.current?.focus();
    setLive(confirmationLive(notice));
  }, [notice]);

  return (
    <div className="join-done ph-no-capture">
      <h1 id="confirmation-heading" tabIndex={-1} ref={heading}>We have your details.</h1>
      <p className="join-lede">{copy.roleLine}</p>
      <h2>{COPY.nextTitle}</h2>
      <p>{copy.nextStep}</p>
      {notice === "sent" && <p>{COPY.sentBefore} <b className="cf-addr">{email}</b>. {COPY.sentAfter} <ContactLink />.</p>}
      {notice === "failed" && <p className="join-error">{COPY.failedBefore} <b className="cf-addr">{email}</b>. {COPY.failedAfter} <ContactLink /> {COPY.failedEnd}</p>}
      {notice !== "failed" && <p>{COPY.sooner} <ContactLink />.</p>}
      <div className="join-actions"><a className="btn btn-ink" href="/">{COPY.return}</a></div>
      <div className="sr" role="status" aria-live="polite" aria-atomic="true">{live}</div>
    </div>
  );
}
