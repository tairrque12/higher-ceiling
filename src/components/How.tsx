import { copy } from "../copy";

export function How() {
  return (
    <section className="chapter" id="how" aria-labelledby="how-title">
      <h2 id="how-title">
        {copy.story.howTitle.map((line) => (
          <span className="line" key={line}>
            {line}
          </span>
        ))}
      </h2>
      <ul className="steps">
        {copy.story.how.map((line) => (
          <li className="reveal" key={line}>
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
