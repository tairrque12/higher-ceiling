import { copy } from "../copy";

export function WhyNow() {
  return (
    <section className="section" aria-labelledby="why-title">
      <div className="wrap spine">
        <span className="vline" aria-hidden="true" />
        <div className="why-grid">
          <p className="kicker">{copy.why.eyebrow}</p>
          <h2 id="why-title">{copy.why.title}</h2>
          <p className="why-body">{copy.why.body}</p>
        </div>
        <h3 className="steps-title">{copy.why.stepsTitle}</h3>
        <div className="timeline">
          <span className="hline" aria-hidden="true" />
          <ol>
            {copy.why.steps.map((step) => (
              <li key={step.n}>
                <span className="node" aria-hidden="true" />
                <p className="step-name">
                  <span className="num">{step.n}</span>
                  {step.name}
                </p>
                <p className="step-body">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
