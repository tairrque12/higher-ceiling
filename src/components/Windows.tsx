import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { copy } from "../copy";

const PATHS = copy.hero.paths;

function reducedNow() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("hc-reduce")
  );
}

export function Windows() {
  const [open, setOpen] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(reducedNow());
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    if (open === null || reduced) return;
    const root = document.getElementById(`path-notes-${open + 1}`);
    if (!root) return;
    let cancel = false;
    import("../landing/story-motion").then((module) => {
      if (!cancel) module.animateNotes(root);
    });
    return () => {
      cancel = true;
    };
  }, [open, reduced]);

  function toggle(index: number) {
    if (reduced) return;
    setOpen((current) => (current === index ? null : index));
    requestAnimationFrame(() => {
      buttons.current[index]?.closest("article")?.scrollIntoView({ block: "start", behavior: "auto" });
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      buttons.current[(index + 1) % PATHS.length]?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      buttons.current[(index + PATHS.length - 1) % PATHS.length]?.focus();
    } else if (event.key === "Escape") {
      setOpen(null);
    }
  }

  return (
    <section className="chapter windows" id="windows" aria-labelledby="windows-title">
      <h2 id="windows-title">
        {copy.story.windowsTitle.map((line) => (
          <span className="line" key={line}>
            {line}
          </span>
        ))}
      </h2>
      <div className="window-grid" role="group" aria-label={copy.story.windowsLabel}>
        {PATHS.map((path, index) => {
          const shown = reduced || open === index;
          const notesId = `path-notes-${index + 1}`;
          return (
            <article className={shown ? "window open" : "window"} key={path.name}>
              <button
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                className="window-hit"
                aria-expanded={shown}
                aria-controls={notesId}
                aria-label={`${path.name}. ${copy.story.showPath}`}
                onClick={() => toggle(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span className="frame">
                  <img src={path.src} alt={path.alt} width={864} height={1152} decoding="async" loading="lazy" />
                </span>
                <span className="window-name">{path.name}</span>
              </button>
              <div className="notes" id={notesId} aria-hidden={shown ? undefined : true}>
                <div className="notes-in">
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
              </div>
            </article>
          );
        })}
      </div>
      <p className="caption reveal">{copy.story.windowsNote}</p>
    </section>
  );
}
