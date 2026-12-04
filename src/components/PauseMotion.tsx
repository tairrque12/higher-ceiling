import { useEffect, useRef } from "react";
import { MOTION_KEY } from "@/brain/tier";

/** Both labels are in the DOM. CSS shows the one that matches html.rq-paused. */
export function PauseMotion({ label, playLabel }: { label: string; playLabel: string }) {
  const control = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = control.current;
    const landing = button?.closest(".ld");
    if (!button || !landing) return;
    const protectedText = [...landing.querySelectorAll(".ld-copy, .ld-sec-copy, .ld-discovery-copy, .ld-form, .ld-foot-copy")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const corner = button.getBoundingClientRect();
      const collision = protectedText.some((element) => {
        const bounds = element.getBoundingClientRect();
        return (
          bounds.height > 0 &&
          bounds.width > 0 &&
          corner.left < bounds.right &&
          corner.right > bounds.left &&
          corner.top < bounds.bottom &&
          corner.bottom > bounds.top
        );
      });
      button.toggleAttribute("data-collision", collision);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resize?.observe(button);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next = !root.classList.contains("rq-paused");
    root.classList.toggle("rq-paused", next);
    try {
      localStorage.setItem(MOTION_KEY, next ? "off" : "on");
    } catch {
      /* private mode */
    }
  }

  return (
    <button ref={control} type="button" className="ld-pause" onClick={toggle}>
      <span className="ld-pause-off">{label}</span>
      <span className="ld-pause-on">{playLabel}</span>
    </button>
  );
}
