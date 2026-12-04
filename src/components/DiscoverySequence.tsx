import { useEffect, useRef } from "react";
import { clamp, DISCOVERY_BEATS, discoveryAt, setDiscoveryVisual } from "@/brain/discovery";
import type { Study } from "@/brain/engraving";
import { setIgniteLevels } from "@/brain/ignite";
import { copy } from "@/copy";
import { ParticleStudy } from "./ParticleStudy";

export function DiscoverySequence() {
  const track = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const article = track.current,
      panel = sheet.current;
    if (!article || !panel) return;
    const root = document.documentElement;
    const captions = Array.from(panel.querySelectorAll<HTMLElement>("[data-caption]"));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-height: 540px)");
    let frame = 0;
    function update() {
      frame = 0;
      if (!article || !panel) return;
      const live = !reduce.matches && !compact.matches && root.dataset.tier !== "C";
      root.toggleAttribute("data-mind-live", live);
      const rect = article.getBoundingClientRect();
      root.toggleAttribute("data-mind-static", !live && rect.bottom > 0);
      const target = live ? panel.nextElementSibling : captions[captions.length - 1];
      if (target && target.id !== "strength") {
        document.getElementById("strength")?.removeAttribute("id");
        target.id = "strength";
        if (location.hash === "#strength") target.scrollIntoView();
      }
      const portion = live ? clamp(-rect.top / Math.max(1, article.offsetHeight - panel.offsetHeight)) : 0;
      const state = discoveryAt(portion, root.classList.contains("rq-paused"));
      article.dataset.beat = String(state.beat);
      for (const caption of captions) {
        caption.toggleAttribute("data-current", Number(caption.dataset.caption) === state.beat);
      }
      // Release the discovery pigment before the downstream timeline resumes.
      if (rect.bottom <= 0) {
        const quiet = discoveryAt(0);
        setDiscoveryVisual(quiet);
        setIgniteLevels(quiet.levels);
      } else {
        setDiscoveryVisual(state);
        setIgniteLevels(state.levels);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    const observer = new MutationObserver(schedule);
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-tier"] });
    const resize = new ResizeObserver(schedule);
    resize.observe(panel);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduce.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduce.removeEventListener("change", schedule);
      root.removeAttribute("data-mind-live");
      root.removeAttribute("data-mind-static");
      const quiet = discoveryAt(0);
      setDiscoveryVisual(quiet);
      setIgniteLevels(quiet.levels);
    };
  }, []);

  return (
    <section id="exposure" className="mind-track" ref={track} aria-labelledby="exposure-title">
      <div className="mind-sheet" ref={sheet}>
        <div className="mind-edition">
          <header className="mind-caption mind-intro" data-caption="-1" data-current="">
            <p className="mind-kicker">{copy.exposure.eyebrow}</p>
            <h2 id="exposure-title">{copy.exposure.title}</h2>
            <p className="mind-description">{copy.exposure.lede}</p>
          </header>
          {DISCOVERY_BEATS.map((beat, i) => (
            <article className="mind-caption" data-caption={i} key={beat.title}>
              <div className="mind-static-art" data-plate={i} aria-hidden="true" />
              <p className="mind-kicker">{copy.exposure.items[i].name}</p>
              <h3>{beat.title}</h3>
              <p className="mind-description">{copy.exposure.items[i].line}</p>
              <figure className="mind-study">
                <figcaption>{beat.signal}</figcaption>
                <ParticleStudy stage={i as Study} />
              </figure>
            </article>
          ))}
          <section
            id="strength"
            className="mind-caption mind-strength"
            data-caption="3"
            aria-labelledby="strength-title"
          >
            <div className="mind-static-art" data-plate="3" aria-hidden="true" />
            <p className="mind-kicker">When something clicks</p>
            <h2 id="strength-title">Find out what you're good at.</h2>
            <p className="mind-description">
              A strength starts to stand out when you get a chance to try something real. Notice what holds your
              attention, where you improve, and what you want to explore further.
            </p>
            <p className="mind-conclusion">That's a reason to go deeper, not a decision you have to make today.</p>
            <p className="ld-note">
              The brain animation is a visual metaphor for discovery, not an assessment of a student's abilities.
            </p>
          </section>
        </div>
        <div className="mind-art" aria-hidden="true" />
      </div>
      <div className="mind-strength-anchor" aria-hidden="true" />
    </section>
  );
}
