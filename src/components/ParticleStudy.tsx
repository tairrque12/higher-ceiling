import { useEffect, useRef } from "react";
import { discoveryVisual, studyPlate } from "@/brain/discovery";
import { grainsFor, grainTravel, type Study } from "@/brain/engraving";

export function ParticleStudy({ stage }: { stage: Study }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let points: ReturnType<typeof grainsFor> | undefined;
    let last = "";
    const draw = () => {
      const root = document.documentElement;
      const live = root.hasAttribute("data-mind-live");
      const state = discoveryVisual();
      const caption = canvas.closest<HTMLElement>(".mind-caption");
      const raw = caption?.style.getPropertyValue("--cap-o") ?? "";
      const capO = raw === "" ? (live ? 0 : 1) : Number(raw);
      if (live && !(capO > 0)) {
        last = "";
        return;
      }
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const level = state.levels[stage] ?? 0;
      const quant = live ? Math.round(level * 60) : 1;
      const p = live ? studyPlate(level) : 1;
      const dark = root.classList.contains("dark");
      const key = [width, height, ratio, quant, dark].join("/");
      if (key === last) return;
      last = key;
      points ??= grainsFor(stage);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const css = getComputedStyle(canvas);
      const ink = css.getPropertyValue("--ld-ink"),
        warm = css.getPropertyValue("--ld-warm");
      const sx = width / (stage === 0 ? 2.75 : 2.85);
      const sy = Math.min(sx, height / 1.46);
      const cx = width * (stage === 0 ? 0.56 : 0.5),
        cy = height * (stage === 2 ? 0.49 : 0.51);
      const dotScale = Math.max(0.62, Math.min(1.65, width / 360));
      let usingWarmInk = false;
      ctx.fillStyle = ink;
      for (const g of points) {
        const k = grainTravel(p, g.birth);
        const x = g.fromX + (g.x - g.fromX) * k,
          y = g.fromY + (g.y - g.fromY) * k;
        const pulse = Math.max(0, 1 - Math.abs(g.phase - p * 1.2) * 4);
        ctx.globalAlpha = (0.055 + 0.72 * k) * g.weight + pulse * 0.1;
        const warmFibre = stage === 2 && g.lift > 0.42;
        if (usingWarmInk !== warmFibre) {
          ctx.fillStyle = warmFibre ? warm : ink;
          usingWarmInk = warmFibre;
        }
        const r = dotScale * (0.57 + 0.83 * g.weight + 0.25 * pulse);
        ctx.fillRect(cx + x * sx, cy - y * sy, r, r);
      }
      ctx.globalAlpha = 1;
      canvas.toggleAttribute("data-painted", true);
    };
    const resize = new ResizeObserver(draw);
    const theme = new MutationObserver(draw);
    resize.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-mind-live"] });
    document.addEventListener("hc-discovery", draw);
    draw();
    return () => {
      resize.disconnect();
      theme.disconnect();
      document.removeEventListener("hc-discovery", draw);
    };
  }, [stage]);
  return <canvas className="particle-study" data-study={stage} ref={ref} aria-hidden="true" />;
}
