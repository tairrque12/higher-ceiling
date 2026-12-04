import { useEffect, useRef } from "react";
import { MOTION_KEY } from "@/brain/tier";

/** Header control. Both labels stay in the DOM; CSS picks the one that matches html.rq-paused. */
export function PauseMotion({ label, playLabel }: { label: string; playLabel: string }) {
  const control = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = control.current;
    if (!button) return;
    const sync = () => {
      const paused = document.documentElement.classList.contains("rq-paused");
      button.setAttribute("aria-pressed", paused ? "true" : "false");
      button.setAttribute("aria-label", paused ? playLabel : label);
    };
    sync();
    const theme = new MutationObserver(sync);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => theme.disconnect();
  }, [label, playLabel]);

  function toggle() {
    const root = document.documentElement;
    const next = !root.classList.contains("rq-paused");
    root.classList.toggle("rq-paused", next);
    const button = control.current;
    if (button) {
      button.setAttribute("aria-pressed", next ? "true" : "false");
      button.setAttribute("aria-label", next ? playLabel : label);
    }
    try {
      localStorage.setItem(MOTION_KEY, next ? "off" : "on");
    } catch {
      /* private mode */
    }
  }

  return (
    <button ref={control} type="button" className="ld-pause" onClick={toggle} aria-pressed="false">
      <span className="ld-pause-off">{label}</span>
      <span className="ld-pause-on">{playLabel}</span>
      <svg className="ld-pause-icon ld-pause-icon-pause" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M5 3.5v9M11 3.5v9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <svg className="ld-pause-icon ld-pause-icon-play" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M6.2 4.1 12 8l-5.8 3.9V4.1Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
