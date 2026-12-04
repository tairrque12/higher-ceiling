import { Vector3 } from "three";
import { igniteHover, igniteLevels } from "@/brain/ignite";
import type { FrameContext, StageHandle } from "@/brain/gl/mount";

const v = new Vector3();

/** Faint umber links between lit exposure spikes. A chapter hint, not a map of a place. */
export function mountSpikes(svg: SVGSVGElement, handle: StageHandle): () => void {
  const update = (ctx: FrameContext) => {
    const join = document.getElementById("join")?.getBoundingClientRect().top ?? 1;
    if (join < window.innerHeight * 0.5) {
      svg.replaceChildren();
      return;
    }
    const levels = igniteLevels();
    const hover = igniteHover();
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < 4; i++) {
      if ((levels[i] ?? 0) < 0.35 && hover !== i) continue;
      const anchor = handle.anchors[i];
      if (!anchor) continue;
      v.set(anchor[0], anchor[1], anchor[2]).applyMatrix4(ctx.world).project(ctx.camera);
      if (v.z > 1) continue;
      pts.push({ x: ((v.x + 1) / 2) * ctx.width, y: ((1 - v.y) / 2) * ctx.height });
    }
    const ns = "http://www.w3.org/2000/svg";
    svg.setAttribute("viewBox", `0 0 ${ctx.width} ${ctx.height}`);
    svg.replaceChildren();
    if (pts.length < 2) return;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", String(pts[i].x));
        line.setAttribute("y1", String(pts[i].y));
        line.setAttribute("x2", String(pts[j].x));
        line.setAttribute("y2", String(pts[j].y));
        svg.appendChild(line);
      }
    }
    for (const point of pts) {
      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("cx", String(point.x));
      dot.setAttribute("cy", String(point.y));
      dot.setAttribute("r", "3.5");
      svg.appendChild(dot);
    }
  };
  return handle.onFrame(update);
}
