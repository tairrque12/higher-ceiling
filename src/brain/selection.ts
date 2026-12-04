const EVENT = "hc-pathway";
let selected = -1;

/** -1 means no pathway is selected. Nothing starts selected. */
export function selectedPathway(): number {
  return selected;
}

export function setSelectedPathway(next: number): void {
  selected = next;
  document.dispatchEvent(new CustomEvent(EVENT));
}

export function subscribePathway(onStoreChange: () => void): () => void {
  document.addEventListener(EVENT, onStoreChange);
  return () => document.removeEventListener(EVENT, onStoreChange);
}
