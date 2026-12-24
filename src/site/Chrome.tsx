import { useEffect, useRef, useState } from "react";
import { captureProductEvent, PROGRAM_CTA_CLICKED } from "@/analytics/posthog";
import { privacyCopy } from "@/analytics/privacy";
import { EMAIL } from "./content";
import { onMotionChange, setStill, still } from "./motion";

/** Label only. Never form text or contact details. */
export function trackCta(cta: string) {
  captureProductEvent(PROGRAM_CTA_CLICKED, { cta });
}

function MotionButton() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const sync = () => setPaused(still());
    sync();
    return onMotionChange(sync);
  }, []);
  return (
    <button type="button" className="motion" onClick={() => setStill(!still())}>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}

export function SiteHeader({ home = false }: { home?: boolean }) {
  const links = [["program", "How it works"], ["story", "Our story"], ["involved", "Get involved"], ["questions", "Questions"]] as const;
  const [here, setHere] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  // Mark where the visitor is, so a long page always says which part they're reading.
  useEffect(() => {
    if (!home) return;
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setHere(entry.target.id);
        else setHere((id) => (id === entry.target.id ? "" : id));
      }
    }, { rootMargin: "-45% 0px -54% 0px" });
    for (const [id] of links) { const el = document.getElementById(id); if (el) seen.observe(el); }
    return () => seen.disconnect();
  }, [home]);
  const items = links.map(([id, label]) => (
    <a key={id} href={`${home ? "" : "/"}#${id}`} aria-current={here === id ? "true" : undefined} onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</a>
  ));
  return (
    <header className="top">
      <a className="mark" href="/" aria-label="Higher Ceiling, home">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M1 1h30v30H1z" fill="#f14f34" /><path d="M9 1h14l5 11H4z" fill="#9ad8ff" /><path d="M4 12h24v2.500H4z" fill="#a81f2a" /><path d="M14 31V20.500a2 2 0 0 1 4 0V31z" fill="#fff" /></svg>
        <span>Higher Ceiling</span>
      </a>
      <nav aria-label="Main">
        {items}
      </nav>
      <a className="btn btn-sun" href="/join?role=student" onClick={() => trackCta("header_apply")}>Apply</a>
      <details className="menu" ref={menu} onKeyDown={(e) => { if (e.key === "Escape" && menu.current) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); } }}>
        <summary>Menu</summary>
        <nav aria-label="Menu">{items}</nav>
      </details>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot-grid">
        <p className="foot-name">Higher Ceiling</p>
        <ul>
          <li><a href="/join?role=student">Apply as a student</a></li>
          <li><a href="/join?role=mentor">Become a mentor</a></li>
          <li><a href="/join?role=host">Partner with us</a></li>
          <li><a href="/join?role=supporter">Fund a next step</a></li>
        </ul>
        <ul>
          <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
          <li><a href="/privacy">{privacyCopy.footerLink}</a></li>
          <li><MotionButton /></li>
        </ul>
      </div>
      <p className="foot-note">{privacyCopy.footerNotice}</p>
    </footer>
  );
}
