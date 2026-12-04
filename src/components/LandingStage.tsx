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
  const cursor = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let handle: StageHandle | null = null;
    let stopStory: (() => void) | null = null;
    let cancelled = false;
    let idleId = 0;
    let holdId = 0;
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
          const {startStory}=await import("@/brain/story/timeline");
          if(!cancelled) stopStory=startStory(next);
        })
        .catch(() => {
          root.dataset.tier = "C";
        });
    };

    const schedule = () => {
      const narrow = window.innerWidth <= 768;
      const go = () => {
        holdId = 0;
        if (cancelled) return;
        if (typeof window.requestIdleCallback === "function") {
          usedIdle = true;
          idleId = window.requestIdleCallback(start, { timeout: narrow ? 1200 : 1500 });
        } else {
          usedIdle = false;
          idleId = window.setTimeout(start, narrow ? 1200 : 200);
        }
      };
      // Phones wait 800ms after load, then an idle callback. Desktop keeps the
      // existing idle timeout and does not take the hold-off.
      if (narrow) holdId = window.setTimeout(go, 800);
      else go();
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      window.clearTimeout(holdId);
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
