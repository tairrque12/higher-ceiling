export type PosterDot = { x: number; y: number; r: number };

/** Stable stipple, so server and client render the same poster. */
export function posterDots(): PosterDot[] {
  const dots: PosterDot[] = [];
  let s = 11;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let guard = 0;
  while (dots.length < 520 && guard < 8000) {
    guard += 1;
    const x = rand() * 2 - 1;
    const y = rand() * 2 - 1;
    const ellipse = (x * x) / 0.78 + ((y - 0.02) * (y - 0.02)) / 1.05;
    if (ellipse > 1) continue;
    const furrow = Math.exp(-((x * 8) ** 2) - ((y - 0.15) ** 2) * 6);
    if (rand() < furrow * 0.72) continue;
    const lobe = Math.abs(x) < 0.12 && y > 0.35 && rand() > 0.4;
    if (lobe) continue;
    dots.push({
      x: 200 + x * 148,
      y: 214 + y * 168,
      r: rand() > 0.92 ? 2.1 : rand() > 0.7 ? 1.45 : 1.05,
    });
  }
  return dots;
}

export const POSTER_DOTS = posterDots();
