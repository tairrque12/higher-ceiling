export type Tier = "A" | "B" | "C";

export type TierSignals = {
  reducedMotion: boolean;
  saveData: boolean;
  deviceMemory?: number;
  webgl2: boolean;
  coarsePointer: boolean;
  width: number;
  cores?: number;
  override?: string | null;
};

export const MOBILE_MAX = 767.98;
export const MOTION_KEY = "hc-motion";
export const THEME_KEY = "hc-theme";
export const DPR_CAP: Record<Exclude<Tier, "C">, number> = { A: 2, B: 1.5 };

export function decideTier(s: TierSignals): Tier {
  const forced = s.override?.toUpperCase();
  if (forced === "A" || forced === "B" || forced === "C") return forced;
  if (s.reducedMotion || s.saveData || (s.deviceMemory ?? 8) < 4 || !s.webgl2) return "C";
  if (s.coarsePointer || s.width <= MOBILE_MAX || (s.cores ?? 8) < 6) return "B";
  return "A";
}

export function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
