import { CohortBand } from "./components/CohortBand";
import { Hook } from "./components/Hook";
import { How } from "./components/How";
import { LiveStory } from "./components/LiveStory";
import { Masthead } from "./components/Masthead";
import { Problem } from "./components/Problem";
import { Windows } from "./components/Windows";
import { copy } from "./copy";

export function App() {
  return (
    <>
      <a className="skip skip-live" href="#story">
        {copy.mast.skip}
      </a>
      <a className="skip skip-static" href="#content">
        {copy.mast.skip}
      </a>
      <Masthead />
      <LiveStory />
      <a className="sticky-cta cta" href="#founding-list">
        {copy.mast.cta}
      </a>
      <main id="content" tabIndex={-1}>
        <Hook />
        <Problem />
        <Windows />
        <How />
        <CohortBand />
      </main>
      <footer className="foot">
        <a href={`mailto:${copy.colophon.email}`}>{copy.colophon.email}</a>
      </footer>
    </>
  );
}
