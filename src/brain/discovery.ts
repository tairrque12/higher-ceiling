export const DISCOVERY_BEATS = [
  {
    title: "See The Work",
    signal: "A new possibility",
  },
  {
    title: "Shadow The Work",
    signal: "A clearer picture",
  },
  {
    title: "Try The Work",
    signal: "A strength begins to emerge",
  },
] as const;

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function ease(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

// The opening occupies half a beat. Each drawing then gets room to form
// and hold. No scroll capture, timers or direction-dependent history.
export function discoveryAt(position: number, still = false) {
  const time = clamp(position) * 4.5 - 0.5;
  const beat = Math.max(-1, Math.min(3, Math.floor(time + 1e-8)));
  const progress = (index: number) => (still ? Number(beat >= index) : ease((time - index + 0.03) / 0.68));
  const levels: [number, number, number, number] = [progress(0), progress(1), progress(2), 0];
  return { beat, levels, growth: progress(3) };
}

// The caption switches on at the beat boundary, while `level` is still near
// zero. Lead the marginal plate so it is already readable, then let the
// remaining grains travel through the hold. A settled or paused level stays put.
export function studyPlate(level: number) {
  if (!(level > 0)) return 0;
  if (level >= 1) return 1;
  return Math.min(1, 0.86 + level * 0.14);
}
let current = discoveryAt(0);
export function discoveryVisual() {
  return current;
}
export function setDiscoveryVisual(next: ReturnType<typeof discoveryAt>) {
  if (
    current.beat === next.beat &&
    current.growth === next.growth &&
    current.levels.every((v, i) => v === next.levels[i])
  )
    return;
  current = next;
  document.dispatchEvent(new Event("hc-discovery"));
}
