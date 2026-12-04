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

// Half a beat of introduction, then each drawing forms and holds.
// The 0.13 beat lead (60px of a 52svh run) starts the plate during the crossfade.
const PLATE_LEAD = 0.13;

export function discoveryAt(position: number, still = false) {
  const time = clamp(position) * 4.5 - 0.5;
  const beat = Math.max(-1, Math.min(3, Math.floor(time + 1e-8)));
  const progress = (index: number) =>
    still ? Number(beat >= index) : ease((time - index + 0.03 + PLATE_LEAD) / 0.68);
  const levels: [number, number, number, number] = [progress(0), progress(1), progress(2), 0];
  return { beat, levels, growth: progress(3) };
}

// The plate forms across the caption crossfade instead of arriving mostly drawn.
export function studyPlate(level: number) {
  if (!(level > 0)) return 0;
  if (level >= 1) return 1;
  return Math.min(1, 0.6 + level * 0.4);
}

/** Opacity of one side of a 120px caption crossfade. `b` is the beat boundary. */
export function captionAt(y: number, boundary: number, edge: "in" | "out", still: boolean) {
  if (still) return edge === "in" ? Number(y >= boundary) : Number(y < boundary);
  const start = edge === "in" ? boundary - 20 : boundary - 60;
  const eased = ease((y - start) / 80);
  return edge === "in" ? eased : 1 - eased;
}

/** Intro is index -1 (no incoming ramp). Strength is index 3 (no outgoing ramp). */
export function captionFrame(y: number, trackTop: number, run: number, index: number, still: boolean) {
  const boundary = (beat: number) => trackTop + (beat + 0.5) * run;
  const incoming = index < 0 ? 1 : captionAt(y, boundary(index), "in", still);
  const outgoing = index > 2 ? 1 : captionAt(y, boundary(index + 1), "out", still);
  let shift = 0;
  if (!still) {
    if (index > -1 && incoming < 1 && outgoing > 0.999) shift = 12 * (1 - incoming);
    else if (index < 3 && outgoing < 1) shift = -8 * (1 - outgoing);
  }
  return { opacity: incoming * outgoing, shift };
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
