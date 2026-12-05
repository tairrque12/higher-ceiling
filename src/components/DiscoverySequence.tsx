import { useEffect, useRef } from "react";
import { clamp, captionFrame, DISCOVERY_BEATS, discoveryAt, setDiscoveryVisual } from "@/brain/discovery";
import type { Study } from "@/brain/engraving";
import { setIgniteLevels } from "@/brain/ignite";
import { clockArmed, clockY, onClock, onClockArm } from "@/brain/story/clock";
import { getGeo, onGeo } from "@/brain/story/geometry";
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
    let stopMotion = () => {};

    function writeCap(caption: HTMLElement, opacity: number, shift: number, hot: boolean) {
      const o = opacity.toFixed(4);
      const y = `${shift.toFixed(2)}px`;
      if (caption.style.getPropertyValue("--cap-o") !== o) caption.style.setProperty("--cap-o", o);
      if (caption.style.getPropertyValue("--cap-y") !== y) caption.style.setProperty("--cap-y", y);
      if (caption.hasAttribute("data-current") !== hot) caption.toggleAttribute("data-current", hot);
    }

    function update() {
      frame = 0;
      if (!article || !panel) return;
      const geo = getGeo();
      const live = !reduce.matches && !compact.matches && root.dataset.tier !== "C";
      const y = live && clockArmed() ? clockY() : window.scrollY;
      const staticVisible = !live && geo.trackTop + geo.trackHeight - y > 0;
      const portion = live ? clamp((y - geo.trackTop) / Math.max(1, geo.scrollable)) : 0;
      const still = root.classList.contains("rq-paused");
      const state = discoveryAt(Number.isFinite(portion) ? portion : 0, still);
      const run = geo.scrollable / 4.5;
      if (root.hasAttribute("data-mind-live") !== live) root.toggleAttribute("data-mind-live", live);
      if (root.hasAttribute("data-mind-static") !== staticVisible) root.toggleAttribute("data-mind-static", staticVisible);
      if (article.dataset.beat !== String(state.beat)) article.dataset.beat = String(state.beat);
      const target = live ? panel.nextElementSibling : captions[captions.length - 1];
      if (target && target.id !== "strength") {
        document.getElementById("strength")?.removeAttribute("id");
        target.id = "strength";
        if (location.hash === "#strength") target.scrollIntoView();
      }
      for (const caption of captions) {
        const index = Number(caption.dataset.caption);
        if (!live) {
          caption.style.removeProperty("--cap-o");
          caption.style.removeProperty("--cap-y");
          const current = index === state.beat;
          if (caption.hasAttribute("data-current") !== current) caption.toggleAttribute("data-current", current);
          continue;
        }
        const frameAt = captionFrame(y, geo.trackTop, run, index, still);
        writeCap(caption, frameAt.opacity, frameAt.shift, frameAt.opacity >= 0.5);
      }
      const past = geo.trackTop + geo.trackHeight - y <= 0;
      if (past) {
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

    function bindMotion() {
      stopMotion();
      if (clockArmed()) {
        const off = onClock(schedule);
        stopMotion = () => off();
      } else {
        window.addEventListener("scroll", schedule, { passive: true });
        stopMotion = () => window.removeEventListener("scroll", schedule);
      }
    }

    update();
    bindMotion();
    const offArm = onClockArm(() => {
      bindMotion();
      schedule();
    });
    const offGeo = onGeo(schedule);
    const observer = new MutationObserver(schedule);
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-tier"] });
    const resize = new ResizeObserver(schedule);
    resize.observe(panel);
    window.addEventListener("resize", schedule);
    reduce.addEventListener("change", schedule);
    compact.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      resize.disconnect();
      offArm();
      offGeo();
      stopMotion();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      reduce.removeEventListener("change", schedule);
      compact.removeEventListener("change", schedule);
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
          <header
            className="mind-caption mind-intro"
            data-caption="-1"
            data-current=""
            style={{ ["--cap-o" as string]: "1", ["--cap-y" as string]: "0px" }}
          >
            <p className="mind-kicker">{copy.exposure.eyebrow}</p>
            <h2 id="exposure-title">{copy.exposure.title}</h2>
            <p className="mind-description">{copy.exposure.lede}</p>
          </header>
          {DISCOVERY_BEATS.map((beat, i) => (
            <article className="mind-caption" data-caption={i} key={beat.title}>
              <div className="mind-static-art" data-plate={i} aria-hidden="true" />
              <p className="mind-kicker">{copy.exposure.items[i].name}</p>
              <h3>{copy.exposure.items[i].heading}</h3>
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
