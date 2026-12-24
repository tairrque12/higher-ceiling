import { SiteFooter, SiteHeader, trackCta } from "./Chrome";
import { site, type Stage } from "./content";
import { Mentor, Student } from "./Figures";
import { Place, Tool } from "./Places";
import { Scene } from "./Scene";
import { StandUp } from "./StandUp";

function StageRoom({ stage }: { stage: Stage }) {
  return (
    <section className={`stage stage-${stage.id}`} aria-labelledby={`stage-${stage.id}`}>
      <div className="stage-light" aria-hidden="true" />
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
  const { belief, paths, facts, mission, why, program, promise, tools, ask, founder, involved, applying, questions, start, hero } = site;
  return (
    <>
      <a className="skip" href="#paths">Skip the introduction</a>
      <SiteHeader home />
      <main>
        <Scene />

        <section id="paths" className="paths" aria-labelledby="paths-title">
          <div className="paths-head">
            <h2 id="paths-title">{paths.title}</h2>
            <p>{paths.lead}</p>
          </div>
          <ul className="views">
            {paths.items.map((item) => (
              <li key={item.id} className={`view view-${item.id}`}>
                <div className="view-art"><Place id={item.id} /></div>
                <h3>{item.name}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="facts band" aria-labelledby="facts-title">
          <div>
            <h2 id="facts-title">{facts.title}</h2>
            <p className="mission"><span className="sr">{mission.title}: </span>{mission.body}</p>
            <div className="actions">
              <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("facts_apply")}>{hero.apply}</a>
              <a className="btn btn-line" href="#involved" onClick={() => trackCta("facts_partner")}>{hero.partner}</a>
            </div>
          </div>
          <dl>{facts.items.map((item) => <div key={item.name}><dt>{item.name}</dt><dd>{item.body}</dd></div>)}</dl>
        </section>

        <div id="program" className="program">
          <div className="program-head band">
            <h2>{program.title}</h2>
            <p>{program.line} {program.body}</p>
            <ol className="climb">
              {program.stages.map((stage) => (
                <li key={stage.id}>
                  <a href={`#stage-${stage.id}`}>
                    <span>{stage.when}</span>
                    <strong>{stage.word.charAt(0) + stage.word.slice(1).toLowerCase()}</strong>
                    <span>{stage.promise}</span>
                  </a>
                </li>
              ))}
            </ol>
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
            <p>{tools.body} <strong>{tools.status}</strong></p>
            <ul>
              {tools.rows.map((row, i) => (
                <li key={row.name}><Tool index={i} /><h3>{row.name}</h3><p><span className="sr">Earned when a student: </span>{row.when}</p></li>
              ))}
            </ul>
          </div>
          <div className="ask">
            <h2>{ask.title}</h2>
            <ul>{ask.items.map((item) => <li key={item}>{item}</li>)}</ul>
            <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("ask_apply")}>{hero.apply}</a>
          </div>
        </section>

        <section id="story" className="founder band" aria-labelledby="story-title">
          <figure>
            <picture>
              <source type="image/webp" srcSet="/images/founder-tairrque-baker.webp" />
              <img src="/images/founder-tairrque-baker.jpg" alt={`${founder.name}, founder of Higher Ceiling`} width={800} height={1000} loading="lazy" />
            </picture>
          </figure>
          <div>
            <h2 id="story-title">{founder.title}</h2>
            {founder.body.map((p) => <p key={p}>{p}</p>)}
            <p className="founder-name"><strong>{founder.name}</strong><br />{founder.role}</p>
            <h3>{why.title}</h3>
            {why.body.map((p) => <p key={p} className="why">{p}</p>)}
          </div>
        </section>

        <section className="belief band">
          <StandUp text={belief.title} wide={belief.wide} narrow={belief.narrow} wdth={66} narrowWdth={62} />
          <p className="big">{belief.body}</p>
        </section>

        <section id="involved" className="involved" aria-labelledby="involved-title">
          <div className="involved-head">
            <h2 id="involved-title">{involved.title}</h2>
            <p>{involved.lead}</p>
          </div>
          <ul>
            {involved.items.map((item) => (
              <li key={item.role}>
                <a href={`/join?role=${item.role}`} onClick={() => trackCta(`involved_${item.role}`)}>
                  <span className="inv-door" aria-hidden="true"><i /></span>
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
              <a className="btn btn-ink" href="/join?role=student" onClick={() => trackCta("start_apply")}>{hero.apply}</a>
              <a className="btn btn-line" href="#involved" onClick={() => trackCta("start_partner")}>{hero.partner}</a>
            </div>
          </div>
          <h3 className="applying-title">{applying.title}</h3>
          <ol className="applying">{applying.steps.map((step) => <li key={step.name}><strong>{step.name}</strong>{step.body}</li>)}</ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
