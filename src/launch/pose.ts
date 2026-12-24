/** Geometry of the doorway scene, in a 900 by 900 box with the floor at 850. `q` runs from 0 (10th grade) to 3 (first year out). */
export const FLOOR = 850;
export const STUDENT_X = 468;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const studentHeight = (q: number) => 436 + clamp(q, 0, 3) * 56;
export const markY = (i: number) => FLOOR - studentHeight(i);

const SHOULDER = { x: 330, y: 386 };
const BONE = 104;

/** The mentor's arm: shoulder, elbow, hand. The hand rests the pencil on top of the student's head. */
export function reach(q: number) {
  const hand = { x: STUDENT_X - 34, y: markY(q) - 9 };
  const dx = hand.x - SHOULDER.x, dy = hand.y - SHOULDER.y;
  const d = Math.min(Math.hypot(dx, dy), BONE * 2 - 1);
  const bend = Math.sqrt(BONE * BONE - (d / 2) ** 2);
  const elbow = { x: SHOULDER.x + dx / 2 - (dy / d) * bend, y: SHOULDER.y + dy / 2 + (dx / d) * bend };
  return { shoulder: SHOULDER, elbow, hand };
}

/** How much of mark `i` has been drawn. */
export const drawn = (i: number, q: number) => (i === 0 ? 1 : clamp((q - i + 0.22) / 0.2, 0, 1));

/** Position in the story from the middles of the four stage sections. Each year holds still while it is being read. */
export function progress(middles: readonly number[], line: number): number {
  if (middles.length === 0 || line <= middles[0]!) return 0;
  for (let i = 1; i < middles.length; i++) {
    if (line <= middles[i]!) {
      const t = clamp(((line - middles[i - 1]!) / (middles[i]! - middles[i - 1]!) - 0.28) / 0.44, 0, 1);
      return i - 1 + t * t * (3 - 2 * t);
    }
  }
  return middles.length - 1;
}
