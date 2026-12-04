import { copy } from "@/copy";
import { useEffect } from "react";
import { setIgniteHover } from "@/brain/ignite";
import { setSelectedPathway } from "@/brain/selection";
import { DiscoverySequence } from "./DiscoverySequence";
import { ThresholdField } from "./ThresholdField";
import { FooterColophon } from "./FooterColophon";
import { FounderLetter } from "./FounderLetter";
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
      <span className="ld-cta-short">Join the Fellowship</span>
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
    const pin = document.querySelector(".ld-foot-pin");
    if (!pin) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = pin.getBoundingClientRect().top;
      document.documentElement.classList.toggle("rq-foot-in", top < window.innerHeight * 0.6);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.documentElement.classList.remove("rq-foot-in");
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
        <Cta id="header-join" />
      </header>
      <PauseMotion label={copy.pause} playLabel={copy.play} />
      <main id="main">
        <section className="ld-hero" id="hero" aria-labelledby="ld-h1">
          <LandingStage />
          <div className="mind-hero-art" aria-hidden="true">
            <picture>
              <source media={DARK_STACKED} srcSet="/landing/poster-dark-m.webp" width={680} height={589} />
              <source media="(prefers-color-scheme: dark)" srcSet="/landing/poster-dark-d.webp" width={998} height={811} />
              <source media={STACKED} srcSet="/landing/poster-light-m.webp" width={680} height={589} />
              <img src="/landing/poster-light-d.webp" alt="" width={998} height={811} fetchPriority="high" decoding="async" />
            </picture>
          </div>
          <div className="ld-copy">
            <h1 className="ld-h1" id="ld-h1">
              {copy.hero.h1}
            </h1>
            <p className="ld-lede">{copy.hero.lede}</p>
            <div className="ld-audience">
              {copy.hero.audiences.map((item) => (
                <p key={item.who}>
                  <b>{item.who}</b>
                  <span>{item.line}</span>
                </p>
              ))}
            </div>
            <div className="ld-actions">
              <a className="hero-invitation" href="/join"><span>{copy.cta}</span></a>
              <p className="hero-invitation-note">Students, parents, mentors, and supporters can register interest.</p>
              <a className="hero-continuation" href="#exposure">See how it works <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>

        <DiscoverySequence />

        <section id="join" className="ld-sec invitation-section" aria-labelledby="invitation-title">
            <ThresholdField />
            <div className="threshold-copy">
              <p className="ld-eyebrow">The Invitation</p>
              <h2 className="ld-h2" id="invitation-title">Possibility begins with a first step.</h2>
              <a className="hero-invitation" href="/join"><span>Join The Higher Ceiling Fellowship</span></a>
              <p className="hero-invitation-note">Students, parents, mentors, and supporters can register interest.</p>
            </div>
        </section>
        <FounderLetter />
      </main>
      <FooterColophon />
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
