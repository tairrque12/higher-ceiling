import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { mountField, type StorySpans } from "./field-scene";

function clamp(v: number, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}

function spanOf(id: string, total: number): { start: number; end: number } {
  const el = document.getElementById(id);
  if (!el || total <= 0) return { start: 0, end: 1 };
  const top = el.getBoundingClientRect().top + window.scrollY;
  return { start: top / total, end: (top + el.offsetHeight) / total };
}

function presence(p: number, start: number, end: number) {
  const feather = Math.min(0.02, Math.max(0.008, (end - start) * 0.18));
  if (p <= start) return p < start - feather ? 0 : (p - (start - feather)) / feather;
  if (p >= end) return 0;
  if (p > end - feather) return (end - p) / feather;
  return 1;
}

export function mountLive(canvas: HTMLCanvasElement, overlay: HTMLElement) {
  if (document.documentElement.classList.contains("hc-reduce")) return () => {};
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  let field: ReturnType<typeof mountField> | null = null;
  try {
    field = mountField(canvas);
  } catch {
    field = null;
  }

  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({
    autoRaf: false,
    smoothWheel: true,
    anchors: { offset: -80, duration: 0.9 },
    stopInertiaOnNavigate: true,
    prevent: (node) => {
      const scroller = node.classList.contains("beat-windows") ? node : node.closest(".beat-windows");
      return !!scroller && scroller.scrollHeight > scroller.clientHeight + 1;
    },
  });

  const beats = [...overlay.querySelectorAll<HTMLElement>("[data-beat]")];
  const notes = [...overlay.querySelectorAll<HTMLElement>("[data-notes]")];
  const paths = [...overlay.querySelectorAll<HTMLElement>("[data-path]")];
  const steps = [...overlay.querySelectorAll<HTMLElement>("[data-step]")];

  const measure = (): StorySpans => {
    const total = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return {
      hook: spanOf("hook", total),
      problem: spanOf("problem", total),
      windows: spanOf("windows", total),
      how: spanOf("how", total),
      close: spanOf("founding-list", total),
    };
  };

  let spans = measure();
  let chosen: number | null = null;

  const syncMast = () => {
    const mast = document.querySelector(".mast");
    const height = mast ? Math.ceil(mast.getBoundingClientRect().height) : 72;
    document.documentElement.style.setProperty("--mast-h", `${height}px`);
  };

  const apply = (p: number) => {
    spans = measure();
    field?.setProgress(p, spans);
    const hookAmount = p <= spans.hook.start + 0.012 ? 1 : presence(p, spans.hook.start, spans.hook.end);
    const map: Record<string, number> = {
      hook: hookAmount,
      problem: presence(p, spans.problem.start, spans.problem.end),
      windows: presence(p, spans.windows.start, spans.windows.end),
      how: presence(p, spans.how.start, spans.how.end),
    };
    beats.forEach((beat) => {
      const amount = map[beat.dataset.beat || ""] ?? 0;
      const y = (1 - Math.min(1, amount * 1.4)) * 36;
      gsap.set(beat, { opacity: amount, y });
      const quiet = amount < 0.08;
      beat.toggleAttribute("inert", quiet);
      beat.style.visibility = quiet ? "hidden" : "visible";
    });

    const windowsOpen = map.windows > 0.2 && chosen !== null;
    notes.forEach((note) => {
      note.hidden = !windowsOpen || Number(note.dataset.notes) !== chosen;
    });
    paths.forEach((link) => {
      const on = windowsOpen && Number(link.dataset.path) === chosen;
      link.classList.toggle("is-on", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    const how = spans.how.end - spans.how.start || 1;
    const howT = clamp((p - spans.how.start) / how);
    const step = Math.min(2, Math.floor(howT * 3));
    steps.forEach((line) => {
      line.classList.toggle("is-on", Number(line.dataset.step) === step && map.how > 0.2);
    });

    const closeEl = document.getElementById("founding-list");
    const closeTop = closeEl ? closeEl.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
    const mast = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mast-h")) || 76;
    // Anchor links stop 80px before the section so the title clears the header.
    // Reveal the form as soon as that landing is reached, not a fraction later.
    const arrived = closeTop <= mast + 24;
    overlay.style.opacity = arrived ? "0" : "1";
    overlay.toggleAttribute("inert", arrived);
    overlay.style.visibility = arrived ? "hidden" : "visible";
    document.documentElement.classList.toggle("is-before-close", !arrived);
    document.querySelector(".sticky-cta")?.classList.toggle("is-clear", arrived);
  };

  lenis.on("scroll", ScrollTrigger.update);
  const ticker = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(ticker);
  gsap.ticker.lagSmoothing(0);

  const trigger = ScrollTrigger.create({
    trigger: document.body,
    start: "top top",
    end: "bottom bottom",
    scrub: 0.45,
    onUpdate: (self) => apply(self.progress),
  });

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest<HTMLElement>("[data-path]");
    if (!link) return;
    const windows = document.getElementById("windows");
    if (!windows) return;
    event.preventDefault();
    const index = Number(link.dataset.path);
    chosen = index;
    apply(trigger.progress);
    const windowsTop = windows.getBoundingClientRect().top + window.scrollY;
    const slot = windows.offsetHeight / 4;
    // The camera holds a drawing for the first 62% of its slot, then glides.
    // Land in that hold, and do not subtract the anchor offset on top.
    const target = windowsTop + slot * index + slot * 0.3;
    lenis.scrollTo(target, { offset: 0, duration: 0.9 });
  };
  overlay.addEventListener("click", onClick);

  const onTheme = () => {
    field?.paintTheme();
    apply(trigger.progress);
  };
  const theme = new MutationObserver(onTheme);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const onResize = () => {
    syncMast();
    field?.resize();
    ScrollTrigger.refresh();
    apply(trigger.progress);
  };
  window.addEventListener("resize", onResize);

  const progressNow = () => {
    const total = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / total);
  };

  syncMast();
  requestAnimationFrame(() => {
    syncMast();
    ScrollTrigger.refresh();
    apply(progressNow());
  });

  return () => {
    overlay.removeEventListener("click", onClick);
    window.removeEventListener("resize", onResize);
    theme.disconnect();
    gsap.ticker.remove(ticker);
    trigger.kill();
    lenis.destroy();
    field?.dispose();
  };
}
