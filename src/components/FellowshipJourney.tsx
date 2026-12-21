import { useEffect, useRef } from "react";
import { captureProductEvent, DONATION_CTA_CLICKED } from "@/analytics/posthog";
import { getStage } from "@/brain/gl/live-stage";

type Particle = { strand: number; u: number; drift: number; weight: number; phase: number };
const particles: Particle[] = (() => {
  let seed = 19435;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  return Array.from({ length: 1400 }, (_, i) => ({ strand: i % 9, u: random(), drift: random() * 2 - 1, weight: random(), phase: random() * Math.PI * 2 }));
})();
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const angles = [-2.91, -2.34, -1.54, -.76, -.24, .49, 1.27, 2.04, 2.62] as const;
const lengths = [.82, 1.04, .73, 1.08, .87, .76, 1.03, .72, .93] as const;

/** One bounded 2D renderer, sharing the landing brain's projected emerging ridge. */
function JourneyField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, section = canvas?.closest<HTMLElement>(".fellowship-journey");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !section || !ctx) return;
    const chapters = Array.from(section.querySelectorAll<HTMLElement>(".journey-chapter"));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let raf = 0, visible = false, last = 0, time = 0, width = 0, height = 0;
    let blue = "", warm = "", originX = .49, originY = .48, sampled = false;
    const still = () => motion.matches || root.classList.contains("rq-paused") || root.dataset.tier === "C";
    const measure = () => {
      width = canvas.clientWidth; height = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const style = getComputedStyle(root);
      blue = style.getPropertyValue("--primary").trim(); warm = style.getPropertyValue("--ld-warm").trim();
    };
    const stage = (el: HTMLElement) => smooth((innerHeight * .78 - el.getBoundingClientRect().top) / (innerHeight * .53));
    const paint = (now: number) => {
      raf = 0; if (!visible || document.hidden || !width || !height) return;
      if (!still() && last && now - last < 32) { raf = requestAnimationFrame(paint); return; }
      if (!still() && last) time += Math.min(.08, (now - last) / 1000);
      last = now;
      const one = stage(chapters[0]!), two = stage(chapters[1]!), three = stage(chapters[2]!);
      if (!sampled && one > .03) {
        const ridge = getStage()?.warmRidge();
        if (ridge?.length) {
          const box = canvas.getBoundingClientRect();
          const x = ridge.reduce((v, p) => v + p.x, 0) / ridge.length;
          const y = ridge.reduce((v, p) => v + p.y, 0) / ridge.length;
          originX = mix(.49, clamp((x - box.left) / Math.max(1, box.width)), .25);
          originY = mix(.48, clamp((y - box.top) / Math.max(1, box.height)), .25);
        }
        sampled = true;
      }
      if (one < .01) sampled = false;
      ctx.clearRect(0, 0, width, height);
      const scale = Math.min(width, height), ox = originX * width, oy = originY * height;
      // A central coherent cluster persists while paths fan out from it.
      for (const p of particles) {
        const lane = p.strand, angle = angles[lane]!;
        const speed = still() ? 0 : time * (.038 + p.weight * .018);
        const u = (p.u + speed) % 1, radial = Math.sqrt(p.u);
        const coreX = ox + Math.cos(p.phase * 3 + lane) * radial * scale * .115;
        const coreY = oy + Math.sin(p.phase * 3 + lane) * radial * scale * .085;
        const fan = (.25 + two * .25) * lengths[lane]!;
        const bend = Math.sin(u * Math.PI) * (.035 + .06 * (lane % 3)) * (lane % 2 ? 1 : -1);
        const pathX = ox + (Math.cos(angle) * u * fan - Math.sin(angle) * bend) * scale;
        const pathY = oy + (Math.sin(angle) * u * fan * .72 + Math.cos(angle) * bend) * scale;
        const activation = smooth((one - p.u * .37) / .63);
        let x = mix(coreX, pathX, activation), y = mix(coreY, pathY, activation);
        const thickness = (1 - u) * (1 - two * .45) * scale * .026;
        x += Math.sin(p.phase) * thickness * p.drift;
        y += Math.cos(p.phase) * thickness * p.drift;
        // Umber particles arrive from outside and settle into the established paths.
        const support = lane >= 6 ? three : 0;
        const inbound = (1 - u) * support;
        if (support) {
          const sourceX = ox + Math.cos(angle + .5) * scale * .53;
          const sourceY = oy + Math.sin(angle + .5) * scale * .47;
          x = mix(x, mix(sourceX, pathX, u), inbound * .76);
          y = mix(y, mix(sourceY, pathY, u), inbound * .76);
        }
        ctx.fillStyle = (lane >= 6 && three > .1) || (lane === 2 && p.weight > .6) ? warm : blue;
        ctx.globalAlpha = (.18 + p.weight * .65) * (.35 + one * .65);
        const size = .7 + p.weight * 1.45;
        ctx.fillRect(x, y, size, size);
      }
      // External warm currents converge on the already-established directions.
      if (three > 0) {
        ctx.fillStyle = warm;
        for (let i = 0; i < 420; i++) {
          const lane = i % 3, seed = particles[(i * 7) % particles.length]!;
          const t = (seed.u + (still() ? 0 : time * .045)) % 1;
          const a = angles[lane * 3 + 1]!, reach = (.25 + two * .25) * lengths[lane * 3 + 1]!;
          const tx = ox + Math.cos(a) * reach * scale, ty = oy + Math.sin(a) * reach * scale * .72;
          const sx = ox + Math.cos(a + .38) * scale * .72, sy = oy + Math.sin(a + .38) * scale * .62;
          const curve = Math.sin(t * Math.PI) * scale * .06 * (lane === 1 ? -1 : 1);
          const x = mix(sx, tx, t) - Math.sin(a) * curve + seed.drift * 2;
          const y = mix(sy, ty, t) + Math.cos(a) * curve + Math.cos(seed.phase) * 2;
          ctx.globalAlpha = three * (.35 + seed.weight * .55);
          const size = 1 + seed.weight * 1.6;
          ctx.fillRect(x, y, size, size);
        }
      }
      // Small nodes resolve the connections without becoming a diagram.
      for (let i = 0; i < 9; i++) {
        const a = angles[i]!, radius = (.25 + two * .25) * lengths[i]! * scale;
        ctx.globalAlpha = one * (.35 + three * .25);
        ctx.fillStyle = i >= 6 && three > .25 ? warm : blue;
        ctx.beginPath(); ctx.arc(ox + Math.cos(a) * radius, oy + Math.sin(a) * radius * .72, 2.2 + three, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!still()) raf = requestAnimationFrame(paint);
    };
    const schedule = () => { if (visible && !raf) raf = requestAnimationFrame(paint); };
    const reset = () => { cancelAnimationFrame(raf); raf = 0; last = 0; measure(); schedule(); };
    const observer = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); if (visible) reset(); else { cancelAnimationFrame(raf); raf = 0; last = 0; } }, { rootMargin: "20% 0px" });
    const resize = new ResizeObserver(reset), theme = new MutationObserver(reset);
    observer.observe(canvas); resize.observe(canvas); theme.observe(root, { attributes: true, attributeFilter: ["class", "data-tier"] });
    window.addEventListener("scroll", schedule, { passive: true }); document.addEventListener("visibilitychange", reset); motion.addEventListener("change", reset);
    return () => { observer.disconnect(); resize.disconnect(); theme.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("scroll", schedule); document.removeEventListener("visibilitychange", reset); motion.removeEventListener("change", reset); };
  }, []);
  return <canvas ref={ref} className="journey-field" aria-hidden="true" />;
}

