import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from "react";
import { still } from "@/site/motion";
import { PANEL_SIZE } from "./camera";
import { launch } from "./content";
import { HAND, inkRuns, measure, penWidth, ROOM, writeName, type Line, type Room, type Stroke } from "./ink";
import { plateText } from "./poster";

type Props = {
  name: string;
  /** What they do, engraved on the brass plate under their name. */
  work: string;
  strokes: Stroke[];
  onStrokes: (next: (all: Stroke[]) => Stroke[]) => void;
  /** Showing the founder's name, not the visitor's. */
  mine: boolean;
  /** The visitor is at the door or through it, so it carries the organization's plate. */
  house: boolean;
  /** At the form on a phone, the fields cover the lower plate. */
  hush: boolean;
  /** The clear part of the door, in panel units. */
  room: Room;
  /** The visitor is at the door and can sign. */
  writing: boolean;
  /** Touch draws only after the visitor asks to, so a swipe still scrolls. */
  byHand: boolean;
  box: RefObject<HTMLDivElement | null>;
};

const PLATE = 92;
/** Space around the letters for their glow, in letter sizes. */
const PAD = 1.7;

/** One line of handwriting. New letters are written on from left to right by a point of light. */
function Written({ line, drop }: { line: Line; drop: number }) {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef("");
  useLayoutEffect(() => {
    const el = box.current, old = before.current;
    before.current = line.text;
    if (!el || still() || line.text.length <= old.length || !el.animate) return;
    let same = 0;
    while (same < old.length && old[same] === line.text[same]) same++;
    const now = parseFloat(getComputedStyle(el).getPropertyValue("--to")), start = measure(line.text.slice(0, same));
    const from = el.getAnimations().length && now < start ? now : start;
    const ms = Math.min(2100, 260 + (line.text.length - same) * 150);
    for (const a of el.getAnimations()) a.cancel();
    el.animate([{ "--to": String(from), "--tip": "1" }, { "--to": String(line.width), "--tip": "1", offset: 0.8 }, { "--to": String(line.width + 0.7), "--tip": "0" }], { duration: ms, easing: "cubic-bezier(0.35, 0.1, 0.4, 1)" });
  }, [line.text, line.width]);
  return (
    <div className="line" ref={box} style={{ left: line.x - PAD * line.size, top: line.y - (PAD + drop) * line.size, fontSize: line.size }}>
      <p className="light">{line.text}</p><p className="ink">{line.text}</p><i />
    </div>
  );
}

/** The visitor's name, in light, on the door: typed letters, or their own handwriting. The form field holds the real name. */
export function Signature({ name, work, mine, house, hush, room, strokes, onStrokes, writing, byHand, box }: Props) {
  const [drop, setDrop] = useState<number>();
  /** The pen while it is down: where it last was, when, and how wide its line was there. */
  const pen = useRef<{ x: number; y: number; t: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const go = () => {
      const c = document.createElement("canvas").getContext("2d");
      if (!c) return setDrop(0);
      c.font = "100px Hand";
      const m = c.measureText("a");
      setDrop((m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200 || 0);
    };
    document.fonts?.load("100px Hand").then(go, go);
  }, []);
  const tight = room !== ROOM;
  // On a phone the founder signs the lower panel, below their letter.
  const space = useMemo<Room>(() => (mine && tight ? { top: 1080, height: 300 } : tight ? { top: room.top, height: room.height - PLATE - 20 } : ROOM), [mine, tight, room]);
  const lines = useMemo(() => (drop === undefined ? [] : writeName(name, space)), [drop, name, space]);

  // The closed door faces the camera squarely, so screen to panel is a plain scale.
  const at = (e: { clientX: number; clientY: number }, r: DOMRect): [number, number] => {
    return [((e.clientX - r.left) / r.width) * PANEL_SIZE.width, ((e.clientY - r.top) / r.height) * PANEL_SIZE.height];
  };
  const down = (e: PointerEvent) => {
    if (!writing || e.button !== 0 || (e.pointerType === "touch" && !byHand)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e, e.currentTarget.getBoundingClientRect()), w = 8;
    pen.current = { x, y, t: e.timeStamp, w };
    onStrokes((all) => [...all, [[x, y, w]]]);
  };
  const move = (e: PointerEvent) => {
    if (!pen.current) return;
    const box = e.currentTarget.getBoundingClientRect(), added: Stroke = [];
    // A quick finger moves several times between two pictures. Every one of those points keeps the curve true.
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const point of all.length ? all : [e.nativeEvent]) {
      const [x, y] = at(point, box), last = pen.current, far = Math.hypot(x - last.x, y - last.y);
      if (far < 4) continue;
      const w = penWidth(far / Math.max(1, point.timeStamp - last.t), last.w);
      pen.current = { x, y, t: point.timeStamp, w };
      added.push([x, y, w]);
    }
    if (added.length) onStrokes((lines) => { const line = lines.at(-1); return !line || line.length > 900 ? lines : [...lines.slice(0, -1), [...line, ...added]]; });
  };
  const up = () => { pen.current = null; };

  const drawn = strokes.length > 0;
  // With no room for the name above it, the plate waits for the wall too.
  const plate = work.trim() && (drawn || !tight || !name.trim() || lines.length) ? plateText(work) : null;
  const typed = mine || (!drawn && !byHand);
  const middle = space.top + space.height / 2;
  return (
    <div className="signature ph-no-capture" ref={box} style={{ width: PANEL_SIZE.width, height: PANEL_SIZE.height }} aria-hidden="true" data-writing={writing || undefined} data-hand={(writing && byHand) || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {typed ? (
        <div className="hand" key={mine ? "founder" : "visitor"} style={{ transform: `rotate(${HAND.tilt}deg)`, transformOrigin: `50% ${middle}px` }}>
          {lines.map((line, i) => <Written key={i} line={line} drop={drop ?? 0} />)}
          {writing && !name.trim() && <i className="wait" style={{ left: HAND.left + 60, top: middle - Math.min(70, space.height / 2), height: Math.min(140, space.height) }} />}
        </div>
      ) : (
        <svg viewBox={`0 0 ${PANEL_SIZE.width} ${PANEL_SIZE.height}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {(["light", "ink"] as const).map((layer) => <g key={layer} className={layer}>{strokes.flatMap(inkRuns).map((run, i) => <path key={i} d={run.d} strokeWidth={run.w} />)}</g>)}
        </svg>
      )}
      {plate && <div className="plate" style={tight && !drawn ? { top: room.top + room.height - PLATE } : undefined}><p style={{ fontSize: plate.size }}>{plate.lines.map((l, i) => <span key={i}>{l}</span>)}</p></div>}
      {(mine || house) && <p className="brass" key={mine ? "theirs" : "house"} data-hush={hush || undefined} data-mine={mine || undefined}>{mine ? <>{launch.founder.name} <span>{launch.founder.role}</span></> : "Higher Ceiling"}</p>}
    </div>
  );
}
