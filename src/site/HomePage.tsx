import { SiteFooter, SiteHeader, trackCta } from "./Chrome";
import { site, type Stage } from "./content";
import { Mentor, Student } from "./Figures";
import { Scene } from "./Scene";
import { StandUp } from "./StandUp";

function StageRoom({ stage }: { stage: Stage }) {
  return (
    <section className={`stage stage-${stage.id}`} aria-labelledby={`stage-${stage.id}`}>
      <p className="stage-when">{stage.when}</p>
      <StandUp as="h3" id={`stage-${stage.id}`} text={`${stage.when}: ${stage.word.charAt(0)}${stage.word.slice(1).toLowerCase()}`} wide={[stage.word]} wdth={stage.wdth} narrowWdth={Math.max(50, stage.wdth - 22)} caps kern={stage.id === "stay" ? 0.945 : 1} />
      <div className="stage-body">
        <p className="stage-promise">{stage.promise}</p>
        <ul>{stage.points.map((point) => <li key={point}>{point}</li>)}</ul>
        <p className="stage-finish">{stage.finish}</p>
      </div>
    </section>
  );
}

export function HomePage() {
  const { belief, mission, why, program, promise, tools, ask, involved, questions, start } = site;
  return (
    <>
      <a className="skip" href="#program">Skip to the program</a>
      <SiteHeader home />
      <main>
        <Scene />

        <section className="belief band">
          <StandUp text={belief.title} wide={belief.wide} narrow={belief.narrow} wdth={66} narrowWdth={62} />
          <p className="big">{belief.body}</p>
        </section>

        <section className="about band">
          <div className="mission">
            <h2>{mission.title}</h2>
            <p>{mission.body}</p>
          </div>
          <div className="why">
            <h2>{why.title}</h2>
            <div>{why.body.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
        </section>

        <div id="program" className="program">
          <div className="program-head band">
            <h2>{program.title}</h2>
            <p>{program.body}</p>
          </div>
          {program.stages.map((stage) => <StageRoom key={stage.id} stage={stage} />)}
          <section className="always band" aria-labelledby="always">
            <h3 id="always">{program.alwaysTitle}</h3>
            <dl>{program.always.map((item) => <div key={item.name}><dt>{item.name}</dt><dd>{item.body}</dd></div>)}</dl>
          </section>
        </div>

        <section className="promise band" aria-labelledby="promise">
          <h2 id="promise">{promise.title}</h2>
          <ul className="doors">
            {promise.items.map((item, i) => (
              <li key={item.name} className={`door door-${i + 1}`}>
                {i === 3 && <div className="door-people"><Mentor /><Student /></div>}
                <h3>{item.name}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="deal" aria-label="What students earn and what we ask">
          <div className="tools">
            <h2>{tools.title}</h2>
            <p>{tools.body}</p>
            <dl>
              {tools.rows.map((row) => <div key={row.name}><dt>{row.name}</dt><dd>{row.when}</dd></div>)}
            </dl>
            <p className="status">{tools.status}</p>
          </div>
          <div className="ask">
            <h2>{ask.title}</h2>
            <ul>{ask.items.map((item) => <li key={item}>{item}</li>)}</ul>
            <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("ask_apply")}>{site.hero.apply}</a>
          </div>
        </section>

        <section id="involved" className="involved" aria-labelledby="involved-title">
          <h2 id="involved-title">{involved.title}</h2>
          <ul>
            {involved.items.map((item) => (
              <li key={item.role}>
                <a href={`/join?role=${item.role}`} onClick={() => trackCta(`involved_${item.role}`)}>
                  <span className="inv-who">{item.who}</span>
                  <span className="inv-line">{item.line}</span>
                  <span className="inv-body">{item.body}</span>
                  <span className="inv-go">{item.action}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="questions" className="questions band" aria-labelledby="questions-title">
          <h2 id="questions-title">{questions.title}</h2>
          <div>
            {questions.items.map((item, i) => (
              <details key={item.q} open={i === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="start">
          <StandUp text={start.title} wide={start.wide} narrow={start.narrow} wdth={56} narrowWdth={58} />
          <div className="start-foot">
            <p>{start.body}</p>
            <div className="actions">
              <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("start_apply")}>{site.hero.apply}</a>
              <a className="btn btn-line" href="#involved" onClick={() => trackCta("start_partner")}>{site.hero.partner}</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
