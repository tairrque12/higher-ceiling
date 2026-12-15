/** Release at or above this has pushed every particle off screen. */
export const EMPTY_RELEASE = 0.999;

/** The colophon pour has not started while the mark is at or below this. */
export const EMPTY_MARK = 1e-4;

export type FrameHoldState = {
  embedded: boolean;
  capture: boolean;
  release: number;
  mark: number;
};

export type FrameHold = {
  /** Draw this frame. The first empty frame is drawn so the canvas is cleared. */
  draw: boolean;
  /** True after that empty frame, until the scene is no longer empty. */
  heldEmpty: boolean;
  /** Stop the animation loop. The next scroll or other wake starts it again. */
  stop: boolean;
};

/**
 * Once the invitation has released every particle off-screen and the colophon
 * has not started to pour, the frame is empty. Draw that empty frame once,
 * then hold it.
 */
export function nextFrameHold(heldEmpty: boolean, state: FrameHoldState): FrameHold {
  const empty =
    !state.embedded &&
    !state.capture &&
    state.release >= EMPTY_RELEASE &&
    state.mark <= EMPTY_MARK;
  if (empty && heldEmpty) return { draw: false, heldEmpty: true, stop: true };
  return { draw: true, heldEmpty: empty, stop: false };
}
