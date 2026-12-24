/**
 * The camera the door scene was rendered with, redone in the browser. It lines still frames up while
 * the visitor walks, and it pins the signature to the door while the door swings. Units are metres.
 */
import shots from "./shots.json" with { type: "json" };

export type View = "wide" | "tall";
/** Where the camera is. d is its distance to the door's wall, negative once it is through. pitch and angle (the door's) are in degrees. */
export type Shot = { x: number; d: number; shift: number; z: number; pitch: number; focal: number; angle: number };
type Place = [x: number, y: number, z: number];
export type Point = [number, number];
export const { keys, openFrames } = shots;
const { eye, focal, ajar, openAngle, moves } = shots;
export const size = (view: View) => shots[view];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => { const x = clamp(n); return x * x * x * (x * (x * 6 - 15) + 10); };

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Walking up to the door, 0 to 1. It opens a crack on the way. */
export function walk(view: View, u: number): Shot {
  const { from: a, to: b } = shots[view], k = clamp(u);
  return { x: mix(a.x, b.x, k), d: a.d * (b.d / a.d) ** k, shift: mix(a.shift, b.shift, k), z: eye, pitch: 0, focal, angle: ajar * k };
}
/** Opening the door, going through, and looking up, 0 to 1. Must match scripts/door/scene.py. */
export function opening(view: View, k: number): Shot {
  const [door, go, up] = [moves.door, moves.go, moves.up].map(([start, length]) => smooth((k - start!) / length!)) as [number, number, number];
  const a = walk(view, 1), b = shots[view].end;
  return { x: mix(a.x, b.x, go), d: mix(a.d, b.d, go), shift: a.shift * (1 - go), z: mix(a.z, b.z, go), pitch: b.pitch * up, focal: mix(a.focal, b.focal, go), angle: mix(ajar, openAngle, door) };
}
/** The poster's picture of the door. */
export const posterShot: Shot = { ...shots.poster.from, z: eye, pitch: 0, focal, angle: shots.poster.angle };

/** A point or direction as the camera sees it, before dividing by depth: picture x, picture y, depth. */
function seen(view: View | "poster", shot: Shot, [x, y, z]: Place, direction = false): Place {
  const rx = direction ? x : x - shot.x, ry = direction ? y : y + shot.d, rz = direction ? z : z - shot.z;
  const a = (shot.pitch * Math.PI) / 180, depth = ry * Math.cos(a) + rz * Math.sin(a), up = rz * Math.cos(a) - ry * Math.sin(a);
  return [0.5 * depth + shot.focal * rx, (shots[view].height / shots[view].width / 2 + shot.shift) * depth - shot.focal * up, depth];
}
/** Where a point lands in the picture, in picture widths from the top left. */
export function project(view: View | "poster", shot: Shot, at: Place): Point {
  const [x, y, depth] = seen(view, shot, at);
  return [x / depth, y / depth];
}
/** Column-major 3x3 from a flat surface (so far along u, so far along v) to picture widths. */
const plane = (view: View, shot: Shot, origin: Place, u: Place, v: Place): number[] => [...seen(view, shot, u, true), ...seen(view, shot, v, true), ...seen(view, shot, origin)];
/** The door's wall, and the far wall of the tall room, in metres across and up. */
export const wall = (view: View, shot: Shot) => plane(view, shot, [0, 0, 0], [1, 0, 0], [0, 0, 1]);
export const far = (view: View, shot: Shot) => plane(view, shot, [0, 9.2, 0], [1, 0, 0], [0, 0, 1]);

/** A still from `from`, moved to where the wall would sit seen from `to`. Returns scale and offset for picture coordinates. */
export function align(view: View, from: Shot, to: Shot) {
  const s = to.d / from.d;
  const mid = shots[view].height / shots[view].width / 2;
  return {
    s,
    x: 0.5 - s * (0.5 + (focal * (from.x - to.x)) / to.d),
    y: mid + from.shift - s * (mid + to.shift),
  };
}

/** CSS transform for words painted on the wall: laid out for how step `rest` looks, seen from `live` (both 0 to 1). */
export function onWall(view: View, width: number, height: number, rest: number, live: number): string {
  if (rest === live) return "none";
  const a = cover(view, width, height, rest), b = cover(view, width, height, live);
  const m = align(view, walk(view, rest), walk(view, live)), k = 1 / m.s;
  return `matrix(${k.toFixed(5)},0,0,${k.toFixed(5)},${(b.x - k * (a.x + b.scale * m.x)).toFixed(2)},${(b.y - k * (a.y + b.scale * m.y)).toFixed(2)})`;
}

/** How the picture covers the screen. The door side is favored when the sides are cropped. Going through, the view settles on the middle and the ceiling. */
export function cover(view: View, width: number, height: number, u: number, opened = 0) {
  const pic = shots[view], k = smooth((opened - moves.go[0]!) / moves.go[1]!);
  const scale = Math.max(width, (height * pic.width) / pic.height);
  const tall = (scale * pic.height) / pic.width;
  const ax = view === "wide" ? mix(0.85, 0.5, k) : 0.5;
  let ay = 1 - 0.7 * u;
  if (view === "wide") {
    // From across the room, split the spare height between ceiling and floor. With too little to share, the floor gets it.
    const top = tall / 2 - (scale * focal * (shots.ceiling - eye)) / pic.from.d, wallHeight = (scale * focal * shots.ceiling) / pic.from.d;
    const spare = height - wallHeight, start = tall - height > 1 ? clamp((top - (spare > 140 ? spare * 0.48 : 0)) / (tall - height)) : 0.62;
    ay = start + (0.62 - start) * smooth(u / 0.4);
  }
  return { scale, x: (width - scale) * ax, y: (height - tall) * mix(ay, 0.14, k) };
}

