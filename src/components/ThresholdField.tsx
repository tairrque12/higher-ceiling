import { useEffect, useRef } from "react";

/** Two streams of grains converge around the invitation as it enters view. */
export function ThresholdField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>(".invitation-section");
    const context = canvas?.getContext("2d");
    if (!canvas || !section || !context) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const draw = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      const targetWidth = Math.round(width * ratio), targetHeight = Math.round(height * ratio);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth; canvas.height = targetHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const styles = getComputedStyle(canvas);
      const ink = styles.getPropertyValue("--ld-ink").trim();
      const warm = styles.getPropertyValue("--ld-warm").trim();
      const still = reduced.matches || document.documentElement.classList.contains("rq-paused");
      const progress = still ? 1 : Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight * 1.05)));
      const narrow = width < 768;
      const centerY = height * .48;
      const rx = width * (narrow ? .48 : .43);
      const ry = Math.min(height * .41, width * (narrow ? .69 : .3));
      for (let i = 0; i < 2100; i++) {
        const angle = i * 2.3999632297;
        const seed = (Math.sin(i * 91.17) * 43758.5453) % 1;
        const random = Math.abs(seed);
        const band = .73 + .30 * random;
        const theta = angle + .18 * (1 - progress) * (i % 2 ? 1 : -1);
        const x = width * .5 + Math.cos(theta) * rx * band;
        const y = centerY + Math.sin(theta) * ry * band;
        // Leave the central reading area free of ink throughout the transition.
        const nx = Math.abs((x - width * .5) / width);
        const ny = Math.abs((y - centerY) / height);
        if (nx < (narrow ? .30 : .28) && ny < .29) continue;
        const focal = Math.max(0, 1 - Math.abs(Math.sin(theta) + .72) * 2);
        context.globalAlpha = (.12 + random * .38 + focal * .16) * (.55 + .45 * progress);
        context.fillStyle = focal > .45 && i % 4 === 0 ? warm : ink;
        const size = i % 31 === 0 ? 1.8 : .55 + random * .8;
        context.beginPath(); context.arc(x, y, size, 0, Math.PI * 2); context.fill();
      }
      context.globalAlpha = 1;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const resize = new ResizeObserver(schedule);
    const theme = new MutationObserver(schedule);
    resize.observe(section);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    schedule();
    return () => {
      resize.disconnect(); theme.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  return <canvas ref={canvasRef} className="threshold-field" aria-hidden="true" />;
}
