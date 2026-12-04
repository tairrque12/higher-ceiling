import { copy } from "../copy";
import { ThemeToggle } from "./ThemeToggle";

export function Masthead() {
  return (
    <header className="mast" id="top">
      <div className="r02-wrap mast-inner">
        <a className="brand" href="#top" aria-label={copy.mast.home}>
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter">
            <rect x="1" y="1" width="30" height="30" />
            <rect x="7" y="10" width="8" height="10" fill="currentColor" />
            <path d="M1 1 L7 10 M1 31 L7 20 M31 1 L15 10 M31 31 L15 20" />
            <path className="sight" d="M15 15 H31" />
          </svg>
          <span className="wordmark">{copy.mast.wordmark}</span>
        </a>
        <nav className="mast-nav" aria-label="Primary">
          <a href="#paths">{copy.mast.paths}</a>
          <a href="#how">{copy.mast.how}</a>
        </nav>
        <div className="mast-tools">
          <ThemeToggle />
          <a className="ink-btn" href="#founding-list">
            {copy.mast.cta} <span className="arr" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </header>
  );
}
