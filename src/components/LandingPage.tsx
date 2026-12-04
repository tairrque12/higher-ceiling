import { useState } from "react";
import "./Ascent.css";
import { copy } from "@/copy";
import { Ascent } from "./Ascent";
import { PauseMotion } from "./PauseMotion";
import { SignupForm } from "./SignupForm";

function PathArt({index}:{index:number}){
  return <svg className="ascent-path-art" viewBox="0 0 240 180" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.3" opacity=".35"><path d="M20 148 L120 92 L220 148 L120 172 Z M20 148 V60 L120 10 L220 60 V148 M120 10 V92"/></g>
    <g fill="currentColor" opacity=".8">
      {index===0?<><path d="M60 112 L120 78 L180 112 L120 145 Z"/><path d="M70 67 L120 42 L170 67 L120 93 Z"/><path d="M115 91 H125 V127 H115 Z"/></>:index===1?<><path d="M64 100 L126 65 L182 97 L120 135 Z"/><path d="M66 105 L76 111 V143 H66 Z M166 108 L176 102 V134 H166 Z"/><circle cx="122" cy="83" r="15"/></>:index===2?<><path d="M120 45 L153 82 L185 91 L184 102 L136 94 L126 132 L114 132 L104 94 L56 102 L55 91 L87 82 Z"/><path d="M95 135 H145 V141 H95 Z"/></>:<><path d="M67 96 L120 65 L173 96 L120 128 Z M67 100 L117 131 V150 L67 120 Z M123 131 L173 100 V120 L123 150 Z"/><path d="M120 28 L148 44 L120 60 L92 44 Z"/></>}
    </g>
  </svg>;
}

function Cta({ id }: { id?: string }) {
  return (
    <a id={id} className="ld-cta" href="#join">
      {copy.cta}
    </a>
  );
}

export function LandingPage() {
  const [selected, setSelected] = useState(-1);

  return (
    <div className="ld ascent-page">
      <a className="ld-skip" href="#join">
        {copy.skip}
      </a>
      <header className="ld-head">
        <a className="ld-mark-link" href="/" aria-label={copy.wordmarkLabel}>
          {copy.wordmark}
        </a>
        <Cta id="header-join" />
      </header>
      <PauseMotion label={copy.pause} playLabel={copy.play} />
      <main id="main">
        <section className="ld-hero" id="hero" aria-labelledby="ld-h1">
          <Ascent hero />
          <div className="ld-copy">
            <h1 className="ld-h1" id="ld-h1">
              {copy.hero.h1}
            </h1>
            <p className="ld-lede">{copy.hero.lede}</p>
            <div className="ld-audience">
              {copy.hero.audiences.map((item) => (
                <p key={item.who}>
                  <b>{item.who}</b>
                  <span>{item.line}</span>
                </p>
              ))}
            </div>
            <div className="ld-actions">
              <Cta />
              <a className="ascent-secondary" href="#exposure">Explore the fellowship ↓</a>
            </div>
          </div>
        </section>

        <section className="ld-sec" id="exposure" aria-labelledby="exposure-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.exposure.eyebrow}</p>
            <h2 className="ld-h2" id="exposure-title">
              {copy.exposure.title}
            </h2>
            <p className="ld-sec-lede">{copy.exposure.lede}</p>
          </div>
          <div className="ascent-journey">
            <div className="ascent-sticky"><Ascent /></div>
            <div className="ascent-chapters">
              {copy.exposure.items.slice(0, 3).map((item,index) => (
                <article key={item.id} className="ascent-chapter">
                  <span className="ascent-index">{index+1} / Firsthand exposure</span>
                  <h3>{["See the work.","Shadow the work.","Try the work."][index]}</h3>
                  <p>{item.line}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ld-sec" id="why" aria-labelledby="why-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.why.eyebrow}</p>
            <h2 className="ld-h2" id="why-title">
              {copy.why.title}
            </h2>
            <p className="ld-why">{copy.why.body}</p>
          </div>
        </section>

        <section className="ld-sec" id="mentor" aria-labelledby="mentor-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.mentor.eyebrow}</p>
            <h2 className="ld-h2" id="mentor-title">
              {copy.mentor.title}
            </h2>
            <p className="ld-note">{copy.mentor.label}</p>
            <ol className="ld-steps">
              {copy.mentor.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ld-sec" id="examples" aria-labelledby="examples-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.examples.eyebrow}</p>
            <h2 className="ld-h2" id="examples-title">
              {copy.examples.title}
            </h2>
            <p className="ld-note">{copy.examples.note}</p>
            <ul className="ld-examples ascent-paths">
              {copy.examples.items.map((item,index) => (
                <li key={item.name}>
                  <PathArt index={index}/>
                  <button type="button" aria-controls={`ascent-path-${index}`} aria-expanded={selected===index} onClick={()=>setSelected(selected===index?-1:index)}>
                    <span className="ld-example-name">{item.name}</span><span aria-hidden="true">{selected===index?"−":"+"}</span>
                  </button>
                  <p id={`ascent-path-${index}`} className="ld-example-hint" hidden={selected!==index}>{item.hint}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ld-sec" id="join" aria-labelledby="join-title">
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">{copy.join.eyebrow}</p>
            <h2 className="ld-h2" id="join-title">
              {copy.join.title}
            </h2>
            <p className="ld-sec-lede">{copy.join.lede}</p>
            <div className="ld-join">
              <SignupForm />
              <aside className="ld-next" aria-label={copy.join.nextTitle}>
                <h3>{copy.join.nextTitle}</h3>
                <p>{copy.join.nextFamily}</p>
                <p>{copy.join.nextSupport}</p>
              </aside>
            </div>
            <p className="ld-fallback">
              {copy.join.fallback}{" "}
              <a className="ld-inline" href={`mailto:${copy.footer.email}`}>
                {copy.footer.email}
              </a>
              .
            </p>
          </div>
        </section>
      </main>
      <footer className="ld-foot" id="colophon">
        <div className="ld-foot-pin">
          <div className="ld-foot-copy">
            <p className="ld-motto">{copy.motto}</p>
            <p className="ld-foot-meta">{copy.footer.chapters}</p>
            <p>
              <a className="ld-mail" href={`mailto:${copy.footer.email}`}>
                {copy.footer.email}
              </a>
            </p>

          </div>
        </div>
      </footer>
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
