// Device tiers (spec §9).
//   A: desktop, fine pointer, ≥6 cores, WebGL2, not saveData.
//   B: coarse pointer, <768px or <6 cores; WebGL2; deviceMemory ≥ 4.
//   C: no WebGL2, deviceMemory < 4, saveData or prefers-reduced-motion → poster + HTML only.

export type Tier = "A" | "B" | "C";

export type TierSignals = {
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.deviceMemory; undefined in Safari and Firefox, treated as 8. */
  deviceMemory?: number;
  webgl2: boolean;
  coarsePointer: boolean;
  width: number;
  /** navigator.hardwareConcurrency; undefined treated as 8. */
  cores?: number;
  /** ?tier= query override, for QA and capture. */
  override?: string | null;
};

export const MOBILE_MAX = 767.98;

export function decideTier(s: TierSignals): Tier {
  const forced = s.override?.toUpperCase();
  if (forced === "A" || forced === "B" || forced === "C") return forced;
  if (s.reducedMotion || s.saveData || (s.deviceMemory ?? 8) < 4 || !s.webgl2) return "C";
  if (s.coarsePointer || s.width <= MOBILE_MAX || (s.cores ?? 8) < 6) return "B";
  return "A";
}

export const DPR_CAP: Record<Exclude<Tier, "C">, number> = { A: 2, B: 1.5 };

export const MOTION_KEY = "rq-motion";

/**
 * Runs before first paint: marks motion-paused and the cheap Tier C signals on <html>, so the
 * poster and HTML render in their final state. The WebGL2 probe waits until after load.
 */
export const PREPAINT_SCRIPT = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search),r=matchMedia("(prefers-reduced-motion: reduce)").matches||q.get("motion")==="reduce",c=navigator.connection,s=!!(c&&c.saveData),m=navigator.deviceMemory||8,t=(q.get("tier")||"").toUpperCase(),p=r;try{p=p||localStorage.getItem("${MOTION_KEY}")==="off"}catch(e){}d.classList.toggle("rq-paused",p);d.dataset.tier=/^[ABC]$/.test(t)?t:(r||s||m<4)?"C":"pending";}catch(e){}})();`;
