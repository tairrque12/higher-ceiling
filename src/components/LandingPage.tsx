import { useEffect, useSyncExternalStore } from "react";
import { copy } from "@/copy";
import { selectedPathway, setSelectedPathway, subscribePathway } from "@/brain/selection";
import { LandingStage } from "./LandingStage";
import { PauseMotion } from "./PauseMotion";
import { SignupForm } from "./SignupForm";

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Cta({ id }: { id?: string }) {
  return (
    <a id={id} className="ld-cta" href="#join">
      <span className="ld-cta-text">
        {copy.cta}
        <Arrow />
      </span>
    </a>
  );
}

function Mail() {
  return (
    <a className="ld-inline" href={`mailto:${copy.footer.email}`}>
      {copy.footer.email}
    </a>
  );
}

export function LandingPage() {
  const selected = useSyncExternalStore(subscribePathway, selectedPathway, () => -1);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      setSelectedPathway(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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
      <main id="main" tabIndex={-1}>
        <section className="ld-hero" aria-labelledby="ld-h1">
          <LandingStage />
          <div className="ld-copy">
            <p className="ld-eyebrow">{copy.hero.eyebrow}</p>
            <h1 className="ld-h1" id="ld-h1">
              {copy.hero.h1}
            </h1>
            <p className="ld-lede">{copy.hero.lede}</p>
            <div className="ld-actions">
              <Cta />
            </div>
          </div>
        </section>

        <section className="ld-sec" id="about" aria-labelledby="about-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.about.eyebrow}</p>
            <h2 className="ld-h2" id="about-title">
              {copy.about.title}
            </h2>
            {copy.about.paragraphs.map((paragraph) => (
              <p className="ld-sec-lede" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <section className="ld-sec" id="pathways" aria-labelledby="pathways-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.pathways.eyebrow}</p>
            <h2 className="ld-h2" id="pathways-title">
              {copy.pathways.title}
            </h2>
            <p className="ld-sec-lede">{copy.pathways.lede}</p>
            <div className="ld-paths" role="group" aria-label={copy.pathways.title}>
              {copy.pathways.items.map((item, index) => (
                <button
                  key={item.id}
                  id={`path-${item.id}`}
                  type="button"
                  className="ld-path"
                  aria-pressed={selected === index}
                  onClick={() => setSelectedPathway(selected === index ? -1 : index)}
                >
                  <span className="ld-path-name">{item.name}</span>
                  <span className="ld-path-body">{item.body}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ld-sec" id="cohort" aria-labelledby="cohort-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.cohort.eyebrow}</p>
            <h2 className="ld-h2" id="cohort-title">
              {copy.cohort.title}
            </h2>
            {copy.cohort.paragraphs.map((paragraph) => (
              <p className="ld-sec-lede" key={paragraph}>
                {paragraph}
              </p>
            ))}
            <p className="ld-sec-lede">
              {copy.cohort.note} <Mail />
            </p>
          </div>
        </section>

        <section className="ld-sec" id="join" aria-labelledby="join-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.join.eyebrow}</p>
            <h2 className="ld-h2" id="join-title">
              {copy.join.title}
            </h2>
            <p className="ld-sec-lede">{copy.join.lede}</p>
            <SignupForm />
            <p className="ld-fallback">
              {copy.join.fallback} <Mail />
            </p>
          </div>
        </section>
      </main>
      <footer className="ld-foot" id="colophon">
        <div className="ld-foot-pin">
          <div className="ld-foot-copy">
            <p className="ld-eyebrow">{copy.footer.name}</p>
            <p className="ld-place">{copy.footer.place}</p>
            <p>
              <a className="ld-mail" href={`mailto:${copy.footer.email}`}>
                {copy.footer.email}
              </a>
            </p>
            <p className="ld-foot-paths">{copy.footer.paths}</p>
            <p className="ld-credit">{copy.footer.credit}</p>
          </div>
        </div>
      </footer>
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
