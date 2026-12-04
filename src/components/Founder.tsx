import { copy } from "../copy";

export function Founder() {
  return (
    <section className="section founder" aria-labelledby="founder-title">
      <div className="wrap founder-grid">
        <figure className="portrait">
          <div className="portrait-slot" aria-hidden="true">
            TB
          </div>
          <figcaption>{copy.founder.sign}</figcaption>
        </figure>
        <div>
          <h2 id="founder-title">{copy.founder.title}</h2>
          {copy.founder.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="sign">{copy.founder.sign}</p>
        </div>
      </div>
    </section>
  );
}
