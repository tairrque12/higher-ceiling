import { useEffect, useRef } from "react";
import { copy } from "../copy";
import type { StageHandle } from "../landing/gl/mount";
import { poseFromProgress, progressFromRect } from "../landing/pose";
import { decideTier, hasWebGL2 } from "../landing/tier";
import { POSTER_DOTS } from "./poster";

export function BrainMoment() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const params = new URLSearchParams(location.search);
    const tier = decideTier({
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches || params.get("motion") === "reduce",
      saveData: Boolean(nav.connection?.saveData),
      deviceMemory: nav.deviceMemory,
      webgl2: hasWebGL2(),
      coarsePointer: matchMedia("(pointer: coarse)").matches,
      width: window.innerWidth,
      cores: navigator.hardwareConcurrency,
      override: params.get("tier"),
    });
    root.dataset.tier = tier;
    if (tier === "C") return;

    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let handle: StageHandle | null = null;
    let cancelled = false;
    let idle = 0;
    const capture = params.has("capture");

    const apply = () => {
      if (!handle) return;
      const progress = capture ? 0 : progressFromRect(section.getBoundingClientRect(), window.innerHeight);
      handle.control.value = true;
      Object.assign(handle.story, poseFromProgress(progress));
      section.style.setProperty("--mark", handle.story.mark.toFixed(3));
    };

    const start = () => {
      void import("../landing/gl/mount")
        .then(({ mountStage }) => {
          if (cancelled) return null;
          return mountStage({
            canvas,
            tier,
            capture,
            onLive: () => {
              root.classList.add("hc-gl-on");
              apply();
            },
          });
        })
        .then((next) => {
          if (!next) return;
          if (cancelled) {
            next.dispose();
            return;
          }
          handle = next;
          apply();
        })
        .catch(() => {
          root.dataset.tier = "C";
          root.classList.remove("hc-gl-on");
        });
    };

    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(start, { timeout: 1200 });
      else idle = window.setTimeout(start, 200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        apply();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
      handle?.dispose();
      root.classList.remove("hc-gl-on");
    };
  }, []);

  return (
    <section ref={sectionRef} className="moment" style={{ ["--mark" as string]: 0 }} aria-labelledby="moment-title">
      <div className="wrap moment-inner">
        <p className="kicker">{copy.moment.eyebrow}</p>
        <div className="stage">
          <svg className="poster" viewBox="0 0 400 460" aria-hidden="true">
            {POSTER_DOTS.map((dot, index) => (
              <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} />
            ))}
          </svg>
          <canvas ref={canvasRef} className="gl" />
        </div>
        <h2 id="moment-title" className="moment-title">
          {copy.moment.title}
        </h2>
        <p className="moment-mark">{copy.moment.mark}</p>
        <p className="sr-only">{copy.moment.note}</p>
      </div>
    </section>
  );
}
