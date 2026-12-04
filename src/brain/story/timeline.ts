import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroPose, type Story, type StageHandle } from "@/brain/gl/mount";

gsap.registerPlugin(ScrollTrigger);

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
      : { ...calm, rotY: 0.12, rotX: 0.08, offX: 0.78 * aspect, offY: 0.35, scale: 0.62 * fit, camY: 0.5, opacity: 0.1 },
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

function sectionStart(id: string, height: number, fallback: number) {
  const section = document.getElementById(id);
  return section ? (section.getBoundingClientRect().top + window.scrollY) / height : fallback;
}

function buildTimeline(story: Story, width: number, height: number, stacked: boolean) {
  const p = poses(width, height, stacked);
  const exposure = sectionStart("exposure", height, 1.05);
  const strength = sectionStart("strength", height, 3.5);
  const join = sectionStart("join", height, 4.4);
  const footer = sectionStart("colophon", height, 5.6);
  const footerEl = document.getElementById("colophon");
  const footerSpan = footerEl ? footerEl.offsetHeight / height : 1.7;
  const pour = Math.max(0.55, footerSpan - 0.92);
  const total = Math.max(footer + footerSpan, ScrollTrigger.maxScroll(window) / height);
  return gsap
    .timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: "#main",
        start: 0,
        end: () => ScrollTrigger.maxScroll(window),
        invalidateOnRefresh: true,
        scrub: .35,
      },
    })
    .to(story, { ...p.exposure, duration: 0.65 }, Math.max(0.15, exposure - 0.5))
    .to(story, { ...p.strength, duration: 0.75 }, Math.max(exposure + 0.5, strength - 0.4))
    .to(story, { ...p.idle, duration: 0.6 }, Math.max(strength + 0.3, join - 0.8))
    .to(story, { ...p.join, duration: 0.55 }, Math.max(join - 0.2, footer - 0.85))
    .to(story, { ...p.mark, duration: pour }, Math.max(join + 0.2, footer - 0.05))
    .set({}, {}, total);
}

/** Starts the scroll story on a live stage. The document keeps scrolling. */
export function startStory(handle: StageHandle): () => void {
  const root = document.documentElement;
  const { story } = handle;
  handle.control.value = true;
  let tl: gsap.core.Timeline | null = null;
  const build = () => {
    tl?.scrollTrigger?.kill();
    tl?.kill();
    const w = window.innerWidth;
    const h = window.innerHeight;
    Object.assign(story, heroPose(w, h, null), {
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
    tl = buildTimeline(story, w, h, handle.stacked());
    tl.eventCallback("onUpdate", handle.wake);
    const trigger = tl.scrollTrigger;
    if (trigger) tl.progress((window.scrollY - trigger.start) / Math.max(1, trigger.end - trigger.start));
  };
  build();

  const offResize = handle.onResize(() => {
    ScrollTrigger.refresh();
    build();
  });

  const fadeTargets = [...document.querySelectorAll<HTMLElement>(".ld-copy > *, .ld-sec-copy > *, .founder-letter > *")].filter(
    (el) => !el.closest("#join"),
  );
  const fadeUnderHeader = () => {
    for (const el of fadeTargets) {
      const top = el.getBoundingClientRect().top;
      el.style.opacity = top >= 110 ? "" : String(Math.max(0, (top - 50) / 60));
    }
  };
  const fade = ScrollTrigger.create({
    trigger: "#main",
    start: "top top",
    end: "bottom bottom",
    onUpdate: fadeUnderHeader,
    onRefresh: fadeUnderHeader,
  });
  root.dataset.story = "on";
  return () => {
    offResize();
    fade.kill();
    for (const el of fadeTargets) el.style.opacity = "";
    tl?.scrollTrigger?.kill();
    tl?.kill();
    delete root.dataset.story;
    handle.control.value = false;
  };
}
