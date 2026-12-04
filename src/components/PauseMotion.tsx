import { useEffect, useRef } from "react";
import { MOTION_KEY } from "@/brain/tier";

/** Both labels are in the DOM. CSS shows the one that matches html.rq-paused. */
export function PauseMotion({ label, playLabel }: { label: string; playLabel: string }) {
  const control = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = control.current;
    const landing = button?.closest(".ld");
    if (!button || !landing) return;
    // Collide with reading blocks below the hero. The hero keeps its own
    // clearance so this control can stay visible, labeled, beside the invitation.
    const protectedText = [...landing.querySelectorAll(".ld-sec-copy, .mind-caption, .ld-form, .ld-foot-copy")];
    const audience = landing.querySelector<HTMLElement>(".ld-hero .ld-audience");
    const narrow = matchMedia("(max-width: 767.98px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const corner = button.getBoundingClientRect();
      const collision = protectedText.some((element) => {
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.1) return false;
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
      // Measure from the stylesheet margin, then drop the rows below the control
      // when they would share its box or show only a clipped sliver.
      if (!audience) return;
      audience.style.setProperty("--audience-clear", "0px");
      if (!narrow.matches) return;
      const rows = audience.getBoundingClientRect();
      const covers =
        corner.left < rows.right &&
        corner.right > rows.left &&
        corner.top < rows.bottom &&
        corner.bottom > rows.top;
      let shift = covers ? Math.ceil(corner.bottom + 16 - rows.top) : 0;
      const nextTop = rows.top + shift;
      if (nextTop < window.innerHeight && nextTop > window.innerHeight - 36) {
        shift += Math.ceil(window.innerHeight - nextTop);
      }
      if (shift > 0) audience.style.setProperty("--audience-clear", `${shift}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resize?.observe(button);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    narrow.addEventListener("change", schedule);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      narrow.removeEventListener("change", schedule);
      audience?.style.removeProperty("--audience-clear");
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
