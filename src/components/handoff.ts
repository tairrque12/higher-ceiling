import { getStage } from "../brain/gl/live-stage.ts";

export const LEAD = 0.12;
export const SPAN = 0.5;
export const BANDS = 4;
export const MULT = 4;
export const DOT = 2;
export const FRAME_INSET = 10;
export const FRAME_RADIUS = 14;
export const SLOT_PITCH = 7;
export const BENDS = [-0.62, -0.44, -0.28, -0.12] as const;

export type Pt = { x: number; y: number };
export type FrameRect = { l: number; t: number; r: number; b: number };

type Box = { x: number; y: number; w: number; h: number };
type Mode = "live" | "settled" | "frozen";

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** p = 0 when the section top is at 95svh, p = 1 when the section is vertically centered. */
export function invitationProgress(top: number, height: number, svh: number): number {
  const start = 0.95 * svh;
  const centered = (svh - height) / 2;
  return clamp01((start - top) / Math.max(1, start - centered));
}

/** Same #hc-svh-probe the scroll story uses, so svh is not a stale innerHeight. */
export function readSvh(): number {
  let el = document.getElementById("hc-svh-probe");
  if (!el) {
    el = document.createElement("div");
    el.id = "hc-svh-probe";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;overflow:hidden";
    document.body.appendChild(el);
  }
  return el.offsetHeight || window.innerHeight;
}

export function fallbackAnchors(vw: number, vh: number): Pt[] {
  return [
    { x: 0.62 * vw, y: 0.22 * vh },
    { x: 0.7 * vw, y: 0.28 * vh },
    { x: 0.78 * vw, y: 0.34 * vh },
    { x: 0.86 * vw, y: 0.4 * vh },
  ];
}

export function travelT(p: number, slotIndex: number, m: number, slotCount: number): number {
  const q = Math.max(0, (p - LEAD) / (1 - LEAD));
  const per = slotCount / BANDS;
  const band = Math.min(BANDS - 1, Math.floor(slotIndex / per));
  const along = (((slotIndex % per) + m / MULT) / per) * SPAN + band * 0.03;
  const x = clamp01((q - along) / 0.4);
  return 1 - (1 - x) ** 2.2;
}

/** Quadratic from source to slot. Bend is a fraction of the chord, perpendicular. */
export function ribbonPoint(source: Pt, slot: Pt, bend: number, m: number, t: number): Pt {
  const dx = slot.x - source.x;
  const dy = slot.y - source.y;
  const mx = (source.x + slot.x) / 2;
  const my = (source.y + slot.y) / 2;
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  const u = 1 - t;
  let x = u * u * source.x + 2 * u * t * cx + t * t * slot.x;
  let y = u * u * source.y + 2 * u * t * cy + t * t * slot.y;
  const len = Math.hypot(dx, dy) || 1;
  const off = (m - 1.5) * 3.2 * Math.sin(Math.PI * Math.min(1, t));
  x += (-dy / len) * off;
  y += (dx / len) * off;
  return { x, y };
}

/** Clockwise from the right-middle of a rounded rectangle. */
export function buildSlots(rect: FrameRect, radius = FRAME_RADIUS, pitch = SLOT_PITCH): Pt[] {
  const w = rect.r - rect.l;
  const h = rect.b - rect.t;
  if (!(w > 1) || !(h > 1)) return [];
  const rad = Math.min(radius, w / 2, h / 2);
  const per = 2 * (w + h - 4 * rad) + 2 * Math.PI * rad;
  const n = Math.max(1, Math.floor(per / pitch));
  const cy = (rect.t + rect.b) / 2;
  const corner = Math.PI / 2;
  const segs: { len: number; at: (f: number) => Pt }[] = [
    { len: h / 2 - rad, at: (f) => ({ x: rect.r, y: cy + f * (h / 2 - rad) }) },
    { len: corner * rad, at: (f) => {
      const a = f * corner;
      return { x: rect.r - rad + rad * Math.cos(a), y: rect.b - rad + rad * Math.sin(a) };
    } },
    { len: w - 2 * rad, at: (f) => ({ x: rect.r - rad - f * (w - 2 * rad), y: rect.b }) },
    { len: corner * rad, at: (f) => {
      const a = corner + f * corner;
      return { x: rect.l + rad + rad * Math.cos(a), y: rect.b - rad + rad * Math.sin(a) };
    } },
    { len: h - 2 * rad, at: (f) => ({ x: rect.l, y: rect.b - rad - f * (h - 2 * rad) }) },
    { len: corner * rad, at: (f) => {
      const a = Math.PI + f * corner;
      return { x: rect.l + rad + rad * Math.cos(a), y: rect.t + rad + rad * Math.sin(a) };
    } },
    { len: w - 2 * rad, at: (f) => ({ x: rect.l + rad + f * (w - 2 * rad), y: rect.t }) },
    { len: corner * rad, at: (f) => {
      const a = 1.5 * Math.PI + f * corner;
      return { x: rect.r - rad + rad * Math.cos(a), y: rect.t + rad + rad * Math.sin(a) };
    } },
    { len: h / 2 - rad, at: (f) => ({ x: rect.r, y: rect.t + rad + f * (h / 2 - rad) }) },
  ];
  const at = (u: number): Pt => {
    let d = u * per;
    for (const seg of segs) {
      if (seg.len <= 1e-4) continue;
      if (d <= seg.len) return seg.at(d / seg.len);
      d -= seg.len;
    }
    return { x: rect.r, y: cy };
  };
  const slots: Pt[] = [];
  for (let i = 0; i < n; i++) slots.push(at(i / n));
  return slots;
}

