import { copy } from "../copy";
import { Aperture } from "./Aperture";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="r02-wrap">
        <div className="hero-top">
          <p className="r02-mono hero-eyebrow">{copy.hero.eyebrow}</p>
          <p className="r02-mono hero-meta">{copy.hero.meta}</p>
        </div>
        <h1 id="hero-title">
          <span className="q">{copy.hero.headlineStart}</span> <span className="q">{copy.hero.headlineEnd}</span>
        </h1>
        <div className="deck">
          <p className="lead">{copy.hero.lead}</p>
          <p className="body">
            {copy.hero.body}
            <span className="then">{copy.hero.then}</span>
          </p>
          <div className="act">
            <a className="ink-btn" href="#founding-list">
              {copy.hero.cta} <span className="arr" aria-hidden="true">→</span>
            </a>
            <p className="micro">{copy.hero.ctaNote}</p>
            <p className="r02-mono meta-m">
              {copy.hero.metaPlace}
              <br />
              {copy.hero.metaFree}
            </p>
          </div>
        </div>
        <Aperture />
      </div>
    </section>
  );
}
