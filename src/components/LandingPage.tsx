import { useEffect, useSyncExternalStore } from "react";
import { copy } from "@/copy";
import { exposureIgnite, igniteHover, setIgniteHover, setIgniteLevels, subscribeIgniteHover } from "@/brain/ignite";
import { selectedPathway, setSelectedPathway, subscribePathway } from "@/brain/selection";
import { LandingStage } from "./LandingStage";
import { PauseMotion } from "./PauseMotion";
import { SignupForm } from "./SignupForm";

function Cta({ id }: { id?: string }) {
  return (
    <a id={id} className="ld-cta" href="#join">
      {copy.cta}
    </a>
  );
}

export function LandingPage() {
  const selected = useSyncExternalStore(subscribePathway, selectedPathway, () => -1);

  useEffect(() => {
    const update = () => {
      const mid = window.innerHeight * 0.42;
      const hero = document.getElementById("hero")?.getBoundingClientRect();
      const exposure = document.getElementById("exposure")?.getBoundingClientRect();
      const why = document.getElementById("why")?.getBoundingClientRect();
      const inHero = (hero?.bottom ?? 0) > mid;
      const inExposure = (exposure?.top ?? 1) < mid && (why?.top ?? 0) > mid;
      const current = selectedPathway();
      const buttons = [...document.querySelectorAll<HTMLElement>(".ld-exposure")];
      const entered = buttons.map((button) => button.getBoundingClientRect().top < window.innerHeight * 0.78);
      setIgniteLevels(
        exposureIgnite({
          active: inExposure || (inHero && current >= 0),
          selected: current,
          hover: igniteHover(),
          entered,
        }),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const offSelect = subscribePathway(update);
    const offHover = subscribeIgniteHover(update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      offSelect();
      offHover();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, button")) return;
      setSelectedPathway(-1);
      setIgniteHover(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="ld">
      <a className="ld-skip" href="#join">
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
              <Cta />
            </div>
          </div>
        </section>

        <section className="ld-sec" id="exposure" aria-labelledby="exposure-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.exposure.eyebrow}</p>
            <h2 className="ld-h2" id="exposure-title">
              {copy.exposure.title}
            </h2>
            <p className="ld-sec-lede">{copy.exposure.lede}</p>
            <div className="ld-exposure-list" role="group" aria-label={copy.exposure.eyebrow}>
              {copy.exposure.items.map((item, index) => (
                <button
                  key={item.id}
                  id={`exposure-${item.id}`}
                  type="button"
                  className="ld-exposure"
                  aria-pressed={selected === index}
                  onClick={() => setSelectedPathway(selected === index ? -1 : index)}
                  onMouseEnter={() => setIgniteHover(index)}
                  onMouseLeave={() => setIgniteHover(-1)}
                  onFocus={() => setIgniteHover(index)}
                  onBlur={() => setIgniteHover(-1)}
                >
                  <span className="ld-exposure-name">{item.name}</span>
                  <span className="ld-exposure-line">{item.line}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ld-sec" id="why" aria-labelledby="why-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.why.eyebrow}</p>
            <h2 className="ld-h2" id="why-title">
              {copy.why.title}
            </h2>
            <p className="ld-why">{copy.why.body}</p>
          </div>
        </section>

        <section className="ld-sec" id="mentor" aria-labelledby="mentor-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.mentor.eyebrow}</p>
            <h2 className="ld-h2" id="mentor-title">
              {copy.mentor.title}
            </h2>
            <p className="ld-note">{copy.mentor.label}</p>
            <ol className="ld-steps">
              {copy.mentor.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ld-sec" id="examples" aria-labelledby="examples-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.examples.eyebrow}</p>
            <h2 className="ld-h2" id="examples-title">
              {copy.examples.title}
            </h2>
            <p className="ld-note">{copy.examples.note}</p>
            <ul className="ld-examples">
              {copy.examples.items.map((item) => (
                <li key={item.name}>
                  <span className="ld-example-name">{item.name}</span>
                  <span className="ld-example-hint">{item.hint}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ld-sec" id="join" aria-labelledby="join-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.join.eyebrow}</p>
            <h2 className="ld-h2" id="join-title">
              {copy.join.title}
            </h2>
            <p className="ld-sec-lede">{copy.join.lede}</p>
            <div className="ld-join">
              <SignupForm />
              <aside className="ld-next" aria-label={copy.join.nextTitle}>
                <h3>{copy.join.nextTitle}</h3>
                <p>{copy.join.nextFamily}</p>
                <p>{copy.join.nextSupport}</p>
              </aside>
            </div>
            <p className="ld-fallback">
              {copy.join.fallback}{" "}
              <a className="ld-inline" href={`mailto:${copy.footer.email}`}>
                {copy.footer.email}
              </a>
              .
            </p>
          </div>
        </section>
      </main>
      <footer className="ld-foot" id="colophon">
        <div className="ld-foot-pin">
          <div className="ld-foot-copy">
            <p className="ld-motto">{copy.motto}</p>
            <p className="ld-foot-meta">{copy.footer.chapters}</p>
            <p>
              <a className="ld-mail" href={`mailto:${copy.footer.email}`}>
                {copy.footer.email}
              </a>
            </p>
            <p className="ld-credit">{copy.footer.credit}</p>
          </div>
        </div>
      </footer>
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
