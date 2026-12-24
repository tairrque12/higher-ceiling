/** Motion preference. The inline script in index.html sets the class before first paint. */
export const MOTION_KEY = "hc-motion";
export const STILL = "is-still";

export function still(): boolean {
  return document.documentElement.classList.contains(STILL);
}

const EVENT = "hc-motion";

export function setStill(next: boolean): void {
  document.documentElement.classList.toggle(STILL, next);
  try {
    localStorage.setItem(MOTION_KEY, next ? "off" : "on");
  } catch {
    /* private mode */
  }
  dispatchEvent(new Event(EVENT));
}

export function onMotionChange(listener: () => void): () => void {
  addEventListener(EVENT, listener);
  return () => removeEventListener(EVENT, listener);
}
