import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from "react";
import { PANEL_SIZE } from "./camera";
import { launch, splitName } from "./content";
import { plateText } from "./poster";
import { fitName, HAND, strokePath, type Stroke } from "./ink";

type Props = {
  name: string;
  /** What they do, engraved on the brass plate under their name. */
  work: string;
  strokes: Stroke[];
  onStrokes: (next: (all: Stroke[]) => Stroke[]) => void;
  /** Showing the founder's name, not the visitor's. */
  mine: boolean;
  /** At the form on a phone, the fields cover the founder's plate. */
  hush: boolean;
  /** The visitor is at the door and can sign. */
  writing: boolean;
  /** Touch draws only after the visitor asks to, so a swipe still scrolls. */
  byHand: boolean;
  box: RefObject<HTMLDivElement | null>;
};

/** The visitor's name, in light, on the door: typed letters, or their own handwriting. The form field holds the real name. */
export function Signature({ name, work, mine, hush, strokes, onStrokes, writing, byHand, box }: Props) {
  const [ready, setReady] = useState(false);
  const drawing = useRef(false);
  useLayoutEffect(() => { document.fonts?.load("100px Hand").then(() => setReady(true), () => setReady(true)); }, []);
  const { first, last, sizes } = useMemo(() => (ready ? fitName(name) : { ...splitName(name.slice(0, 48)), sizes: [150, 150] }), [ready, name]);
  const seen = useRef(0);
  const count = first.length + last.length;
  useLayoutEffect(() => { seen.current = count; }, [count]);

  // The closed door faces the camera squarely, so screen to panel is a plain scale.
  const at = (e: PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PANEL_SIZE.width, ((e.clientY - r.top) / r.height) * PANEL_SIZE.height];
  };
  const down = (e: PointerEvent) => {
    if (!writing || e.button !== 0 || (e.pointerType === "touch" && !byHand)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = at(e);
    onStrokes((all) => [...all, [p]]);
  };
  const move = (e: PointerEvent) => {
    if (!drawing.current) return;
    const p = at(e);
    onStrokes((all) => {
      const line = all.at(-1), end = line?.at(-1);
      if (!line || !end || line.length > 900 || Math.hypot(p[0] - end[0], p[1] - end[1]) < 4) return all;
      return [...all.slice(0, -1), [...line, p]];
    });
  };
  const up = () => { drawing.current = false; };

  const line = (text: string, start: number, layer: string) => [...text].map((char, i) => (
    <span key={`${layer}${start + i}${char}`} style={{ animationDelay: `${Math.max(0, start + i - (mine ? 0 : seen.current)) * 45}ms` }}>{char}</span>
  ));
  const plate = work.trim() ? plateText(work) : null;
  const drawn = strokes.length > 0;
  const typed = mine || (!drawn && !byHand);
  return (
    <div className="signature ph-no-capture" ref={box} style={{ width: PANEL_SIZE.width, height: PANEL_SIZE.height }} aria-hidden="true" data-writing={writing || undefined} data-hand={(writing && byHand) || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {typed ? (
        <div className="hand" key={mine ? "founder" : "visitor"}>
          {(["light", "ink"] as const).map((layer) => (
            <div key={layer} className={layer}>
              <p style={{ fontSize: sizes[0] }}>{line(first, 0, layer)}{layer === "light" && writing && !last && <i />}</p>
              <p style={{ fontSize: sizes[1] }}>{line(last, first.length, layer)}{layer === "light" && writing && last && <i />}</p>
            </div>
          ))}
        </div>
      ) : (
        <svg viewBox={`0 0 ${PANEL_SIZE.width} ${PANEL_SIZE.height}`} fill="none" strokeWidth={HAND.pen} strokeLinecap="round" strokeLinejoin="round">
          {(["light", "ink"] as const).map((layer) => <g key={layer} className={layer}>{strokes.map((s, i) => <path key={i} d={strokePath(s)} />)}</g>)}
        </svg>
      )}
      {plate && <div className="plate"><p style={{ fontSize: plate.size }}>{plate.lines.map((l, i) => <span key={i}>{l}</span>)}</p></div>}
      <p className="brass" data-hush={hush || undefined} data-mine={mine || undefined}>{launch.founder.name} <span>{launch.founder.role}</span></p>
    </div>
  );
}
