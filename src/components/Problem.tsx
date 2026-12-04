import { copy } from "../copy";

export function Problem() {
  return (
    <section className="chapter" id="problem" aria-labelledby="problem-title">
      <h2 id="problem-title">
        {copy.story.problemTitle.map((line) => (
          <span className="line" key={line}>
            {line}
          </span>
        ))}
      </h2>
      <p className="lede reveal">{copy.story.problem}</p>
    </section>
  );
}
