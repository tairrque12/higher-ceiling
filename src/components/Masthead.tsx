import { copy } from "../copy";
import { PauseMotion } from "./PauseMotion";
import { ThemeToggle } from "./ThemeToggle";

export function Masthead() {
  return (
    <header className="mast" id="top">
      <div className="mast-inner">
        <a className="wordmark" href="#top">
          {copy.mast.wordmark}
        </a>
        <a className="mast-cta" href="#founding-list">
          {copy.mast.cta} <span className="arrow" aria-hidden="true">↗</span>
        </a>
        <div className="mast-tools">
          <ThemeToggle />
          <PauseMotion />
        </div>
      </div>
    </header>
  );
}
