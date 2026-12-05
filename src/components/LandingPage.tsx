import { copy } from "@/copy";
import { useEffect } from "react";
import { setIgniteHover } from "@/brain/ignite";
import { setSelectedPathway } from "@/brain/selection";
import { DiscoverySequence } from "./DiscoverySequence";
import { ThresholdField } from "./ThresholdField";
import { FooterColophon } from "./FooterColophon";
import { FounderLetter } from "./FounderLetter";
import { showFounder } from "@/featureFlags";
import { LandingStage } from "./LandingStage";
import { PauseMotion } from "./PauseMotion";

/** Same breakpoint as the stacked hero layout in landing.css (phones get the smaller poster). */
const STACKED = "(max-width: 767.98px), (max-aspect-ratio: 21/20)";
/** A media list ORs at the comma, so "dark and stacked" has to repeat the dark term. */
const DARK_STACKED = "(prefers-color-scheme: dark) and (max-width: 767.98px), (prefers-color-scheme: dark) and (max-aspect-ratio: 21/20)";

function Cta({ id }: { id?: string }) {
  return (
    <a id={id} className="ld-cta" href="/join" aria-label={copy.cta}>
      <span className="ld-cta-full">{copy.cta}</span>

    </a>
  );
}

export function LandingPage() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, form")) return;
      setSelectedPathway(-1);
      setIgniteHover(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const nodes = [...document.querySelectorAll<HTMLElement>(".rv")];
    const reveal = () => nodes.forEach((node) => node.classList.add("is-in"));
    if (root.classList.contains("rq-paused") || !("IntersectionObserver" in window)) {
      reveal();
      return;
    }
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        seen.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    nodes.forEach((node) => seen.observe(node));
    const pause = new MutationObserver(() => {
      if (root.classList.contains("rq-paused")) reveal();
    });
    pause.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      seen.disconnect();
      pause.disconnect();
    };
  }, []);

  useEffect(() => {
    const art = document.querySelector<HTMLElement>(".mind-hero-art");
    if (!art) return;
    const hero = art.closest<HTMLElement>(".ld-hero");
    // The live brain sits at 0.525vh. The poster is centred in the art box, and
    // those only coincide at 1440. Shift the still at 1366 and below.
    const apply = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const stacked = vw < 768 || vw / vh <= 1.05;
      if (vw > 1366 || stacked) {
        art.style.removeProperty("--poster-dy");
        return;
      }
      const rect = art.getBoundingClientRect();
      const artH = rect.height;
      const artCenter = rect.top + window.scrollY + artH / 2;
      const dy = 0.525 * vh - artCenter - 14.4 * (artH / 538.2);
      art.style.setProperty("--poster-dy", `${dy}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(art);
    if (hero) ro.observe(hero);
    window.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
      art.style.removeProperty("--poster-dy");
    };
  }, []);

  return (
    <div className="ld">
      <a className="ld-skip" href="#main">
        {copy.skip}
      </a>
      <header className="ld-head">
        <a className="ld-mark-link" href="/" aria-label={copy.wordmarkLabel}>
          {copy.wordmark}
        </a>
        <PauseMotion label={copy.pause} playLabel={copy.play} />
        <Cta id="header-join" />
      </header>
      <main id="main">
        <section className="ld-hero" id="hero" aria-labelledby="ld-h1">
          <LandingStage />
          <div className="mind-hero-art" aria-hidden="true">
            <picture>
              <source media={DARK_STACKED} srcSet="/landing/poster-dark-m.webp" width={680} height={589} />
              <source type="image/avif" media="(prefers-color-scheme: dark)" srcSet="/landing/poster-dark-d.avif" width={998} height={811} />
              <source media="(prefers-color-scheme: dark)" srcSet="/landing/poster-dark-d.webp" width={998} height={811} />
              <source media={STACKED} srcSet="/landing/poster-light-m.webp" width={680} height={589} />
              <source type="image/avif" srcSet="/landing/poster-light-d.avif" width={998} height={811} />
              <img src="/landing/poster-light-d.webp" alt="" width={998} height={811} fetchPriority="high" decoding="async" />
            </picture>
          </div>
          <div className="ld-copy">
            <h1 className="ld-h1" id="ld-h1">
              {copy.hero.h1}
            </h1>
            <p className="ld-lede">{copy.hero.lede}</p>
            <p className="ld-lede hero-supporting">{copy.hero.supporting}</p>
            <div className="ld-actions">
              <a className="hero-invitation" href="/join"><span>{copy.cta}</span></a>
              <p className="hero-invitation-note">Students, parents, mentors, and supporters can register interest.</p>
              <a className="hero-continuation" href="#exposure">See how it works <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>

        <DiscoverySequence />

        <section className="ld-sec fellowship-chapter" aria-labelledby="explore-title">
          <p className="ld-eyebrow">The Fellowship</p>
          <h2 className="ld-h2" id="explore-title">Explore what clicks.</h2>
          <p className="ld-sec-lede">When something catches your interest, Higher Ceiling helps you explore it further through focused visits, job shadows, and hands-on projects. We match you with someone who does the work or has taken the path you’re considering. They’ll answer your questions, give you honest feedback, and check in as you follow through.</p>
        </section>
        <section className="ld-sec fellowship-chapter" aria-labelledby="next-step-title">
          <h2 className="ld-h2" id="next-step-title">Take a real next step.</h2>
          <p className="ld-sec-lede">Use what you learned to decide what makes sense after graduation. With your mentor, compare what different options require, what they cost, and how to get started. Then take a concrete step, like applying to college or an apprenticeship, speaking with someone who’s served, applying for a job, or testing a business idea.</p>
        </section>
        <section className="ld-sec fellowship-chapter fellowship-funding" aria-labelledby="funding-title">
          <h2 className="ld-h2" id="funding-title">Help students take the next step.</h2>
          <p className="ld-sec-lede">A student might need tools to start an apprenticeship, help paying a college application fee, money for a training course, or materials to test a business idea. Higher Ceiling plans to offer grants and scholarships tied to a specific next step a student wants to take.</p>
          <p className="ld-sec-lede">If you’d like to help fund those next steps, tell us how you’d like to support the Fellowship.</p>
          <a className="hero-invitation funding-invitation" href="/join/?role=supporter"><span>{copy.cta}</span></a>
        </section>

        <section id="join" className="ld-sec invitation-section" aria-labelledby="invitation-title">
            <ThresholdField />
            <div className="threshold-copy">
              <p className="ld-eyebrow">The Invitation</p>
              <h2 className="ld-h2" id="invitation-title"><span className="threshold-line-first">Possibility begins</span>{" "}<span className="threshold-line-second">with a first step.</span></h2>
              <a className="hero-invitation" href="/join"><span>Join The Higher Ceiling Fellowship</span></a>
              <p className="hero-invitation-note">Students, parents, mentors, and supporters can register interest.</p>
            </div>
        </section>
        {showFounder && <FounderLetter />}
      </main>
      <FooterColophon />
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
