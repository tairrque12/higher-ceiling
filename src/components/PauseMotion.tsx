import { useEffect, useRef } from "react";
import { MOTION_KEY } from "@/brain/tier";

/** Both labels are in the DOM. CSS shows the one that matches html.rq-paused. */
export function PauseMotion({ label, playLabel }: { label: string; playLabel: string }) {
  const control = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = control.current;
    const landing = button?.closest(".ld");
    if (!button || !landing) return;
    // The hero column is taller than the control, so test the invitation and
    // the reading lines themselves. A wrapper box would hide the label on the
    // first screen even when nothing is underneath the control.
    const protectedText = [
      ...landing.querySelectorAll(
        ".ld-h1, .ld-lede, .hero-invitation, .hero-invitation-note, .hero-continuation, .ld-audience, .ld-sec-copy, .mind-caption, .ld-form, .ld-next, .join-head, .ld-elsewhere, .ld-foot-legal, .founder-letter",
      ),
    ];
    const audience = landing.querySelector<HTMLElement>(".ld-hero .ld-audience");
    const narrow = matchMedia("(max-width: 767.98px)");
    let frame = 0;
    const hits = (corner: DOMRect, bounds: DOMRect, gap = 0) =>
      bounds.height > 0 &&
      bounds.width > 0 &&
      corner.left < bounds.right + gap &&
      corner.right > bounds.left - gap &&
      corner.top < bounds.bottom + gap &&
      corner.bottom > bounds.top - gap;
    const update = () => {
      frame = 0;
      const corner = button.getBoundingClientRect();
      const collision = protectedText.some((element) => {
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.1) return false;
        const gap = element.classList.contains("hero-invitation") ? 16 : 0;
        return hits(corner, element.getBoundingClientRect(), gap);
      });
      button.toggleAttribute("data-collision", collision);
      // One document-space offset, measured with the extra margin cleared.
      // It depends on the first screen, not on how far the page has scrolled.
      if (!audience) return;
      audience.style.setProperty("--audience-clear", "0px");
      if (!narrow.matches) return;
      const rows = audience.getBoundingClientRect();
      const docTop = rows.top + window.scrollY;
      const docBottom = rows.bottom + window.scrollY;
      const overlapsFirstScreen = docTop < corner.bottom && docBottom > corner.top && docTop < window.innerHeight;
      const clippedSliver = docTop < window.innerHeight && docTop > window.innerHeight - 36;
      let shift = overlapsFirstScreen ? Math.ceil(corner.bottom + 16 - docTop) : 0;
      if (clippedSliver) shift = Math.max(shift, Math.ceil(window.innerHeight - docTop));
      audience.style.setProperty("--audience-clear", `${Math.max(0, shift)}px`);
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
