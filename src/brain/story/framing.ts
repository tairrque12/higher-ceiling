import type { PerspectiveCamera } from "three";

/** Apply an off-axis projection so the brain stays optically centred in the
 * actual column. Nothing is clipped or painted over to make room for the type. */
export function discoveryFrame() {
  const hero = document.querySelector<HTMLElement>(".mind-hero-art");
  const plate = document.querySelector<HTMLElement>(".mind-art");
  const track = document.getElementById("exposure");
  return (camera: PerspectiveCamera, width: number, height: number) => {
    if (!hero || !plate || !track || !document.documentElement.hasAttribute("data-mind-live")) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return 0;
    }
    const page = track.getBoundingClientRect();
    if (page.bottom <= 0) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return 0;
    }
    const first = hero.getBoundingClientRect(),
      next = plate.getBoundingClientRect();
    const stacked = width < 768 || width / height <= 1.05;
    // On a phone, both figures travel with their own text until the exposure
    // sheet pins. A brain never sweeps through the reading line during handoff.
    const rect = stacked && (first.bottom > 40 || next.top >= height) ? first : next;
    const x = rect.left + rect.width / 2;
    const y = stacked ? rect.top + rect.height / 2 : height * 0.525 - Math.max(0, height - page.bottom);
    const dx = width / 2 - x,
      dy = height / 2 - y;
    if (
      !camera.view?.enabled ||
      camera.view.offsetX !== dx ||
      camera.view.offsetY !== dy ||
      camera.view.fullWidth !== width ||
      camera.view.fullHeight !== height
    ) {
      camera.setViewOffset(width, height, dx, dy, width, height);
    }
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360);
    return (lens * camera.position.z) / (height * Math.max(2.6 / rect.width, 2.03 / rect.height) + lens * 0.78);
  };
}
