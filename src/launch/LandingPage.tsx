import { useEffect, useState } from "react";
import { captureProductEvent, PROGRAM_CTA_CLICKED } from "@/analytics/posthog";
import { launch, isLaunchRole, type LaunchRole } from "./content";
import { Doorway } from "./Doorway";
import { Foot, Head } from "./Chrome";
import { SignUp } from "./SignUp";

const cta = (name: string) => captureProductEvent(PROGRAM_CTA_CLICKED, { cta: name });

/** One small picture per role, drawn with the same frame and pencil. */
function RoleArt({ id }: { id: string }) {
  const art = {
    mentor: <><path d="M44 0h72v150H44Z" fill="#fff" /><path d="M52 112h34M52 78h44M52 40h56" stroke="#4a4d55" strokeWidth="5" strokeLinecap="round" /><path d="m104 34 46-26 9 14-46 26-14 2Z" fill="#ffb400" /><path d="m104 34 9 14-14 2Z" fill="#1c1a18" /></>,
    guide: <><path d="M14 124V60a62 62 0 0 1 124 0v64Z" fill="#fff" /><path d="M76 124 44 74M76 124V44M76 124l34-50" stroke="#4a4d55" strokeWidth="5" strokeLinecap="round" /><path d="m76 26 12 20H64ZM34 58l22 8-14 14ZM118 58l-8 22-14-14Z" fill="#f0603f" /><path d="M0 124h152v26H0Z" fill="#1c1a18" /></>,
    host: <><path d="M30 0h92v150H30Z" fill="#fff" /><path d="M42 12h68v138H42Z" fill="#a9defa" /><path d="M42 104q30-22 68-6v52H42Z" fill="#4fae74" /><path d="M110 12v138l36 0V-6Z" fill="#2456a6" /><circle cx="121" cy="82" r="5" fill="#ffd166" /></>,
    supporter: <><path d="M8 126h136v24H8Z" fill="#fff" /><path d="M32 98h96v28H32Z" fill="#ffd166" /><path d="M54 70h74v28H54Z" fill="#f0603f" /><path d="M80 42h48v28H80Z" fill="#2456a6" /><path d="M104 42V6l30 11-30 11" fill="#fff" stroke="#1c1a18" strokeWidth="4" strokeLinejoin="round" /></>,
  }[id];
  return <svg viewBox="0 0 160 150" aria-hidden="true">{art}</svg>;
}

export function LandingPage() {
  const { hero, why, stages, help, founder, questions } = launch;
  const [role, setRole] = useState<LaunchRole | null>(null);
  // Links to the old signup page still arrive at the form, with the role they named.
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("role");
    if (isLaunchRole(asked)) setRole(asked);
    else if (asked === "student") setRole("family");
    if (asked || /^\/join\/?$/.test(location.pathname)) document.getElementById("sign-up")?.scrollIntoView();
  }, []);

  return (
    <>
      <a className="skip" href="#sign-up">Skip to sign up</a>
      <Head home />
      <main>
        <div className="story">
          <div className="set"><Doorway /></div>
          <div className="steps">
            <section className="step hero">
              <h1>{hero.title}</h1>
              <p>{hero.lede}</p>
              <p className="ask">{hero.ask}</p>
              <div className="actions">
                <a className="btn btn-ink" href="#sign-up" onClick={() => cta("launch_hero")}>{hero.cta}</a>
                <a className="btn btn-line" href="#program">{hero.more}</a>
              </div>
              <p className="note">{hero.note}</p>
            </section>
            <section className="step why">
              <h2>{why.title}</h2>
              <p>{why.body}</p>
              <p className="turn">{why.turn}</p>
            </section>
            <div id="program">
              <h2 className="sr">{launch.programTitle}</h2>
              {stages.map((stage) => (
                <section className="step stage" key={stage.word} data-stage="">
                  <p className="when">{stage.when}</p>
                  <h3>{stage.word}</h3>
                  <p>{stage.body}</p>
                  <p className="you"><strong>{launch.youLabel}</strong>{stage.you}</p>
                </section>
              ))}
            </div>
          </div>
        </div>

        <section id="help" className="help" aria-labelledby="help-title">
          <div className="help-head">
            <h2 id="help-title">{help.title}</h2>
            <p className="lead">{help.lead}</p>
          </div>
          <ul>
            {help.roles.map((item) => (
              <li key={item.id}>
                <a href="#sign-up" onClick={() => { setRole(item.id); cta(`launch_${item.id}`); }}>
                  <RoleArt id={item.id} />
                  <h3>{item.name}</h3>
                  <p className="line">{item.line}</p>
                  <p>{item.body}</p>
                  <span className="go">{item.action}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="founder" aria-label="From the founder">
          <picture>
            <source type="image/webp" srcSet="/images/founder-tairrque-baker.webp" />
            <img src="/images/founder-tairrque-baker.jpg" alt={`${founder.name}, founder of Higher Ceiling`} width={800} height={1000} loading="lazy" />
          </picture>
          <figure>
            <blockquote>{founder.quote}</blockquote>
            <figcaption><strong>{founder.name}</strong>{founder.role}</figcaption>
          </figure>
        </section>

        <SignUp role={role} setRole={setRole} />

        <section className="questions" aria-labelledby="q-title">
          <h2 id="q-title">{questions.title}</h2>
          <div>{questions.items.map((item) => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
        </section>
      </main>
      <Foot />
    </>
  );
}
