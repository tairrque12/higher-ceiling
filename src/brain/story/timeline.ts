import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroPose, type Story, type StageHandle } from "@/brain/gl/mount";

gsap.registerPlugin(ScrollTrigger);

function poses(width: number, height: number, stacked: boolean) {
  const aspect = width / Math.max(1, height);
  const fit = Math.min(1, aspect / 1.6);
  const calm = { book: 0, page: 0, spin: 0, mark: 0, marginsGlow: 0, dive: 0, bookL: 0 };
  return {
    about: stacked
      ? { ...calm, rotY: 0.34, rotX: 0.16, offX: 0, offY: 1.05, scale: 0.62, camY: 0.35 }
      : { ...calm, rotY: 0.36, rotX: 0.16, offX: 0.62 * aspect, offY: 0.16, scale: 1.05 * fit, camY: 0.28 },
    map: stacked
      ? { ...calm, rotY: -0.02, rotX: 0.06, offX: 0, offY: 1.15, scale: 0.56, camY: 0.72 }
      : { ...calm, rotY: -0.04, rotX: 0.08, offX: 0.58 * aspect, offY: 0.08, scale: 1.12 * fit, camY: 0.62 },
    cohort: stacked
      ? { ...calm, rotY: 0.2, rotX: 0.1, offX: 0, offY: 1.25, scale: 0.5, camY: 1.05 }
      : { ...calm, rotY: 0.2, rotX: 0.12, offX: 0.5 * aspect, offY: 0.22, scale: 0.92 * fit, camY: 0.95 },
    join: stacked
      ? { ...calm, rotY: 0.15, rotX: 0.08, offX: 0, offY: 1.35, scale: 0.46, camY: 1.2 }
      : { ...calm, rotY: 0.12, rotX: 0.1, offX: 0.7 * aspect, offY: 0.35, scale: 0.78 * fit, camY: 1.15 },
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
      regionL: 0,
    },
  };
}

function sectionStart(id: string, height: number, fallback: number) {
  const section = document.getElementById(id);
  return section ? (section.getBoundingClientRect().top + window.scrollY) / height : fallback;
}

function buildTimeline(story: Story, width: number, height: number, stacked: boolean) {
  const p = poses(width, height, stacked);
  const about = sectionStart("about", height, 1.15);
  const paths = sectionStart("pathways", height, 2.6);
  const cohort = sectionStart("cohort", height, 4.2);
  const join = sectionStart("join", height, 5.6);
  const footer = sectionStart("colophon", height, 7.1);
  const total = Math.max(footer + 1.2, ScrollTrigger.maxScroll(window) / height);
  return gsap
    .timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: "#main",
        start: 0,
        end: () => ScrollTrigger.maxScroll(window),
        invalidateOnRefresh: true,
        scrub: 1,
      },
    })
    .to(story, { ...p.about, duration: 0.7 }, Math.max(0.3, about - 0.2))
    .to(story, { ...p.map, duration: 0.8 }, Math.max(about + 0.45, paths - 0.5))
    .to(story, { regionL: 1, duration: 0.4, ease: "power1.out" }, Math.max(about + 0.6, paths - 0.25))
    .to(story, { regionL: 0, duration: 0.35, ease: "power1.in" }, Math.max(paths + 0.95, cohort - 0.3))
    .to(story, { ...p.cohort, duration: 0.7 }, Math.max(paths + 1.05, cohort - 0.15))
    .to(story, { ...p.join, duration: 0.7 }, Math.max(cohort + 0.55, join - 0.25))
    .to(story, { ...p.mark, duration: 0.95 }, Math.max(join + 0.45, footer - 0.4))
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
    });
    tl = buildTimeline(story, w, h, handle.stacked());
    const trigger = tl.scrollTrigger;
    if (trigger) tl.progress((window.scrollY - trigger.start) / Math.max(1, trigger.end - trigger.start));
  };
  build();

  const offResize = handle.onResize(() => {
    ScrollTrigger.refresh();
    build();
  });

  const fadeTargets = [...document.querySelectorAll<HTMLElement>(".ld-copy > *, .ld-sec-copy > *")];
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
