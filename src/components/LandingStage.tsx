import { useEffect, useRef } from "react";
import { copy } from "@/copy";
import { setSelectedPathway, selectedPathway } from "@/brain/selection";
import { decideTier, type Tier } from "@/brain/tier";
import type { StageHandle } from "@/brain/gl/mount";

function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function finalTier(): Tier {
  const root = document.documentElement;
  const provisional = root.dataset.tier;
  if (provisional === "A" || provisional === "B" || provisional === "C") return provisional;
  const q = new URLSearchParams(location.search);
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return decideTier({
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches || q.get("motion") === "reduce",
    saveData: Boolean(nav.connection?.saveData),
    deviceMemory: nav.deviceMemory,
    webgl2: hasWebGL2(),
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    width: window.innerWidth,
    cores: nav.hardwareConcurrency,
  });
}

function posterMode(): "d" | "m" | null {
  const value = new URLSearchParams(location.search).get("poster");
  return value === "d" || value === "m" ? value : null;
}

/** Poster first. The WebGL chunk loads after window load, and later on a phone. */
export function LandingStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const net = useRef<SVGSVGElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let handle: StageHandle | null = null;
    let stopStory: (() => void) | null = null;
    let cancelled = false;
    let idleId = 0;
    let delayId = 0;
    let usedIdle = false;

    const start = () => {
      if (posterMode()) root.classList.add("rq-poster-cap");
      const tier = finalTier();
      root.dataset.tier = tier;
      if (tier === "C" || cancelled || !canvas.current || !cursor.current || !label.current || !tip.current) return;
      import("@/brain/gl/mount")
        .then(({ mountStage }) =>
          mountStage({
            canvas: canvas.current!,
            tier,
            cursor: cursor.current!,
            cursorLabel: label.current!,
            tip: tip.current!,
            labels: { enter: "See", names: copy.exposure.items.map((item) => item.name) },
            capture: posterMode() !== null || new URLSearchParams(location.search).has("capture"),
            poster: posterMode(),
            onStatus: () => {},
            onLive: () => {
              root.classList.add("rq-gl-on");
            },
            onEnter: (region) => {
              if (region < 0 || region > 3) return;
              setSelectedPathway(selectedPathway() === region ? -1 : region);
              const button = document.getElementById(`exposure-${copy.exposure.items[region].id}`);
              button?.focus({ preventScroll: true });
            },
          }),
        )
        .then(async (next) => {
          if (cancelled) {
            next.dispose();
            return;
          }
          handle = next;
          if (posterMode()) return;
          const [{ startStory }, spikes] = await Promise.all([
            import("@/brain/story/timeline"),
            net.current ? import("@/brain/story/spikes") : Promise.resolve(null),
          ]);
          if (cancelled) return;
          const stop = startStory(next);
          const stopNet = net.current && spikes ? spikes.mountSpikes(net.current, next) : () => {};
          stopStory = () => {
            stop();
            stopNet();
          };
        })
        .catch(() => {
          root.dataset.tier = "C";
        });
    };

    let woke = false;
    const wake = () => {
      if (woke || cancelled) return;
      woke = true;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointerdown", wake);
      start();
    };
    const schedule = () => {
      const narrow = window.innerWidth <= 768;
      if (!narrow) {
        if (typeof window.requestIdleCallback === "function") {
          usedIdle = true;
          idleId = window.requestIdleCallback(start, { timeout: 1500 });
        } else {
          idleId = window.setTimeout(start, 200);
        }
        return;
      }
      // Poster is the first paint. Compiling WebGL on a phone waits for a scroll
      // or a long quiet gap, so it does not land in the opening main-thread window.
      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("pointerdown", wake, { passive: true });
      delayId = window.setTimeout(wake, 12000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointerdown", wake);
      window.clearTimeout(delayId);
      if (usedIdle) window.cancelIdleCallback?.(idleId);
      else window.clearTimeout(idleId);
      stopStory?.();
      handle?.dispose();
      root.classList.remove("rq-gl-on");
    };
  }, []);

  return (
    <>
      <div className="ld-stage" aria-hidden="true">
        <div className="ld-poster" />
        <canvas ref={canvas} className="ld-canvas" />
        <svg ref={net} className="ld-net" />
      </div>
      <div ref={cursor} className="ld-cursor" aria-hidden="true">
        <div className="ld-ring">
          <span ref={label}>See</span>
        </div>
      </div>
      <div ref={tip} className="ld-tip" aria-hidden="true" hidden>
        {copy.exposure.items.map((item, index) => (
          <div key={item.id} data-for={index}>
            <b>{item.name}</b>
            <span className="ld-tip-meta">{item.line}</span>
          </div>
        ))}
      </div>
    </>
  );
}
