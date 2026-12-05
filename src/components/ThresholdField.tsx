import { useEffect, useRef } from "react";
import { getGeo } from "@/brain/story/geometry";
import { mountDesktopHandoff } from "./handoff";

type Grain = { stream: number; along: number; offset: number; weight: number; phase: number };

function makeGrains(): Grain[] {
  let seed = 19027;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  return Array.from({ length: 3000 }, (_, i) => ({
    stream: i % 4, along: random(), offset: random() * 2 - 1, weight: random(), phase: random(),
  }));
}

const grains = makeGrains();
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const edges = [
  { x: -.04, y: .10, bend: -.18, spread: .17 },
  { x: .05, y: .94, bend: .13, spread: .14 },
  { x: 1.03, y: .02, bend: .17, spread: .12 },
  { x: .94, y: 1.03, bend: -.12, spread: .17 },
];

const STACKED_QUERY = "(max-width: 767.98px), (max-aspect-ratio: 21/20)";

/**
 * Phone and other stacked viewports keep the field from main, unchanged.
 * Desktop runs the handoff. Crossing the breakpoint tears one down and mounts the other.
 */
function mountPhoneField(canvas: HTMLCanvasElement): () => void {
  const section = canvas.closest<HTMLElement>(".invitation-section");
  const button = section?.querySelector<HTMLElement>(".hero-invitation");
  const context = canvas.getContext("2d");
  if (!section || !button || !context) return () => {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false, hovered = false, focused = false, frame = 0;
  let lastPaint = 0, elapsed = 0, intensity = 0;
  let width = 0, height = 0, buttonX = 0, buttonY = 0, buttonLeft = 0, buttonBottom = 0, buttonWidth = 0;
  let ink = "", warm = "";
  const still = () => reduced.matches || document.documentElement.classList.contains("rq-paused") || document.documentElement.dataset.tier === "C";

  function measure() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
      canvas.width = Math.round(width); canvas.height = Math.round(height);
    }
    const sectionRect = section!.getBoundingClientRect(), buttonRect = button!.getBoundingClientRect();
    buttonLeft = buttonRect.left - sectionRect.left;
    buttonBottom = buttonRect.bottom - sectionRect.top;
    buttonWidth = buttonRect.width;
    buttonX = buttonLeft + buttonRect.width / 2;
    buttonY = buttonRect.top - sectionRect.top + buttonRect.height / 2;
    const css = getComputedStyle(canvas);
    ink = css.getPropertyValue("--ld-ink").trim();
    warm = css.getPropertyValue("--ld-warm").trim();
  }

  function draw(now: number) {
    frame = 0;
    if (!inView || document.hidden || !width || !height) return;
    const paused = still();
    const dt = lastPaint ? Math.min(.1, (now - lastPaint) / 1000) : 0;
    // Limit decorative drawing to 30 fps. Scrolling and the CTA stay native.
    if (!paused && lastPaint && now - lastPaint < 32) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastPaint = now;
    if (!paused) elapsed += dt;
    const top = getGeo().invitationTop - window.scrollY;
    const start = innerHeight * .92;
    const centered = (innerHeight - height) / 2;
    const progress = paused ? 1 : ease((start - top) / Math.max(1, start - centered));
    const fade = paused ? 1 : ease((top + height) / (innerHeight * .48));
    const goal = hovered || focused ? 1 : 0;
    intensity = paused ? goal : intensity + (goal - intensity) * (1 - Math.exp(-dt * 8));
    section!.style.setProperty("--threshold-arrival", String(progress));
    context!.setTransform(1, 0, 0, 1, 0, 0);
    context!.clearRect(0, 0, canvas.width, canvas.height);
    const narrow = width < 768;
    for (const grain of grains) {
      const end = edges[grain.stream]!;
      const release = ease((progress - grain.phase * .13) / .87);
      // The scroll opens each strand. At rest, a slow phase wave carries
      // particles along that same strand without introducing random jitter.
      const wave = paused ? 0 : Math.sin(elapsed * .52 + grain.along * 7 + grain.stream * 1.3);
      const along = clamp(grain.along + wave * .065 * progress);
      const travel = .10 + .90 * release;
      const v = along * travel, one = 1 - v;
      const controlX = grain.stream < 2 ? -.05 : 1.10;
      const controlY = end.y + end.bend * (1 - along);
      const spread = grain.offset * end.spread * (.18 + v * .82);
      let x = (one * one * (narrow ? .58 : .70) + 2 * one * v * controlX + v * v * end.x) * width;
      let y = (one * one * .10 + 2 * one * v * controlY + v * v * end.y + spread) * height;
      const centerX = (x / width - .5) / (narrow ? .43 : .34);
      const centerY = (y / height - .49) / .37;
      const clearance = ease((Math.hypot(centerX, centerY) - .7) / .65);
      const near = Math.exp(-((x - buttonX) ** 2 / (width * width * .02) + (y - buttonY) ** 2 / (height * height * .025)));
      x += (buttonX - x) * near * intensity * .12;
      y += (buttonY - y) * near * intensity * .12;
      context!.globalAlpha = (.32 + grain.weight * .65) * (.55 + release * .45) * fade * clearance;
      context!.fillStyle = (grain.stream === 3 && grain.weight > .64) || (intensity > .1 && near > .25 && grain.weight > .45) ? warm : ink;
      const size = grain.weight > .96 ? 2.1 : 1 + grain.weight;
      context!.fillRect(x, y, size, size);
    }
    if (intensity > .01) {
      context!.fillStyle = warm; context!.globalAlpha = intensity * .75 * fade;
      for (let i = 0; i < 28; i++) {
        const x = buttonLeft + (i / 27) * buttonWidth;
        const y = buttonBottom + 5 + Math.sin(i * 1.7) * 1.4;
        context!.fillRect(x, y, 1.4, 1.4);
      }
    }
    context!.globalAlpha = 1;
    if (!paused) frame = requestAnimationFrame(draw);
  }
  function schedule() {
    if (!frame && inView && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; lastPaint = 0;
    measure(); schedule();
  }
  const io = new IntersectionObserver(([entry]) => {
    inView = Boolean(entry?.isIntersecting);
    if (inView) sync();
    else { cancelAnimationFrame(frame); frame = 0; lastPaint = 0; }
  });
  const resize = new ResizeObserver(sync);
  const theme = new MutationObserver(sync);
  const enter = () => { hovered = true; schedule(); }, leave = () => { hovered = false; schedule(); };
  const focusIn = () => { focused = true; schedule(); }, focusOut = () => { focused = false; schedule(); };
  button.addEventListener("pointerenter", enter); button.addEventListener("pointerleave", leave);
  button.addEventListener("focus", focusIn); button.addEventListener("blur", focusOut);
  window.addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-tier"] });
  resize.observe(section); io.observe(section);
  return () => {
    io.disconnect(); resize.disconnect(); theme.disconnect(); cancelAnimationFrame(frame);
    button.removeEventListener("pointerenter", enter); button.removeEventListener("pointerleave", leave);
    button.removeEventListener("focus", focusIn); button.removeEventListener("blur", focusOut);
    window.removeEventListener("scroll", schedule); document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync); section.style.removeProperty("--threshold-arrival");
  };
}

/** The invitation has its own bounded clock; its movement follows native scrolling. */
export function ThresholdField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stackedMq = matchMedia(STACKED_QUERY);
    let stop = () => {};
    const mount = () => {
      stop();
      stop = stackedMq.matches ? mountPhoneField(canvas) : mountDesktopHandoff(canvas);
    };
    mount();
    stackedMq.addEventListener("change", mount);
    return () => {
      stackedMq.removeEventListener("change", mount);
      stop();
    };
  }, []);
  return <canvas ref={canvasRef} className="threshold-field" aria-hidden="true" />;
}