/** The underside of the beam that names hang from, once the visitor is looking up: its middle, height and length in screen pixels, and where the bare wall starts under the ceiling. */
export function beam(view: View, width: number, height: number) {
  const c = cover(view, width, height, 1, 1), shot = opening(view, 1), y = ("beam" in shots[view] ? shots.wide.beam : 5.4) - 0.16;
  const [l, t] = project(view, shot, [-2.7, y, shots.beam]), [r] = project(view, shot, [2.7, y, shots.beam]);
  // Where the plaster of the far wall starts, below the ceiling's timbers.
  const [, w] = project(view, shot, [0, 9.2, 9.05]);
  return { x: c.x + ((l + r) / 2) * c.scale, y: c.y + t * c.scale, width: (r - l) * c.scale, wall: c.y + w * c.scale };
}

/** Where the ceiling and floor meet the wall, in screen pixels from the top. */
export function edges(view: View, width: number, height: number, u: number): [ceiling: number, floor: number] {
  const c = cover(view, width, height, u), shot = walk(view, u);
  const at = (z: number) => c.y + project(view, shot, [0, 0, z])[1] * c.scale;
  return [at(shots.ceiling), at(0)];
}

/** The whole door seen from across the room, in screen pixels. launch.css (--door-*) works out the same box before scripts load. */
export function doorBox(view: View, width: number, height: number): { left: number; top: number; width: number; height: number } {
  const c = cover(view, width, height, 0), shot = walk(view, 0);
  const [l, t] = project(view, shot, [-0.5, 0.03, 2.1]), [r, b] = project(view, shot, [0.5, 0.03, 0]);
  return { left: c.x + l * c.scale, top: c.y + t * c.scale, width: (r - l) * c.scale, height: (b - t) * c.scale };
}

/** The door's upper panel, where names go. */
const PANEL = { left: -0.814, right: -0.17, top: 1.9, bottom: 1.04, face: 0.017 };
export const PANEL_SIZE = { width: 644, height: 860 };

const onDoor = (angle: number, across: number, out: number, z: number): Place => {
  const a = (-angle * Math.PI) / 180;
  return [0.494 + across * Math.cos(a) - out * Math.sin(a), 0.03 + across * Math.sin(a) + out * Math.cos(a), z];
};
const CORNERS = [[PANEL.left, PANEL.top], [PANEL.right, PANEL.top], [PANEL.right, PANEL.bottom], [PANEL.left, PANEL.bottom]] as const;
/** Corners of that panel in picture widths: top left, top right, bottom right, bottom left. */
export const panel = (view: View | "poster", shot: Shot): Point[] => CORNERS.map(([across, z]) => project(view, shot, onDoor(shot.angle, across, PANEL.face, z)));
/** How far the nearest edge of that panel is in front of the camera. The name comes off the page as the visitor passes it. */
export const panelDepth = (view: View, shot: Shot) => Math.min(...CORNERS.map(([across, z]) => seen(view, shot, onDoor(shot.angle, across, PANEL.face, z))[2]));

/** Column-major 3x3 from the door's face (0 to 1 across from the handle side, 0 to 1 down) to picture widths. */
export function leaf(view: View, shot: Shot): number[] {
  const a = (-shot.angle * Math.PI) / 180;
  return plane(view, shot, onDoor(shot.angle, -0.984, 0, 2.092), [0.984 * Math.cos(a), 0.984 * Math.sin(a), 0], [0, 0, -2.08]);
}
/** How far the knob reaches past the door's edge, and its height, both as seen against the door's face. */
export function knob(view: View, shot: Shot): Point {
  const at = onDoor(shot.angle, -0.919, -0.07, 0.96), [px, py] = project(view, shot, at);
  const m = invert(leaf(view, shot)), edge = [px - (shot.focal * 0.038) / Math.max(0.05, at[1] + shot.d), py, 1], row = (i: number) => m[i]! * edge[0]! + m[i + 3]! * edge[1]! + m[i + 6]!;
  return [Math.min(0.4, Math.max(0, -row(0) / row(2))), row(1) / row(2)];
}
export function invert([a, b, c, d, e, f, g, h, i]: number[]): number[] {
  const A = e! * i! - f! * h!, B = f! * g! - d! * i!, C = d! * h! - e! * g!, det = a! * A + b! * B + c! * C;
  return [A, c! * h! - b! * i!, b! * f! - c! * e!, B, a! * i! - c! * g!, c! * d! - a! * f!, C, b! * g! - a! * h!, a! * e! - b! * d!].map((n) => n / det);
}

/** CSS matrix3d that maps a w by h box onto four corners. */
export function matrix(w: number, h: number, corners: Point[]): string {
  return `matrix3d(${quad(w, h, corners).map((n) => +n.toFixed(9)).join(",")})`;
}
function quad(w: number, h: number, [p0, p1, p2, p3]: Point[]): number[] {
  const [x0, y0] = p0!, [x1, y1] = p1!, [x2, y2] = p2!, [x3, y3] = p3!;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det, i = (dx1 * dy3 - dx3 * dy1) / det;
  return [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
}

/** Where the visitor is on the walk, from the middles of the steps. Each step holds still while it is read. */
export function walked(middles: readonly number[], line: number): number {
  const last = middles.length - 1;
  if (last < 1 || line <= middles[0]!) return 0;
  for (let i = 1; i <= last; i++) {
    if (line < middles[i]!) return (i - 1 + smooth(((line - middles[i - 1]!) / (middles[i]! - middles[i - 1]!) - 0.12) / 0.76)) / last;
  }
  return 1;
}
