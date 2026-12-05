import type { PerspectiveCamera } from "three";
import { getGeo, type Box } from "./geometry";

type View = { left: number; top: number; width: number; height: number };

function scrolling(box: Box, scrollY: number): View {
  return {
    left: box.left - window.scrollX,
    top: box.top - scrollY,
    width: box.width,
    height: box.height,
  };
}

/** Viewport box of an element inside the sticky sheet, derived from cached document offsets. */
function stuck(box: Box, sheetTop: number, scrollY: number, scrollable: number): View {
  const natural = sheetTop - scrollY;
  const sheetView = scrollY <= sheetTop ? natural : scrollY >= sheetTop + scrollable ? natural + scrollable : 0;
  return {
    left: box.left - window.scrollX,
    top: sheetView + (box.top - sheetTop),
    width: box.width,
    height: box.height,
  };
}

/** Apply an off-axis projection so the brain stays optically centred in the
 * actual column. Nothing is clipped or painted over to make room for the type. */
export function discoveryFrame() {
  let journey: HTMLElement | null = null;
  let journeyArts: HTMLElement[] = [];
  return (camera: PerspectiveCamera, width: number, height: number) => {
    if (!document.documentElement.hasAttribute("data-mind-live")) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return 0;
    }
    const geo = getGeo();
    const scrollY = window.scrollY;
    const pageBottom = geo.trackTop + geo.trackHeight - scrollY;
    if (pageBottom <= 0) {
      if (!journey) {
        journey = document.querySelector<HTMLElement>(".fellowship-journey");
        if (journey) journeyArts = Array.from(journey.querySelectorAll<HTMLElement>(".journey-art, .journey-art-mobile"));
      }
      const art = journeyArts.find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < height; });
      const bounds = journey?.getBoundingClientRect();
      if (art && bounds && bounds.top < height && bounds.bottom > 0) {
        const rect = art.getBoundingClientRect();
        const dx = width / 2 - (rect.left + rect.width / 2);
        const dy = height / 2 - (rect.top + rect.height / 2);
        if (!camera.view?.enabled || camera.view.offsetX !== dx || camera.view.offsetY !== dy || camera.view.fullWidth !== width || camera.view.fullHeight !== height) camera.setViewOffset(width, height, dx, dy, width, height);
        const lens = 2 * Math.tan((camera.fov * Math.PI) / 360);
        return (lens * camera.position.z) / (height * Math.max(2.6 / Math.max(1, rect.width), 2.03 / Math.max(1, rect.height)) + lens * 0.78);
      }
      if (camera.view?.enabled) camera.clearViewOffset();
      return 0;
    }
    const stacked = width < 768 || width / height <= 1.05;
    const hero = scrolling(geo.heroArt, scrollY);
    const plate = stuck(geo.mindArt, geo.sheetTop, scrollY, geo.scrollable);
    const rect = stacked && (hero.top + hero.height > 40 || plate.top >= height) ? hero : plate;
    const x = rect.left + rect.width / 2;
    const y = stacked ? rect.top + rect.height / 2 : height * 0.525 - Math.max(0, height - pageBottom);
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
    return (lens * camera.position.z) / (height * Math.max(2.6 / Math.max(1, rect.width), 2.03 / Math.max(1, rect.height)) + lens * 0.78);
  };
}
