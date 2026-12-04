import { copy } from "../copy";
import { PauseMotion } from "./PauseMotion";

export function Colophon() {
  return (
    <footer className="colo">
      <div className="wrap">
        <p className="colo-label">{copy.colophon.label}</p>
        <div className="colo-grid">
          <p>
            <span>{copy.colophon.contactLabel}</span>
            <a href={`mailto:${copy.colophon.email}`}>{copy.colophon.email}</a>
          </p>
          <p>
            <span>{copy.colophon.cohortLabel}</span>
            <strong>{copy.colophon.cohort}</strong>
          </p>
          <p>
            <span>{copy.colophon.pathsLabel}</span>
            <strong>{copy.colophon.paths}</strong>
          </p>
          <p>
            <span>{copy.colophon.typeLabel}</span>
            <strong>{copy.colophon.type}</strong>
          </p>
        </div>
        <PauseMotion />
      </div>
    </footer>
  );
}
