/** Exposure spikes. Region 0–3 match the brain mesh slots. No three.js import: this stays on the main chunk. */

const levels: [number, number, number, number] = [0, 0, 0, 0];
let hover = -1;

export function igniteLevels(): readonly [number, number, number, number] {
  return levels;
}

export function igniteHover(): number {
  return hover;
}

export function setIgniteHover(region: number): void {
  const next = region >= 0 && region <= 3 ? region : -1;
  if (next === hover) return;
  hover = next;
  document.dispatchEvent(new CustomEvent("hc-ignite-hover"));
}

export function subscribeIgniteHover(onStoreChange: () => void): () => void {
  document.addEventListener("hc-ignite-hover", onStoreChange);
  return () => document.removeEventListener("hc-ignite-hover", onStoreChange);
}

export function setIgniteLevels(next: readonly [number, number, number, number]): void {
  let changed = false;
  for (let i = 0; i < 4; i++) {
    if (levels[i] === next[i]) continue;
    levels[i] = next[i];
    changed = true;
  }
  if (changed) document.dispatchEvent(new CustomEvent("hc-ignite"));
}

export function exposureIgnite(input: {
  active: boolean;
  selected: number;
  hover: number;
  entered: readonly boolean[];
}): [number, number, number, number] {
  const next: [number, number, number, number] = [0, 0, 0, 0];
  if (input.active) {
    if (input.selected >= 0 && input.selected < 4) next[input.selected] = 1;
    else {
      for (let i = 0; i < 4; i++) if (input.entered[i]) next[i] = 0.85;
    }
  }
  if (input.active && input.hover >= 0 && input.hover < 4) next[input.hover] = 1;
  return next;
}
