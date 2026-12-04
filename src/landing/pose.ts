export type Story = {
  rotY: number;
  rotX: number;
  offX: number;
  offY: number;
  scale: number;
  scatter: number;
  mark: number;
  camZ: number;
  fov: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Scroll progress 0 = cortex at rest, 1 = tagline. Scatter opens, then the cloud resolves. */
export function poseFromProgress(p: number): Story {
  const t = clamp01(p);
  const rise = Math.sin(Math.min(1, t / 0.78) * Math.PI);
  return {
    rotY: 0.42 + t * 0.7,
    rotX: 0.12,
    offX: 0,
    offY: 0,
    scale: 1.32 + Math.sin(Math.min(t, 0.62) / 0.62 * Math.PI) * 0.14,
    scatter: rise * 0.66,
    mark: smoothstep(0.56, 0.94, t),
    camZ: 6.2,
    fov: 35,
  };
}

/** Map a section's position in the viewport to 0–1 without adding extra scroll height. */
export function progressFromRect(rect: DOMRect, viewportHeight: number): number {
  const start = viewportHeight * 0.92;
  const end = viewportHeight * 0.28 - rect.height * 0.15;
  if (start === end) return 0;
  return clamp01((start - rect.top) / (start - end));
}
