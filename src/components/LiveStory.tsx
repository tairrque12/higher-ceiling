import { useEffect, useRef, type PointerEvent } from "react";
import { copy } from "../copy";

function magnet(event: PointerEvent<HTMLAnchorElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - box.left - box.width / 2) * 0.28;
  const y = (event.clientY - box.top - box.height / 2) * 0.45;
  event.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
}

function release(event: PointerEvent<HTMLAnchorElement>) {
  event.currentTarget.style.transform = "";
}

export function LiveStory() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = document.querySelector(".sticky-cta");
    const close = document.getElementById("founding-list");
    if (!bar || !close) return;
    const observer = new IntersectionObserver(
      ([entry]) => bar.classList.toggle("is-clear", entry.isIntersecting),
      { threshold: 0.08 },
    );
    observer.observe(close);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("hc-reduce")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvasEl = canvas.current;
    const overlayEl = overlay.current;
    if (!canvasEl || !overlayEl) return;
    let stop = () => {};
    let alive = true;
    import("../landing/live-scroll").then((mod) => {
      if (!alive) return;
      stop = mod.mountLive(canvasEl, overlayEl);
    });
    return () => {
      alive = false;
      stop();
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="live-canvas" aria-hidden="true" />
      <div ref={overlay} id="story" className="live-overlay" tabIndex={-1}>
        <section className="beat beat-hook" data-beat="hook" aria-labelledby="live-hook">
          <h1 id="live-hook">
            {copy.story.hook.map((line, index) => (
              <span className={index === copy.story.hook.length - 1 ? "line accent-line" : "line"} key={line}>
                {line}
              </span>
            ))}
          </h1>
          <p className="chapter-action">
            <a className="cta magnetic" href="#founding-list" onPointerMove={magnet} onPointerLeave={release}>
              {copy.mast.cta}
            </a>
          </p>
        </section>

        <section className="beat beat-problem" data-beat="problem" aria-labelledby="live-problem">
          <h2 id="live-problem">
            {copy.story.problemTitle.map((line) => (
              <span className="line" key={line}>
                {line}
              </span>
            ))}
          </h2>
          <p className="lede">{copy.story.problem}</p>
        </section>

        <section className="beat beat-windows" data-beat="windows" aria-labelledby="live-windows">
          <h2 id="live-windows">
            {copy.story.windowsTitle.map((line) => (
              <span className="line" key={line}>
                {line}
              </span>
            ))}
          </h2>
          <div
            className="live-paths"
            role="group"
            aria-label={copy.story.windowsLabel}
            onKeyDown={(event) => {
              const current = (event.target as HTMLElement).closest<HTMLElement>("[data-path]");
              if (!current) return;
              const links = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-path]")];
              const index = links.indexOf(current);
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                links[(index + 1) % links.length]?.focus();
              } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                links[(index - 1 + links.length) % links.length]?.focus();
              }
            }}
          >
            {copy.hero.paths.map((path, index) => (
              <button key={path.name} type="button" className="path-link" data-path={index}>
                {path.name}
              </button>
            ))}
          </div>
          {copy.hero.paths.map((path, index) => (
            <div className="live-notes" data-notes={index} key={path.name} hidden>
              <h3>{path.title}</h3>
              <dl>
                <dt>{copy.hero.see}</dt>
                <dd>{path.see}</dd>
                <dt>{copy.hero.ask}</dt>
                <dd>{path.ask}</dd>
                <dt>{copy.hero.learn}</dt>
                <dd>{path.learn}</dd>
              </dl>
            </div>
          ))}
          <p className="caption">{copy.story.windowsNote}</p>
        </section>

        <section className="beat beat-how" data-beat="how" aria-labelledby="live-how">
          <h2 id="live-how">
            {copy.story.howTitle.map((line) => (
              <span className="line" key={line}>
                {line}
              </span>
            ))}
          </h2>
          <ol className="how-lines">
            {copy.story.how.map((line, index) => (
              <li data-step={index} key={line}>
                {line}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