function mulberry(seed: number): () => number {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

/** One disc of radius 15px per dot, seeded, stable until the next snapshot. */
export function ribbonSources(centers: Pt[], slotCount: number, seed = 7): Pt[] {
  const rand = mulberry(seed);
  const per = slotCount / BANDS;
  const out: Pt[] = [];
  for (let k = 0; k < slotCount * MULT; k++) {
    const band = Math.min(BANDS - 1, Math.floor(Math.floor(k / MULT) / per));
    const center = centers[band] ?? centers[0] ?? { x: 0, y: 0 };
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 15;
    out.push({ x: center.x + Math.cos(ang) * rad, y: center.y + Math.sin(ang) * rad });
  }
  return out;
}

function anchorCenters(): Pt[] {
  const live = getStage()?.warmRidge();
  if (live && live.length === BANDS) return live;
  return fallbackAnchors(window.innerWidth, window.innerHeight);
}

function rectOf(button: HTMLElement): FrameRect {
  const r = button.getBoundingClientRect();
  return { l: r.left - FRAME_INSET, t: r.top - FRAME_INSET, r: r.right + FRAME_INSET, b: r.bottom + FRAME_INSET };
}

function sameRect(a: FrameRect | null, b: FrameRect): boolean {
  if (!a) return false;
  return Math.abs(a.l - b.l) < 0.25 && Math.abs(a.t - b.t) < 0.25 && Math.abs(a.r - b.r) < 0.25 && Math.abs(a.b - b.b) < 0.25;
}

/**
 * Desktop invitation. Scroll is the only clock. The ridge is snapshotted when
 * progress crosses the lead, and again on resize — never per frame.
 * Phone keeps the previous field; this is not mounted there.
 */
export function mountDesktopHandoff(canvas: HTMLCanvasElement): () => void {
  const section = canvas.closest<HTMLElement>(".invitation-section");
  const button = section?.querySelector<HTMLElement>(".hero-invitation");
  const ctx = canvas.getContext("2d");
  if (!section || !button || !ctx) return () => {};

  const root = document.documentElement;
  const reducedMq = matchMedia("(prefers-reduced-motion: reduce)");
  const reducedNow = () => reducedMq.matches || root.dataset.tier === "C";
  const pausedNow = () => root.classList.contains("rq-paused");

  let mode: Mode = reducedNow() || pausedNow() ? "settled" : "live";
  let paintedWhileLive = false;
  let warm = "";
  let dpr = 1;
  let raf = 0;
  let dirty = true;
  let resample = false;
  let awaitCross = true;
  let lastP = -1;
  let lastBox: FrameRect | null = null;
  let arrival = "";
  let sources: Pt[] = [];
  let prev: Box | null = null;

  const readWarm = () => {
    const value = getComputedStyle(root).getPropertyValue("--ld-warm").trim();
    if (value) warm = value;
  };
  const writeArrival = (p: number) => {
    const next = p.toFixed(4);
    if (next === arrival) return;
    arrival = next;
    section.style.setProperty("--threshold-arrival", next);
  };
  const readProgress = () => invitationProgress(section.getBoundingClientRect().top, section.offsetHeight, readSvh());

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
      prev = null;
    }
  }

  function wipe(region: Box | null) {
    if (!region) {
      ctx!.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      return;
    }
    const pad = 4;
    ctx!.clearRect(region.x - pad, region.y - pad, region.w + pad * 2, region.h + pad * 2);
  }

  function paint(p: number, box: FrameRect, take: boolean) {
    sizeCanvas();
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const slots = buildSlots(box);
    // Settled frames sit on the slots (t = 1), so they do not need a ridge snapshot.
    if (take || (mode === "live" && p > LEAD && sources.length !== slots.length * MULT)) {
      sources = ribbonSources(anchorCenters(), slots.length);
    }
    const show = slots.length > 0 && (mode === "settled" || p > LEAD);
    if (!show) {
      if (prev) wipe(prev);
      prev = null;
      lastP = p;
      lastBox = box;
      if (mode !== "frozen") writeArrival(p);
      return;
    }
    wipe(prev);
    ctx!.beginPath();
    ctx!.fillStyle = warm;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const n = slots.length;
    const per = n / BANDS;
    for (let k = 0; k < n * MULT; k++) {
      const si = Math.floor(k / MULT);
      const m = k % MULT;
      const slot = slots[si]!;
      let x = slot.x;
      let y = slot.y;
      if (p < 1) {
        const band = Math.min(BANDS - 1, Math.floor(si / per));
        const t = travelT(p, si, m, n);
        const pt = ribbonPoint(sources[k] ?? slot, slot, BENDS[band] ?? 0, m, t);
        x = pt.x;
        y = pt.y;
      }
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      ctx!.moveTo(x + DOT, y);
      ctx!.arc(x, y, DOT, 0, Math.PI * 2);
    }
    ctx!.globalAlpha = 0.92 * Math.min(1, p / 0.06);
    ctx!.fill();
    ctx!.globalAlpha = 1;
    prev = { x: minX - DOT, y: minY - DOT, w: maxX - minX + DOT * 2, h: maxY - minY + DOT * 2 };
    lastP = p;
    lastBox = box;
    if (mode !== "frozen") writeArrival(p);
    if (mode === "live") paintedWhileLive = true;
  }

  function step() {
    raf = 0;
    if (mode === "frozen" && !resample && !dirty) return;
    const p = mode === "live" ? readProgress() : mode === "settled" ? 1 : lastP < 0 ? 1 : lastP;
    const box = rectOf(button!);
    if (!dirty && !resample && Math.abs(p - lastP) < 1e-4 && sameRect(lastBox, box)) return;
    let take = false;
    if (mode === "live") {
      if (resample) {
        resample = false;
        take = p > LEAD;
      }
      if (p <= LEAD) awaitCross = true;
      else if (awaitCross) {
        awaitCross = false;
        take = true;
      }
    } else if (resample) {
      resample = false;
      // A frozen mid-stream frame rebuilds on a real resize. The settled frame
      // is the slots themselves, so it does not need a new ridge.
      take = mode === "frozen" && p > LEAD;
    }
    dirty = false;
    paint(p, box, take);
  }

  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(step);
  }

  function onScroll() {
    if (mode === "frozen") return;
    schedule();
  }

  function onResize() {
    resample = true;
    dirty = true;
    schedule();
  }

  function onClass() {
    const prevMode = mode;
    const prevWarm = warm;
    readWarm();
    if (reducedNow()) mode = "settled";
    else if (pausedNow()) mode = prevMode === "live" && paintedWhileLive ? "frozen" : prevMode === "frozen" ? "frozen" : "settled";
    else mode = "live";
    if (mode === "frozen") {
      cancelAnimationFrame(raf);
      raf = 0;
      if (prevMode === "frozen" && warm !== prevWarm && lastBox) paint(lastP < 0 ? 1 : lastP, lastBox, false);
      return;
    }
    dirty = true;
    schedule();
  }

  readWarm();
  const io = new IntersectionObserver(([entry]) => {
    const on = Boolean(entry?.isIntersecting);
    canvas.style.setProperty("--thr-vis", on ? "1" : "0");
    if (on && mode !== "frozen") {
      dirty = true;
      schedule();
    }
  }, { rootMargin: "100% 0px 100% 0px" });
  const resize = new ResizeObserver(() => onResize());
  const theme = new MutationObserver(onClass);
  io.observe(section);
  resize.observe(button);
  theme.observe(root, { attributes: true, attributeFilter: ["class", "data-tier"] });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  window.visualViewport?.addEventListener("resize", onResize);
  reducedMq.addEventListener("change", onClass);
  schedule();

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    resize.disconnect();
    theme.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    window.visualViewport?.removeEventListener("resize", onResize);
    reducedMq.removeEventListener("change", onClass);
    section.style.removeProperty("--threshold-arrival");
    canvas.style.removeProperty("--thr-vis");
    if (canvas.clientWidth && canvas.clientHeight) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    }
  };
}
