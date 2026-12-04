import { copy } from "../copy";
import { ThemeToggle } from "./ThemeToggle";

export function Masthead() {
  return (
    <header className="mast" id="top">
      <a className="brand" href="#top" aria-label={copy.mast.home}>
        <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="2" y="2" width="28" height="28" />
          <path className="sight" d="M11 16 H30" />
        </svg>
        <span className="wordmark">{copy.mast.wordmark}</span>
      </a>
      <div className="mast-tools">
        <ThemeToggle />
        <a className="cta" href="#founding-list">
          {copy.mast.cta}
        </a>
      </div>
    </header>
  );
}
