/** The release starts as the invitation enters and completes before it is centered. */
export function releaseProgress(sectionTop: number, viewportHeight: number): number {
  const height = Math.max(1, viewportHeight);
  const t = Math.max(0, Math.min(1, (height * .95 - sectionTop) / (height * .7)));
  return t * t * (3 - 2 * t);
}
