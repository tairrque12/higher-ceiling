import { useEffect, useRef, useSyncExternalStore } from "react";
import { copy } from "@/copy";
import { selectedPathway, setSelectedPathway, subscribePathway } from "@/brain/selection";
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

/** Poster first. The WebGL chunk loads after window load and an idle callback. */
export function LandingStage() {
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const selected = useSyncExternalStore(subscribePathway, selectedPathway, () => -1);

  useEffect(() => {
    const root = document.documentElement;
    let handle: StageHandle | null = null;
    let stopStory: (() => void) | null = null;
    let cancelled = false;
    let idleId = 0;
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
            labels: { enter: "See", names: copy.pathways.items.map((item) => item.name) },
            capture: posterMode() !== null || new URLSearchParams(location.search).has("capture"),
            poster: posterMode(),
            onStatus: () => {},
            onLive: () => {
              root.classList.add("rq-gl-on");
            },
            onEnter: (region) => {
              if (region < 0 || region > 3) return;
              setSelectedPathway(region);
              document.getElementById(`path-${copy.pathways.items[region].id}`)?.focus();
            },
          }),
        )
        .then(async (next) => {
          if (cancelled) {
            next.dispose();
            return;
          }
          handle = next;
          if (posterMode() || !layer.current) return;
          const [{ startStory }, { mountLabels }] = await Promise.all([
            import("@/brain/story/timeline"),
            import("@/brain/story/labels"),
          ]);
          if (cancelled) return;
          const stopLabels = mountLabels(layer.current, next);
          const stop = startStory(next);
          stopStory = () => {
            stop();
            stopLabels();
          };
        })
        .catch(() => {
          root.dataset.tier = "C";
        });
    };

    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        usedIdle = true;
        idleId = window.requestIdleCallback(start, { timeout: 1200 });
      } else {
        idleId = window.setTimeout(start, 200);
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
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
      <div ref={layer} className="ld-labels" aria-hidden="true">
        {copy.pathways.items.map((item, index) => (
          <div key={item.id} className={`ld-lbl ld-lbl-region${selected === index ? " is-lit" : ""}`} data-region={index}>
            <b>{item.name}</b>
          </div>
        ))}
      </div>
      <div ref={cursor} className="ld-cursor" aria-hidden="true">
        <div className="ld-ring">
          <span ref={label}>See</span>
        </div>
      </div>
      <div ref={tip} className="ld-tip" aria-hidden="true" hidden>
        {copy.pathways.items.map((item, index) => (
          <div key={item.id} data-for={index}>
            <b>{item.name}</b>
            <span className="ld-tip-meta">{item.hint}</span>
          </div>
        ))}
      </div>
    </>
  );
}
