import { useEffect, useRef } from "react";
import type { Role } from "./roles";

export function ParticleField({ role, chapter, complete }: { role: Role | null; chapter: number; complete: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const draw = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const style = getComputedStyle(canvas);
      const blue = style.getPropertyValue("--ld-ink").trim();
      const warm = style.getPropertyValue("--ld-warm").trim();
      const cx = width * .5, cy = height * .5, size = Math.min(width * .39, height * .4);
      const count = 1900;
      const phase = role === "family" ? 1 : role === "mentor" ? 2 : role === "host" ? 3 : role === "supporter" ? 4 : 0;
      for (let i = 0; i < count; i++) {
        const t = i * 2.399963, r = Math.sqrt((i + .5) / count), wave = Math.sin(i * 8.13);
        let x = Math.cos(t) * r, y = Math.sin(t) * r * .68;
        if (phase === 1) x += (x < 0 ? -.24 : .24) * (1 - r * .5);
        if (phase === 2) y += .2 * Math.sin(x * 4);
        if (phase === 3) { x *= 1.18; y += x * .2; }
        if (phase === 4) { x += .12 * Math.sin(y * 12); y += .1 * Math.cos(x * 11); }
        const focus = Math.max(0, 1 - Math.hypot(x - .16, y + .12));
        x *= 1 - chapter * .045 * focus; y *= 1 - chapter * .08 * focus;
        const alpha = .24 + .52 * (1 - r) + .15 * (wave + 1) / 2;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = (complete || chapter > 0) && focus > .65 && i % 3 === 0 ? warm : blue;
        const radius = i % 41 === 0 ? 2 : .7 + (i % 4) * .2;
        ctx.beginPath(); ctx.arc(cx + x * size, cy + y * size, radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const observer = new ResizeObserver(draw);
    const theme = new MutationObserver(draw);
    observer.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    draw();
    return () => { observer.disconnect(); theme.disconnect(); };
  }, [role, chapter, complete]);
  return <canvas ref={ref} className="join-field-art" aria-hidden="true" />;
}
