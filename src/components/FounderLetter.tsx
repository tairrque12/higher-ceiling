import { copy } from "@/copy";

export function FounderLetter() {
  return (
    <section className="ld-sec founder" id="founder" aria-labelledby="founder-title">
      <div className="founder-grid">
        <figure className="founder-photo rv">
          <picture>
            <source type="image/webp" srcSet="/images/founder-tairrque-baker.webp" />
            <img
              src="/images/founder-tairrque-baker.jpg"
              alt={copy.founder.alt}
              width={800}
              height={1000}
              loading="lazy"
            />
          </picture>
        </figure>
        <div className="founder-letter rv">
          <span className="ld-rule" aria-hidden="true" />
          <p className="ld-eyebrow">{copy.founder.eyebrow}</p>
          <h2 className="ld-h2" id="founder-title">
            {copy.founder.title}
          </h2>
          <p className="founder-body">{copy.founder.p1}</p>
          <p className="founder-body">{copy.founder.p2}</p>
          <p className="founder-sign">
            <b>{copy.founder.name}</b>
            <span>{copy.founder.role}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
