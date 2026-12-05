import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroPose, type Story, type StageHandle } from "@/brain/gl/mount";
import { armClock, disarmClock, setClockY } from "./clock";
import { getGeo, invalidateGeo, onGeo, type Geo } from "./geometry";

gsap.registerPlugin(ScrollTrigger);

/** Feel of the scrubbed story. One place to retune. */
const STORY = {
  ease: "power1.inOut",
  scrub: 0.5,
  /** Idle begins at the strength section, not 0.3vh after it. */
  idleLead: 0,
} as const;

function poses(width: number, height: number, stacked: boolean) {
  const aspect = width / Math.max(1, height);
  const fit = Math.min(1, aspect / 1.6);
  const calm = { book: 0, page: 0, spin: 0, mark: 0, marginsGlow: 0, dive: 0, bookL: 0, regionL: 0 };
  const hero = { ...heroPose(width, height), ...calm, opacity: 1 };
  return {
    hero,
    exposure: {...hero, offX:stacked?0:-.76*aspect,offY:stacked?.83:0, rotY:0.18, rotX:0.10, scale: (hero.scale??1)*.96, opacity:1},
    strength: {...hero, offX:stacked?0:-.76*aspect,offY:stacked?.86:-.08, rotY:0.03, rotX:0.08, scale:(hero.scale??1)*1.04, opacity:1},
    idle: stacked
      ? { ...calm, rotY: 0.2, rotX: 0.12, offX: 0, offY: 1.35, scale: 0.48, camY: 0.45, opacity: 0.28 }
      : { ...calm, rotY: 0.22, rotX: 0.12, offX: 0.62 * aspect, offY: 0.18, scale: 0.92 * fit, camY: 0.4, opacity: 0.38 },
    join: stacked
      ? { ...calm, rotY: 0.1, rotX: 0.06, offX: 0, offY: 1.8, scale: 0.3, camY: 0.2, opacity: 0 }
      : { ...calm, rotY: 0.12, rotX: 0.08, offX: 0.78 * aspect, offY: 0.35, scale: 0.62 * fit, camY: 0.5, opacity: 0.3 },
    mark: {
      ...calm,
      rotY: 0.04,
      rotX: 0.04,
      offX: 0,
      offY: stacked ? 0.2 : 0.05,
      scale: stacked ? 0.62 : 0.8,
      camY: 0,
      camZ: 6.2,
      fov: 35,
      mark: 1,
      opacity: 1,
    },
  };
}

function probeEl() {
  let el = document.getElementById("hc-svh-probe");
  if (!el) {
    el = document.createElement("div");
    el.id = "hc-svh-probe";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;overflow:hidden";
    document.body.appendChild(el);
  }
  return el;
}

function probeHeight() {
  return probeEl().offsetHeight || window.innerHeight;
}

function buildTimeline(story: Story, width: number, height: number, stacked: boolean, geo: Geo) {
  const p = poses(width, height, stacked);
  const exposure = geo.trackTop / height;
  const strength = geo.strengthTop / height;
  const join = (geo.sections.join ?? geo.invitationTop) / height;
  const footer = geo.footerTop / height;
  const pinH = geo.footPin / height;
  const total = ScrollTrigger.maxScroll(window) / height;
  // A compact phone footer enters in normal flow and may never reach the top.
  const compactFooter = width < 768;
  const pourStart = compactFooter ? Math.min(total - 0.15, footer - 0.95) : footer - 0.25;
  const pourDuration = compactFooter ? Math.max(0.01, total - pourStart) : 0.25 + 0.75 * pinH;
  const joinStart = compactFooter ? pourStart - 0.55 : Math.max(join - 0.2, footer - 0.85);
  const idleStart = Math.max(strength + STORY.idleLead, (compactFooter ? Math.min(join, joinStart) : join) - 0.8);
  return gsap
    .timeline({
      defaults: { ease: STORY.ease },
      scrollTrigger: {
        trigger: "#main",
        start: 0,
        end: () => ScrollTrigger.maxScroll(window),
        invalidateOnRefresh: true,
        scrub: STORY.scrub,
      },
    })
    .to(story, { ...p.exposure, duration: 0.65 }, Math.max(0.15, exposure - 0.5))
    .to(story, { ...p.strength, duration: 0.75 }, Math.max(exposure + 0.5, strength - 0.4))
    .to(story, { ...p.idle, duration: compactFooter ? Math.max(0.01, joinStart - idleStart) : 0.8 }, idleStart)
    .to(story, { ...p.join, duration: 0.55 }, joinStart)
    .to(story, { ...p.mark, duration: pourDuration, ease: "power1.out" }, pourStart)
    .set({}, {}, total);
}

