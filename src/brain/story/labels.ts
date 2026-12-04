import { Vector3 } from "three";
import type { FrameContext, StageHandle } from "@/brain/gl/mount";

type Region = { el: HTMLElement; at: Vector3 };

const v = new Vector3();

/** Projects the four pathway names onto the brain. The HTML list carries the meaning. */
export function mountLabels(layer: HTMLElement, handle: StageHandle): () => void {
  const regions: Region[] = [...layer.querySelectorAll<HTMLElement>("[data-region]")].map((el) => ({
    el,
    at: new Vector3(...(handle.anchors[Number(el.dataset.region)] ?? [0, 0, 0])),
  }));

  const update = (ctx: FrameContext) => {
    const { camera, world, width: W, height: H, story: S } = ctx;
    const taken: { x: number; y: number; w: number; h: number }[] = [];
    for (const r of regions) {
      v.copy(r.at).applyMatrix4(world).project(camera);
      const w = r.el.offsetWidth;
      const h = r.el.offsetHeight;
      const x = Math.max(16, Math.min(((v.x + 1) / 2) * W + 14, W - 16 - w));
      let y = ((1 - v.y) / 2) * H - h / 2;
      for (let pass = 0; pass < 24; pass++) {
        if (!taken.some((t) => x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y)) break;
        y += h + 4;
      }
      taken.push({ x, y, w, h });
      r.el.style.transform = `translate(${x}px,${y}px)`;
      r.el.style.opacity = String(S.regionL);
    }
  };

  const off = handle.onFrame(update);
  return () => {
    off();
  };
}
