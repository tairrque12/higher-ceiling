/** One scrubbed scroll position, shared by the brain timeline and the captions. */

let y = 0;
let armed = false;
const ticks = new Set<() => void>();
const arms = new Set<() => void>();

export function clockY() {
  return y;
}

export function clockArmed() {
  return armed;
}

export function setClockY(next: number) {
  if (!Number.isFinite(next)) return;
  y = next;
  for (const fn of ticks) fn();
}

export function onClock(fn: () => void) {
  ticks.add(fn);
  return () => {
    ticks.delete(fn);
  };
}

export function onClockArm(fn: () => void) {
  arms.add(fn);
  return () => {
    arms.delete(fn);
  };
}

export function armClock(at?: number) {
  if (at !== undefined) y = at;
  armed = true;
  for (const fn of arms) fn();
}

export function disarmClock() {
  armed = false;
  for (const fn of arms) fn();
}