/** Starts the scroll story on a live stage. The document keeps scrolling. */
export function startStory(handle: StageHandle): () => void {
  const root = document.documentElement;
  const { story } = handle;
  handle.control.value = true;
  let tl: gsap.core.Timeline | null = null;
  let builtW = 0;
  let builtH = 0;
  let rebuilding = false;
  let geoSig = "";

  const publish = () => {
    const trigger = tl?.scrollTrigger;
    if (trigger && tl) {
      const start = Number(trigger.start) || 0;
      const endRaw = trigger.end as number | (() => number);
      const endValue = typeof endRaw === "function" ? Number(endRaw()) : Number(endRaw);
      const end = Number.isFinite(endValue) ? endValue : ScrollTrigger.maxScroll(window);
      const span = Math.max(1, end - start);
      const next = start + tl.progress() * span;
      if (Number.isFinite(next)) setClockY(next);
    }
    handle.wake();
  };

  const build = () => {
    if (rebuilding) return;
    rebuilding = true;
    tl?.scrollTrigger?.kill();
    tl?.kill();
    invalidateGeo();
    const w = window.innerWidth;
    const h = probeHeight();
    const geo = getGeo();
    Object.assign(story, heroPose(w, window.innerHeight, null), {
      book: 0,
      page: 0,
      spin: 0,
      mark: 0,
      regionL: 0,
      bookL: 0,
      marginsGlow: 0,
      camY: 0,
      camZ: 6.2,
      fov: 35,
      dive: 0,
      core: 0,
      scatter: 0,
      opacity: 1,
    });
    tl = buildTimeline(story, w, h, handle.stacked(), geo);
    tl.eventCallback("onUpdate", publish);
    const trigger = tl.scrollTrigger;
    if (trigger) {
      const span = Math.max(1, trigger.end - trigger.start);
      tl.progress((window.scrollY - trigger.start) / span);
      armClock(trigger.start + tl.progress() * span);
    } else {
      armClock(window.scrollY);
    }
    geoSig = [geo.trackTop, geo.strengthTop, geo.footerTop, geo.footPin, geo.invitationTop].join(":");
    publish();
    rebuilding = false;
  };
  build();
  builtW = window.innerWidth;
  builtH = probeHeight();

  const offGeo = onGeo(() => {
    if (rebuilding) return;
    const geo = getGeo();
    const next = [geo.trackTop, geo.strengthTop, geo.footerTop, geo.footPin, geo.invitationTop].join(":");
    if (next === geoSig) return;
    build();
  });

  const offResize = handle.onResize(() => {
    const w = window.innerWidth;
    const h = probeHeight();
    if (w === builtW && Math.abs(h - builtH) <= 8) return;
    builtW = w;
    builtH = h;
    ScrollTrigger.refresh();
    build();
  });

  const fadeTargets = () => getGeo().fade;
  const fadeUnderHeader = () => {
    const geo = getGeo();
    const scrollY = window.scrollY;
    const line = geo.headerHeight + 24;
    for (const item of geo.fade) {
      const top = item.top - scrollY;
      const bottom = top + item.height;
      let value = "";
      if (bottom < line - 150) value = "0";
      else if (top <= line + 150) value = top >= line ? "" : String(Math.max(0, (top - (line - 60)) / 60));
      if (item.el.style.opacity !== value) item.el.style.opacity = value;
      const faded = value !== "" && Number(value) < 0.995;
      if (item.el.hasAttribute("data-faded") !== faded) item.el.toggleAttribute("data-faded", faded);
    }
  };
  const fade = ScrollTrigger.create({
    trigger: "#main",
    start: "top top",
    end: "bottom bottom",
    onUpdate: fadeUnderHeader,
    onRefresh: fadeUnderHeader,
  });
  const onRefresh = () => invalidateGeo();
  ScrollTrigger.addEventListener("refreshInit", onRefresh);
  root.dataset.story = "on";
  return () => {
    offResize();
    offGeo();
    ScrollTrigger.removeEventListener("refreshInit", onRefresh);
    fade.kill();
    for (const item of fadeTargets()) {
      item.el.style.opacity = "";
      item.el.removeAttribute("data-faded");
    }
    tl?.scrollTrigger?.kill();
    tl?.kill();
    disarmClock();
    document.getElementById("hc-svh-probe")?.remove();
    delete root.dataset.story;
    handle.control.value = false;
  };
}
