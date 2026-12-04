import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { copy } from "../copy";

const PATHS = copy.hero.paths;

export function Aperture() {
  const [shown, setShown] = useState(-1);
  const heldRef = useRef(-1);
  const compactRef = useRef(false);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      compactRef.current = media.matches;
    };
    sync();
    media.addEventListener("change", sync);
    const query = new URLSearchParams(window.location.search).get("open");
    if (query !== null && /^[0-3]$/.test(query)) {
      const index = Number(query);
      heldRef.current = index;
      setShown(index);
    }
    return () => media.removeEventListener("change", sync);
  }, []);

  function showHeld() {
    setShown(heldRef.current);
  }

  function onPointerEnter(event: PointerEvent<HTMLElement>, index: number) {
    if (event.pointerType === "mouse" && !compactRef.current) setShown(index);
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") showHeld();
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    showHeld();
  }

  function onClick(index: number) {
    heldRef.current = heldRef.current === index ? -1 : index;
    setShown(heldRef.current);
  }

  function onFocus(index: number) {
    if (!compactRef.current) setShown(index);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const key = event.key;
    if (key === "ArrowRight" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowUp") {
      event.preventDefault();
      const next = key === "ArrowRight" || key === "ArrowDown" ? (index + 1) % PATHS.length : (index + PATHS.length - 1) % PATHS.length;
      buttons.current[next]?.focus();
      if (compactRef.current) setShown(next);
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      heldRef.current = -1;
      setShown(-1);
    }
  }

  const status = shown < 0 ? copy.hero.fovRest : `${shown + 1} of 4 · ${PATHS[shown].name}`;

  return (
    <div className="aperture" id="paths" data-aperture data-open={shown >= 0 ? String(shown) : undefined}>
      <div className="ruler-meta">
        <span className="r02-mono">{copy.hero.fovLabel}</span>
        <span className="r02-mono fov" data-fov aria-live="polite" aria-atomic="true">
          {status}
        </span>
      </div>
      <div className="ruler" aria-hidden="true">
        {PATHS.map((path, index) => (
          <span key={path.name} className={shown === index ? "on" : undefined} />
        ))}
      </div>
      <div className="aperture-frame" role="group" aria-label={copy.hero.groupLabel} onPointerLeave={onPointerLeave} onBlur={onBlur}>
        {PATHS.map((path, index) => {
          const notesId = `path-notes-${index + 1}`;
          const open = shown === index;
          return (
            <article
              key={path.name}
              className={open ? "pane on" : "pane"}
              style={{ ["--pos" as string]: path.pos }}
              onPointerEnter={(event) => onPointerEnter(event, index)}
            >
              <button
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                className="pane-hit"
                aria-expanded={open}
                aria-controls={notesId}
                aria-label={`${path.name}. ${copy.hero.showVisit}`}
                onClick={() => onClick(index)}
                onFocus={() => onFocus(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
              />
              <div className="view">
                <img
                  src={path.src}
                  alt={path.alt}
                  width={768}
                  height={1024}
                  decoding="async"
                  fetchPriority={index === 0 ? "high" : undefined}
                />
                <span className="plate-mark" style={{ left: path.mark[0], top: path.mark[1] }} aria-hidden="true" />
              </div>
              <div className="notes" id={notesId} aria-hidden={open ? undefined : true}>
                <div className="notes-in">
                  <p className="r02-mono">{path.visit}</p>
                  <p className="note-title" role="heading" aria-level={2}>
                    {path.title}
                  </p>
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
              <div className="label">
                <span className="n">{index + 1}</span>
                <span className="t">{path.name}</span>
                <span className="plus" aria-hidden="true">
                  +
                </span>
              </div>
            </article>
          );
        })}
      </div>
      <div className="aperture-caption">
        <p className="r02-mono">{copy.hero.studies}</p>
        <p className="r02-mono">{copy.hero.equal}</p>
      </div>
    </div>
  );
}
