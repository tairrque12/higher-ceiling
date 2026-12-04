import { useEffect, useRef } from "react";
import { clockArmed, clockY, onClock, onClockArm } from "@/brain/story/clock";
import { getGeo } from "@/brain/story/geometry";

/** Grains are drawn once. Scroll only changes a transform and an opacity. */
export function ThresholdField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>(".invitation-section");
    const context = canvas?.getContext("2d");
    if (!canvas || !section || !context) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let sizeKey = "";
    let colorKey = "";
    let listening = false;
    let inView = false;
    let stopListen = () => {};

    const still = () =>
      reduced.matches ||
      document.documentElement.classList.contains("rq-paused") ||
      document.documentElement.dataset.tier === "C";

    const paint = (forceColor = false) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      const nextSize = `${width}|${height}|${ratio}`;
      if (nextSize === sizeKey && !forceColor && colorKey) return;
      const styles = getComputedStyle(canvas);
      const ink = styles.getPropertyValue("--ld-ink").trim();
      const warm = styles.getPropertyValue("--ld-warm").trim();
      const nextColor = `${ink}|${warm}`;
      if (nextSize === sizeKey && nextColor === colorKey) return;
      sizeKey = nextSize;
      colorKey = nextColor;
      const targetWidth = Math.round(width * ratio);
      const targetHeight = Math.round(height * ratio);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const narrow = width < 768;
      const centerY = height * 0.48;
      const rx = width * (narrow ? 0.48 : 0.43);
      const ry = Math.min(height * 0.41, width * (narrow ? 0.69 : 0.3));
      for (let i = 0; i < 2100; i++) {
        const angle = i * 2.3999632297;
        const random = Math.abs((Math.sin(i * 91.17) * 43758.5453) % 1);
        const band = 0.73 + 0.3 * random;
        const x = width * 0.5 + Math.cos(angle) * rx * band;
        const y = centerY + Math.sin(angle) * ry * band;
        const nx = Math.abs((x - width * 0.5) / width);
        const ny = Math.abs((y - centerY) / height);
        if (nx < (narrow ? 0.3 : 0.28) && ny < 0.29) continue;
        const focal = Math.max(0, 1 - Math.abs(Math.sin(angle) + 0.72) * 2);
        context.globalAlpha = 0.12 + random * 0.38 + focal * 0.16;
        context.fillStyle = focal > 0.45 && i % 4 === 0 ? warm : ink;
        const size = i % 31 === 0 ? 1.8 : 0.55 + random * 0.8;
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const apply = (progress: number) => {
      const rest = progress >= 0.999;
      const next = rest ? "1" : progress.toFixed(4);
      if (canvas.style.getPropertyValue("--thr-p") !== next) canvas.style.setProperty("--thr-p", next);
      if (canvas.hasAttribute("data-rest") !== rest) canvas.toggleAttribute("data-rest", rest);
    };

    const tick = () => {
      if (still()) {
        apply(1);
        return;
      }
      const y = clockArmed() ? clockY() : window.scrollY;
      const top = getGeo().invitationTop - y;
      const progress = Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight * 1.05)));
      apply(progress);
    };

    const unlisten = () => {
      stopListen();
      stopListen = () => {};
      listening = false;
      canvas.style.willChange = "";
    };

    const listen = () => {
      if (listening || still()) return;
      listening = true;
      canvas.style.willChange = "transform, opacity";
      if (clockArmed()) {
        const off = onClock(tick);
        stopListen = () => off();
      } else {
        window.addEventListener("scroll", tick, { passive: true });
        stopListen = () => window.removeEventListener("scroll", tick);
      }
      tick();
    };

    const syncMotion = () => {
      if (still() || !inView) {
        unlisten();
        if (still()) apply(1);
        return;
      }
      unlisten();
      listen();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        if (inView && !still()) listen();
        else unlisten();
        if (still()) apply(1);
      },
      { rootMargin: "50% 0px" },
    );
    const resize = new ResizeObserver(() => {
      paint();
      tick();
    });
    const theme = new MutationObserver(() => {
      paint(true);
      syncMotion();
    });
    const onReduced = () => syncMotion();
    const offArm = onClockArm(() => {
      if (!listening && !still()) return;
      syncMotion();
    });
    resize.observe(section);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    reduced.addEventListener("change", onReduced);
    paint();
    io.observe(section);
    if (still()) apply(1);
    return () => {
      io.disconnect();
      resize.disconnect();
      theme.disconnect();
      offArm();
      unlisten();
      reduced.removeEventListener("change", onReduced);
    };
  }, []);
  return <canvas ref={canvasRef} className="threshold-field" aria-hidden="true" />;
}