export function FellowshipJourney() {
  return <section className="fellowship-journey" aria-label="The Fellowship">
    <div className="journey-art" aria-hidden="true"><JourneyField /></div>
    <div className="journey-copy">
      <article className="journey-chapter" aria-labelledby="explore-title">
        <div className="journey-art-mobile" aria-hidden="true"><JourneyField /></div><p className="ld-eyebrow">THE FELLOWSHIP</p><h2 className="ld-h2" id="explore-title">Explore what clicks.</h2>
        <p className="ld-sec-lede">When something catches your interest, Higher Ceiling helps you explore it further through focused visits, job shadows, and hands-on projects. We match you with someone who does the work or has taken the path you’re considering. They’ll answer your questions, give you honest feedback, and check in as you follow through.</p>
      </article>
      <article className="journey-chapter" aria-labelledby="next-step-title">
        <div className="journey-art-mobile" aria-hidden="true"><JourneyField /></div><h2 className="ld-h2" id="next-step-title">Take a real next step.</h2>
        <p className="ld-sec-lede">Use what you learned to decide what makes sense after graduation. With your mentor, compare what different options require, what they cost, and how to get started. Then take a concrete step, like applying to college or an apprenticeship, speaking with someone who’s served, applying for a job, or testing a business idea.</p>
      </article>
      <article className="journey-chapter" aria-labelledby="funding-title">
        <div className="journey-art-mobile" aria-hidden="true"><JourneyField /></div><h2 className="ld-h2" id="funding-title">Help students take the next step.</h2>
        <p className="ld-sec-lede">A student might need tools to start an apprenticeship, help paying a college application fee, money for a training course, or materials to test a business idea. Higher Ceiling plans to offer grants and scholarships tied to a specific next step a student wants to take.</p>
        <p className="ld-sec-lede">If you’d like to help fund those next steps, tell us how you’d like to support the Fellowship.</p>
        <a
          className="journey-support-link"
          href="/join?role=supporter"
          onClick={() => {
            // Non-PII CTA label only — no contact or form values.
            captureProductEvent(DONATION_CTA_CLICKED, { cta: "support_fellowship" });
          }}
        >
          Support The Fellowship
        </a>
      </article>
    </div>
  </section>;
}
