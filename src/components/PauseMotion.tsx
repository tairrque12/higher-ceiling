import { useEffect, useRef } from "react";
import { copy } from "../copy";
import { MOTION_KEY } from "../landing/tier";

export function PauseMotion() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    const sync = () => {
      button.setAttribute("aria-pressed", String(document.documentElement.classList.contains("hc-paused")));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("hc-paused");
    document.documentElement.classList.toggle("hc-paused", next);
    try {
      localStorage.setItem(MOTION_KEY, next ? "off" : "on");
    } catch {
      /* private mode */
    }
  }

  return (
    <button ref={ref} type="button" className="pause" onClick={toggle} aria-pressed="false">
      <span className="when-playing">{copy.mast.pause}</span>
      <span className="when-paused">{copy.mast.play}</span>
    </button>
  );
}
