/** Document geometry, read on resize and refresh. Scroll handlers consume the cache. */

export type Box = { left: number; top: number; width: number; height: number };
export type FadeItem = { el: HTMLElement; top: number; height: number };

export type Geo = {
  svh: number;
  headerHeight: number;
  trackTop: number;
  trackHeight: number;
  panelHeight: number;
  scrollable: number;
  sheetTop: number;
  heroArt: Box;
  mindArt: Box;
  invitationTop: number;
  footerTop: number;
  footerHeight: number;
  pinBoxHeight: number;
  /** Extra scroll the colophon holds after its sticky stage, in px. */
  footPin: number;
  strengthTop: number;
  sections: Record<string, number>;
  fade: FadeItem[];
};

let cache: Geo | null = null;
const listeners = new Set<() => void>();
let watching = false;

export function onGeo(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function invalidateGeo() {
  cache = null;
  for (const fn of listeners) fn();
}

export function getGeo(): Geo {
  ensureWatch();
  if (!cache) cache = measure();
  return cache;
}

function docOffset(el: HTMLElement, axis: "offsetTop" | "offsetLeft"): number {
  let total = 0;
  let node: HTMLElement | null = el;
  const seen = new Set<HTMLElement>();
  while (node && !seen.has(node)) {
    seen.add(node);
    total += node[axis];
    node = node.offsetParent as HTMLElement | null;
  }
  return total;
}

function boxOf(el: HTMLElement | null): Box {
  if (!el) return { left: 0, top: 0, width: 0, height: 0 };
  return {
    left: docOffset(el, "offsetLeft"),
    top: docOffset(el, "offsetTop"),
    width: el.offsetWidth,
    height: el.offsetHeight,
  };
}

function measure(): Geo {
  const track = document.getElementById("exposure");
  const sheet = document.querySelector<HTMLElement>(".mind-sheet");
  const hero = document.querySelector<HTMLElement>(".mind-hero-art");
  const art = document.querySelector<HTMLElement>(".mind-art");
  const head = document.querySelector<HTMLElement>(".ld-head");
  const invite = document.querySelector<HTMLElement>(".invitation-section");
  const footer = document.getElementById("colophon");
  const pin = document.querySelector<HTMLElement>(".ld-foot-pin");
  const anchor = document.querySelector<HTMLElement>(".mind-strength-anchor");
  const probe = document.getElementById("hc-svh-probe");
  const trackTop = track ? docOffset(track, "offsetTop") : 0;
  const trackHeight = track?.offsetHeight ?? 0;
  const panelHeight = sheet?.offsetHeight ?? 0;
  const scrollable = Math.max(1, trackHeight - panelHeight);
  const footerTop = footer ? docOffset(footer, "offsetTop") : 0;
  const footerHeight = footer?.offsetHeight ?? 0;
  const pinBoxHeight = pin?.offsetHeight ?? 0;
  const sections: Record<string, number> = {};
  for (const id of ["hero", "exposure", "strength", "join", "colophon"]) {
    const el = document.getElementById(id);
    if (el) sections[id] = docOffset(el, "offsetTop");
  }
  const fade = [...document.querySelectorAll<HTMLElement>(".ld-copy > *, .ld-sec-copy > *, .founder-letter > *")]
    .filter((el) => !el.closest("#join"))
    .map((el) => ({ el, top: docOffset(el, "offsetTop"), height: el.offsetHeight }));
  return {
    svh: probe?.offsetHeight || window.innerHeight,
    headerHeight: head?.offsetHeight ?? 0,
    trackTop,
    trackHeight,
    panelHeight,
    scrollable,
    sheetTop: sheet ? docOffset(sheet, "offsetTop") : trackTop,
    heroArt: boxOf(hero),
    mindArt: boxOf(art),
    invitationTop: invite ? docOffset(invite, "offsetTop") : (sections.join ?? 0),
    footerTop,
    footerHeight,
    pinBoxHeight,
    footPin: Math.max(0, footerHeight - pinBoxHeight),
    strengthTop: anchor ? docOffset(anchor, "offsetTop") : trackTop + (scrollable / 4.5) * 3.5,
    sections,
    fade,
  };
}

const WATCH = ["#exposure", ".mind-sheet", ".mind-hero-art", ".mind-art", ".ld-head", "#colophon", ".invitation-section"];

function ensureWatch() {
  if (watching || typeof window === "undefined") return;
  watching = true;
  const refresh = () => invalidateGeo();
  window.addEventListener("resize", refresh);
  window.addEventListener("load", refresh);
  document.fonts?.ready.then(refresh).catch(() => undefined);
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(refresh);
  const attach = () => {
    for (const sel of WATCH) {
      const el = document.querySelector(sel);
      if (el) observer.observe(el);
    }
  };
  attach();
  requestAnimationFrame(attach);
}
