import { copy } from "../copy";

export function Ledger() {
  return (
    <section className="section" aria-labelledby="clarity-title">
      <div className="wrap ledger">
        <h2 id="clarity-title">{copy.ledger.title}</h2>
        <dl>
          {copy.ledger.rows.map((row) => (
            <div key={row.t} className="row">
              <dt>{row.t}</dt>
              <dd>{row.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
