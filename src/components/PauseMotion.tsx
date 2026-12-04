import { useEffect, useRef } from "react";
import { copy } from "../copy";
import { MOTION_KEY } from "../landing/tier";

function motionLocked() {
  return document.documentElement.classList.contains("hc-reduce");
}

export function PauseMotion() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    const sync = () => {
      const locked = motionLocked();
      button.disabled = locked;
      button.removeAttribute("aria-pressed");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  function toggle() {
    if (motionLocked()) return;
    const next = !document.documentElement.classList.contains("hc-paused");
    document.documentElement.classList.toggle("hc-paused", next);
    try {
      localStorage.setItem(MOTION_KEY, next ? "off" : "on");
    } catch {
      /* private mode */
    }
  }

  return (
    <button ref={ref} type="button" className="pause" onClick={toggle}>
      <span className="when-playing">{copy.mast.pause}</span>
      <span className="when-paused">{copy.mast.play}</span>
      <span className="when-reduced">{copy.mast.reduced}</span>
    </button>
  );
}
