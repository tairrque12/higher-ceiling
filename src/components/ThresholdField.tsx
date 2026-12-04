import { useEffect, useRef } from "react";
import { clockArmed, clockY, onClock, onClockArm } from "@/brain/story/clock";
import { getGeo } from "@/brain/story/geometry";

type Grain = { stream: number; along: number; offset: number; weight: number; phase: number };

function makeGrains(): Grain[] {
  let seed = 19027;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  return Array.from({ length: 4200 }, (_, i) => ({
    stream: i % 4, along: random(), offset: random() * 2 - 1, weight: random(), phase: random(),
  }));
}

const grains = makeGrains();
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const STEPS = 8;

/** Cached drawings share the site's scroll clock and retain the native scroll position. */
export function ThresholdField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>(".invitation-section");
    const button = section?.querySelector<HTMLElement>(".hero-invitation");
    const context = canvas?.getContext("2d");
    if (!canvas || !section || !button || !context) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frames: HTMLCanvasElement[] = [];
    let focusedFrame: HTMLCanvasElement | null = null;
    let sizeKey = "";
    let inView = false, listening = false, hovered = false, focused = false;
    let stopListen = () => {};
    let frame = 0, intensity = 0, lastTime = 0;
    const still = () => reduced.matches || document.documentElement.classList.contains("rq-paused") || document.documentElement.dataset.tier === "C";

    function renderPlate(progress: number, active: boolean, width: number, height: number, ratio: number, ink: string, warm: string) {
      const plate = document.createElement("canvas");
      plate.width = Math.round(width * ratio); plate.height = Math.round(height * ratio);
      const ctx = plate.getContext("2d");
      if (!ctx) return plate;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const narrow = width < 768;
      const sectionRect = section!.getBoundingClientRect(), buttonRect = button!.getBoundingClientRect();
      const bx = buttonRect.left - sectionRect.left + buttonRect.width / 2;
      const by = buttonRect.top - sectionRect.top + buttonRect.height / 2;
      const edges = [
        { x: -.04, y: .10, bend: -.18, spread: .17 },
        { x: .05, y: .94, bend: .13, spread: .14 },
        { x: 1.03, y: .02, bend: .17, spread: .12 },
        { x: .94, y: 1.03, bend: -.12, spread: .17 },
      ];
      for (const grain of grains) {
        const end = edges[grain.stream]!;
        const t = grain.along, release = ease((progress - grain.phase * .18) / .82);
        const u = .18 + .82 * release, v = t * u, one = 1 - v;
        const controlX = grain.stream < 2 ? -.05 : 1.10;
        const controlY = end.y + end.bend * (1 - t);
        const spread = grain.offset * end.spread * (.18 + v * .82);
        let x = (one * one * (narrow ? .58 : .70) + 2 * one * v * controlX + v * v * end.x) * width;
        let y = (one * one * .10 + 2 * one * v * controlY + v * v * end.y + spread) * height;
        const centerX = (x / width - .5) / (narrow ? .43 : .34);
        const centerY = (y / height - .49) / .37;
        const clearance = ease((Math.hypot(centerX, centerY) - .7) / .65);
        const near = Math.exp(-((x - bx) ** 2 / (width * width * .02) + (y - by) ** 2 / (height * height * .025)));
        if (active) { x += (bx - x) * near * .09; y += (by - y) * near * .09; }
        ctx.globalAlpha = (.22 + grain.weight * .62) * (.55 + release * .45) * clearance;
        ctx.fillStyle = (grain.stream === 3 && grain.weight > .64) || (active && near > .25 && grain.weight > .45) ? warm : ink;
        const radius = grain.weight > .96 ? 1.8 : .65 + grain.weight * .85;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      }
      if (active) {
        ctx.fillStyle = warm; ctx.globalAlpha = .75;
        for (let i = 0; i < 28; i++) {
          const x = buttonRect.left - sectionRect.left + (i / 27) * buttonRect.width;
          const y = buttonRect.bottom - sectionRect.top + 5 + Math.sin(i * 1.7) * 1.4;
          ctx.fillRect(x, y, 1.4, 1.4);
        }
      }
      return plate;
    }

    function prepare() {
      const width = canvas!.clientWidth, height = canvas!.clientHeight;
      if (!width || !height) return;
      const ratio = 1;
      const styles = getComputedStyle(canvas!);
      const ink = styles.getPropertyValue("--ld-ink").trim(), warm = styles.getPropertyValue("--ld-warm").trim();
      const key = `${width}|${height}|${ratio}|${ink}|${warm}`;
      if (sizeKey === key && frames.length) return;
      sizeKey = key;
      canvas!.width = Math.round(width * ratio); canvas!.height = Math.round(height * ratio);
      frames = Array.from({ length: STEPS + 1 }, (_, i) => renderPlate(i / STEPS, false, width, height, ratio, ink, warm));
      focusedFrame = renderPlate(1, true, width, height, ratio, ink, warm);
    }

    function draw(now = performance.now()) {
      frame = 0;
      if (!inView || !frames.length) return;
      const y = clockArmed() ? clockY() : window.scrollY;
      const top = getGeo().invitationTop - y;
      const height = section!.offsetHeight;
      const progress = still() ? 1 : ease((innerHeight - top) / ((innerHeight + height) / 2));
      const fade = still() ? 1 : ease((top + height) / (innerHeight * .48));
      const goal = hovered || focused ? 1 : 0;
      const dt = lastTime ? Math.min(.05, (now - lastTime) / 1000) : .05;
      lastTime = now;
      intensity = still() ? goal : intensity + (goal - intensity) * (1 - Math.exp(-dt * 10));
      if (!still() && Math.abs(intensity - goal) > .01) frame = requestAnimationFrame(draw);
      else intensity = goal;
      section!.style.setProperty("--threshold-arrival", String(progress));
      const index = Math.min(STEPS - 1, Math.floor(progress * STEPS));
      const fraction = progress * STEPS - index;
      context!.setTransform(1, 0, 0, 1, 0, 0);
      context!.clearRect(0, 0, canvas!.width, canvas!.height);
      context!.globalAlpha = fade * (1 - fraction);
      context!.drawImage(frames[index]!, 0, 0);
      context!.globalAlpha = fade * fraction;
      context!.drawImage(frames[index + 1]!, 0, 0);
      if (focusedFrame && intensity > .01) {
        context!.globalAlpha = fade * intensity * progress;
        context!.drawImage(focusedFrame, 0, 0);
      }
      context!.globalAlpha = 1;
    }
    const schedule = () => { if (!frame && inView) frame = requestAnimationFrame(draw); };
    function unlisten() { stopListen(); stopListen = () => {}; listening = false; }
    function listen() {
      if (listening || still() || !inView) return;
      listening = true;
      if (clockArmed()) stopListen = onClock(schedule);
      else {
        window.addEventListener("scroll", schedule, { passive: true });
        stopListen = () => window.removeEventListener("scroll", schedule);
      }
    }
    function sync() {
      unlisten();
      if (inView) { prepare(); listen(); schedule(); }
    }
    const io = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      if (inView) sync();
      else {
        unlisten(); cancelAnimationFrame(frame); frame = 0; lastTime = 0;
        frames = []; focusedFrame = null; sizeKey = "";
      }
    }, { rootMargin: "50% 0px" });
    const resize = new ResizeObserver(() => { sizeKey = ""; if (inView) { prepare(); schedule(); } });
    const theme = new MutationObserver(sync);
    const offArm = onClockArm(sync);
    const enter = () => { hovered = true; schedule(); }, leave = () => { hovered = false; schedule(); };
    const focusIn = () => { focused = true; schedule(); }, focusOut = () => { focused = false; schedule(); };
    button.addEventListener("pointerenter", enter); button.addEventListener("pointerleave", leave);
    button.addEventListener("focus", focusIn); button.addEventListener("blur", focusOut);
    reduced.addEventListener("change", sync);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-tier"] });
    resize.observe(section); io.observe(section);
    return () => {
      io.disconnect(); resize.disconnect(); theme.disconnect(); offArm(); unlisten(); cancelAnimationFrame(frame);
      button.removeEventListener("pointerenter", enter); button.removeEventListener("pointerleave", leave);
      button.removeEventListener("focus", focusIn); button.removeEventListener("blur", focusOut);
      reduced.removeEventListener("change", sync); section.style.removeProperty("--threshold-arrival");
    };
  }, []);
  return <canvas ref={canvasRef} className="threshold-field" aria-hidden="true" />;
}
