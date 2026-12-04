import { useEffect, useSyncExternalStore } from "react";
import { copy } from "@/copy";
import { igniteHover, setIgniteHover, setIgniteLevels, subscribeIgniteHover } from "@/brain/ignite";
import { selectedPathway, setSelectedPathway, subscribePathway } from "@/brain/selection";
import { DISCOVERY_BEATS, clamp, discoveryState, setDiscoveryVisual } from "@/brain/discovery";
import { DiscoveryPlate } from "./DiscoveryPlate";
import { LandingStage } from "./LandingStage";
import { PauseMotion } from "./PauseMotion";
import { SignupForm } from "./SignupForm";

function Cta({ id }: { id?: string }) {
  return (
    <a id={id} className="ld-cta" href="#join">
      {copy.cta}
    </a>
  );
}

export function LandingPage() {
  const selected = useSyncExternalStore(subscribePathway, selectedPathway, () => -1);

  useEffect(() => {
    let frame=0;
    const update = () => {
      frame=0;
      const h=window.innerHeight;
      const hero=document.getElementById("hero")?.getBoundingClientRect();
      const exposure=document.getElementById("exposure")?.getBoundingClientRect();
      const why=document.getElementById("why")?.getBoundingClientRect();
      const inHero=(hero?.bottom??0)>h*.42;
      document.documentElement.toggleAttribute("data-hero-opening", (hero?.top ?? 0) > -h*.18);
      const active=(exposure?.top??h)<h*.7&&(why?.top??0)>h*.35;
      const current=selectedPathway();
      const beats=[...document.querySelectorAll<HTMLElement>(".ld-discovery-beat")];
      const progress=beats.map(el=>{const rect=(el.querySelector(".ld-discovery-copy")??el).getBoundingClientRect();return clamp((h*.9-rect.top)/(h*.5));});
      const strength=document.getElementById("strength")?.getBoundingClientRect();
      const strengthCopy=document.querySelector("#strength>.ld-sec-copy")?.getBoundingClientRect();
      const growth=strength&&strengthCopy?clamp((h*.9-strengthCopy.top)/(h*.48)):0;
      const paused=document.documentElement.classList.contains("rq-paused");
      const state=discoveryState(active?(paused?progress.map(v=>v>.5?1:0):progress):[0,0,0],active?(paused?(growth>.5?1:0):growth):0,active||inHero?current:-1,active||inHero?igniteHover():-1);
      setDiscoveryVisual(state);
      setIgniteLevels(state.levels);
      beats.forEach((el,i)=>el.toggleAttribute("data-entered",active&&progress[i]>.6));
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const motionObserver=new MutationObserver(schedule);
    motionObserver.observe(document.documentElement,{attributes:true,attributeFilter:["class","data-tier"]});
    const offSelect = subscribePathway(schedule);
    const offHover = subscribeIgniteHover(schedule);
    return () => {
      cancelAnimationFrame(frame);
      motionObserver.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      offSelect();
      offHover();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      setSelectedPathway(-1);
      setIgniteHover(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="ld">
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
          <LandingStage />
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
              <a className="ld-discovery-link" href="#exposure">See how it works <span aria-hidden="true">↓</span></a>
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
          <div className="ld-discovery-sequence">
            {DISCOVERY_BEATS.map((beat,index)=>(
              <article className="ld-discovery-beat" key={copy.exposure.items[index].id}>
                <DiscoveryPlate step={index} />
                <div className="ld-discovery-copy">
                  <button
                    id={`exposure-${copy.exposure.items[index].id}`}
                    type="button"
                    className="ld-exposure ld-discovery-control"
                    aria-pressed={selected===index}
                    onClick={()=>setSelectedPathway(selected===index?-1:index)}
                    onMouseEnter={()=>setIgniteHover(index)}
                    onMouseLeave={()=>setIgniteHover(-1)}
                    onFocus={()=>setIgniteHover(index)}
                    onBlur={()=>setIgniteHover(-1)}
                  >
                    <span className="ld-discovery-meta"><span>{copy.exposure.items[index].name}</span><span aria-hidden="true">↗</span></span>
                    <span className="ld-discovery-title">{beat.title}</span>
                    <span className="ld-discovery-description">{beat.description}</span>
                  </button>
                  <div className="ld-discovery-signal"><span aria-hidden="true"/>{beat.signal}</div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ld-sec ld-strength" id="strength" aria-labelledby="strength-title">
          <DiscoveryPlate step={3} />
          <div className="ld-sec-copy">
            <p className="ld-eyebrow">When something clicks</p>
            <h2 className="ld-h2" id="strength-title">Find out what you're good at.</h2>
            <p className="ld-sec-lede">A strength starts to stand out when you get a chance to try something real. Notice what holds your attention, where you improve, and what you want to explore further.</p>

            <p className="ld-strength-conclusion">That's a reason to go deeper, not a decision you have to make today.</p>
            <p className="ld-note">The brain animation is a visual metaphor for discovery, not an assessment of a student's abilities.</p>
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
            <ul className="ld-examples">
              {copy.examples.items.map((item) => (
                <li key={item.name}>
                  <span className="ld-example-name">{item.name}</span>
                  <span className="ld-example-hint">{item.hint}</span>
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
            <p className="ld-credit">{copy.footer.credit}</p>
          </div>
        </div>
      </footer>
      <div className="ld-grain" aria-hidden="true" />
    </div>
  );
}
