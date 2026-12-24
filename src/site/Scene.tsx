import { useEffect, useRef } from "react";
import { trackCta } from "./Chrome";
import { site } from "./content";
import { Mentor, Student } from "./Figures";
import { onMotionChange, still } from "./motion";
import { emWidth } from "./type";

/** Static size for the lines, used before the room starts and whenever motion is off. */
function Lines({ lines, className, wdth }: { lines: readonly string[]; className: string; wdth: number }) {
  return (
    <span className={className} aria-hidden="true">
      {lines.map((line) => (
        <span key={line} style={{ fontSize: `calc(100cqw / ${(emWidth(line, wdth) * 1.01).toFixed(3)})`, fontStretch: `${wdth}%` }}>{line}</span>
      ))}
    </span>
  );
}

export function Scene() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const sync = () => {
      stop?.();
      stop = undefined;
      if (still() || !document.documentElement.classList.contains("is-live")) return;
      void import("./room").then(({ startRoom }) => {
        if (gone || still() || stop) return;
        stop = startRoom(section);
      });
    };
    sync();
    const off = onMotionChange(sync);
    return () => { gone = true; off(); stop?.(); };
  }, []);
  const { hero, ceiling } = site;
  return (
    <section className="scene" ref={ref} aria-label="Introduction">
      <div className="scene-pin">
        <canvas aria-hidden="true" />
        <div className="figure fig-mentor"><Mentor /></div>
        <div className="figure fig-student"><Student /></div>
        <div className="hero">
          <h1>
            <span className="sr">{hero.h1}</span>
            <Lines className="wide" lines={hero.wide} wdth={64} />
            <Lines className="narrow" lines={hero.narrow} wdth={62} />
          </h1>
          <div className="hero-foot">
            <p>{hero.lede}</p>
            <p className="hero-facts">{hero.facts}</p>
            <div className="actions">
              <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("hero_apply")}>{hero.apply}</a>
              <a className="btn btn-line" href="#involved" onClick={() => trackCta("hero_partner")}>{hero.partner}</a>
              <a className="text-link" href="#program">{hero.how}</a>
            </div>
          </div>
        </div>
        <div className="definition">
          <h2 className="sr">{ceiling.title}</h2>
          <p>{ceiling.definition}</p>
          <p>{ceiling.detail}</p>
        </div>
        <ol className="beats">
          {ceiling.panels.map((panel) => (
            <li key={panel.answer}>
              <span className="quote">{panel.quote}</span>
              <span className="answer">{panel.answer}</span>
              <span className="how">{panel.how}</span>
            </li>
          ))}
        </ol>
        <div className="payoff">
          <p className="payoff-head">
            <span className="sr">{ceiling.payoff}</span>
            <Lines className="wide" lines={ceiling.payoffWide} wdth={60} />
            <Lines className="narrow" lines={ceiling.payoffNarrow} wdth={60} />
          </p>
          <p>{ceiling.job}</p>
        </div>
        <a className="scene-skip text-link" href="#paths">Skip ahead</a>
      </div>
    </section>
  );
}
