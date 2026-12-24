import { useEffect, useState } from "react";
import { captureProductEvent, PROGRAM_CTA_CLICKED } from "@/analytics/posthog";
import { privacyCopy } from "@/analytics/privacy";
import { onMotionChange, setStill, still } from "@/site/motion";
import { EMAIL } from "./content";

export function Head({ home = false }: { home?: boolean }) {
  const at = home ? "" : "/";
  return (
    <header className="top">
      <a className="mark" href="/" aria-label="Higher Ceiling, home">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M0 0h32v32H0Z" fill="#1c1a18" /><path d="M9 0h14v32H9Z" fill="#fff" /><path d="M12 25h6M12 18h8" stroke="#1c1a18" strokeWidth="2.200" /><path d="M9 9h23" stroke="#ffcb52" strokeWidth="4" /></svg>
        <span>Higher Ceiling</span>
      </a>
      <nav aria-label="Main"><a href={`${at}#program`}>The program</a><a href={`${at}#help`}>Ways to help</a></nav>
      <a className="btn btn-ink" href={`${at}#sign-up`} onClick={() => captureProductEvent(PROGRAM_CTA_CLICKED, { cta: "launch_header" })}>Add my name</a>
    </header>
  );
}

export function Foot() {
  const [paused, setPaused] = useState(false);
  useEffect(() => { const sync = () => setPaused(still()); sync(); return onMotionChange(sync); }, []);
  return (
    <footer className="foot">
      <p className="foot-name">Higher Ceiling</p>
      <ul>
        <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
        <li><a href="/privacy">{privacyCopy.footerLink}</a></li>
        <li><button type="button" onClick={() => setStill(!still())}>{paused ? "Play motion" : "Pause motion"}</button></li>
      </ul>
      <p className="foot-note">{privacyCopy.footerNotice}</p>
    </footer>
  );
}
