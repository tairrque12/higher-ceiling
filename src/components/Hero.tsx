import { copy } from "../copy";

const ARCS = [
  "M78 546 C78 400 46 168 132 168",
  "M188 546 C150 300 176 168 262 168",
  "M318 546 C392 470 300 168 392 168",
  "M448 546 C548 340 470 168 562 168",
];

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="kicker">{copy.hero.eyebrow}</p>
          <h1 id="hero-title">{copy.hero.headline}</h1>
          <p className="tagline">{copy.hero.tagline}</p>
          <p className="lede">{copy.hero.sub}</p>
          <p className="hero-actions">
            <a className="btn" href="#founding-list">
              {copy.hero.cta}
            </a>
          </p>
          <p className="caption">{copy.hero.caption}</p>
        </div>
        <figure className="frame">
          <div className="frame-media">
            <span className="frame-kicker">{copy.hero.frameLabel}</span>
            <svg viewBox="0 0 640 700" role="img" aria-label="Four pathways rise to the same ceiling: College, Skilled Trades, Military, and Direct-to-Work.">
              <line className="ceiling" x1="40" y1="168" x2="600" y2="168" />
              <line className="ground" x1="40" y1="546" x2="600" y2="546" />
              {ARCS.map((d) => (
                <path key={d} d={d} />
              ))}
              {copy.hero.pathways.map((name, index) => (
                <text key={name} x={[132, 262, 392, 548][index]} y={604} textAnchor="middle">
                  {name}
                </text>
              ))}
            </svg>
          </div>
          <figcaption>{copy.hero.frameCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
