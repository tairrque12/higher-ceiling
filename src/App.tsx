import { BrainMoment } from "./components/BrainMoment";
import { CohortBand } from "./components/CohortBand";
import { Colophon } from "./components/Colophon";
import { Founder } from "./components/Founder";
import { Hero } from "./components/Hero";
import { Ledger } from "./components/Ledger";
import { Masthead } from "./components/Masthead";
import { WhyNow } from "./components/WhyNow";
import { copy } from "./copy";

export function App() {
  return (
    <>
      <a className="skip" href="#content">
        {copy.mast.skip}
      </a>
      <Masthead />
      <main id="content" tabIndex={-1}>
        <Hero />
        <div className="bridge" aria-hidden="true">
          <div className="bridge-inner" />
        </div>
        <div id="how" className="how-anchor" />
        <WhyNow />
        <BrainMoment />
        <Ledger />
        <CohortBand />
        <Founder />
      </main>
      <Colophon />
    </>
  );
}
