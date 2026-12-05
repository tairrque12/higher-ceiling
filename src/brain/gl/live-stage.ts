import type { WarmRidge } from "./ridge";

export type { WarmRidge };

/** Enough of the landing stage for the invitation to project the warm ridge. */
export type RidgeStage = {
  warmRidge(): WarmRidge[] | null;
};

/**
 * The live landing stage, or null. Cleared in dispose().
 * Held here, not in the WebGL module, so the invitation can read it without
 * pulling the stage chunk into the first paint. One module instance is shared
 * with that chunk.
 */
let liveStage: RidgeStage | null = null;

export function getStage(): RidgeStage | null {
  return liveStage;
}

/** Landing mount only. Embedded stages must not publish themselves. */
export function setLiveStage(stage: RidgeStage | null): void {
  liveStage = stage;
}
