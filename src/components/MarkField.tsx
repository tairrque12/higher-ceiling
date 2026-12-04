import { useEffect, useRef } from "react";

export function MarkField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.classList.contains("hc-reduce")) return;
    if (document.documentElement.classList.contains("is-live")) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let queued = false;
    let running = true;
    let tx = 0.68;
    let ty = 0.46;
    let x = tx;
    let y = ty;
    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      tx = (event.clientX - box.left) / box.width;
      ty = (event.clientY - box.top) / box.height;
      if (running && !queued) {
        queued = true;
        frame = requestAnimationFrame(draw);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = () => {
      queued = false;
      if (!running) return;
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(box.width * ratio));
      const height = Math.max(1, Math.round(box.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      const settled = Math.abs(tx - x) < 0.002 && Math.abs(ty - y) < 0.002;
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#344eaa";
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#11151d";
      context.clearRect(0, 0, width, height);
      context.save();
      context.translate(x * width, y * height);
      const size = Math.min(width, height) * 0.42;
      context.strokeStyle = accent;
      context.lineWidth = Math.max(1.5, ratio);
      context.strokeRect(-size / 2, -size / 2, size, size * 0.72);
      context.beginPath();
      context.moveTo(-size * 0.08, 0);
      context.lineTo(size * 0.46, 0);
      context.stroke();
      context.strokeStyle = ink;
      context.globalAlpha = 0.55;
      context.strokeRect(-size * 0.62, -size * 0.4, size * 0.34, size * 0.28);
      context.restore();
      if (!settled) {
        queued = true;
        frame = requestAnimationFrame(draw);
      }
    };
    queued = true;
    frame = requestAnimationFrame(draw);
    const watch = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      if (running) frame = requestAnimationFrame(draw);
    });
    watch.observe(canvas);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="mark-field" aria-hidden="true" />;
}
