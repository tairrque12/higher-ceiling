import { useEffect, useRef, type ElementType } from "react";
import { onMotionChange, still } from "./motion.ts";
import { CAP, emWidth, SQUAT } from "./type.ts";

const LEAD = 0.98;

function Stack({ lines, className, wdth, caps, kern }: { lines: readonly string[]; className: string; wdth: number; caps: boolean; kern: number }) {
  return (
    <span className={className} aria-hidden="true">
      {lines.map((line) => {
        const em = emWidth(line, wdth) * kern;
        return (
          <span key={line} className="su-line" data-line={line} style={{ height: `calc(100cqw / ${em.toFixed(3)} * ${caps ? CAP : LEAD})` }}>
            <span style={{ fontSize: `calc(100cqw / ${em.toFixed(3)})`, fontStretch: `${wdth}%` }}>{line}</span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * A headline that stands up as it gets room. Every line is fitted to the column, so moving the
 * font's width axis from wide to narrow makes the letters taller. The final height is reserved up
 * front, in CSS, so nothing below it moves.
 */
export function StandUp({ as: Tag = "h2", text, wide, narrow = wide, wdth = 60, narrowWdth = wdth, caps = false, kern = 1.01, id, className = "" }: {
  as?: ElementType; text: string; wide: readonly string[]; narrow?: readonly string[]; wdth?: number; narrowWdth?: number; caps?: boolean; /** Correction when a word's kerning pairs change its set width. */ kern?: number; id?: string; className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let near = false;
    const paint = () => {
      frame = 0;
      for (const [selector, final] of [[".su-wide", wdth], [".su-narrow", narrowWdth]] as const) {
        const stack = el.querySelector<HTMLElement>(selector);
        if (!stack || !stack.offsetHeight) continue;
        const box = stack.getBoundingClientRect();
        const t = still() ? 1 : Math.min(1, Math.max(0, (innerHeight * 1.02 - box.top) / (Math.min(box.height, innerHeight * 0.55) + innerHeight * 0.22)));
        const at = SQUAT + (final - SQUAT) * (1 - (1 - t) ** 2);
        for (const line of stack.querySelectorAll<HTMLElement>(".su-line")) {
          const span = line.firstElementChild as HTMLElement;
          span.style.fontStretch = `${at.toFixed(1)}%`;
          span.style.fontSize = `calc(100cqw / ${(emWidth(line.dataset.line!, at) * kern).toFixed(3)})`;
        }
      }
    };
    const request = () => { if (near && !frame) frame = requestAnimationFrame(paint); };
    const seen = new IntersectionObserver(([entry]) => { near = Boolean(entry?.isIntersecting); request(); }, { rootMargin: "30% 0px" });
    seen.observe(el);
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    const off = onMotionChange(request);
    return () => { seen.disconnect(); removeEventListener("scroll", request); removeEventListener("resize", request); off(); cancelAnimationFrame(frame); };
  }, [wdth, narrowWdth, kern]);
  return (
    <Tag ref={ref} id={id} className={`su ${caps ? "su-caps" : ""} ${className}`}>
      <span className="sr">{text}</span>
      <Stack lines={wide} className="su-wide" wdth={wdth} caps={caps} kern={kern} />
      <Stack lines={narrow} className="su-narrow" wdth={narrowWdth} caps={caps} kern={kern} />
    </Tag>
  );
}
