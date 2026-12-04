import { useRef, type PointerEvent } from "react";
import { copy } from "../copy";
import { MarkField } from "./MarkField";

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

export function Hook() {
  const link = useRef<HTMLAnchorElement>(null);
  return (
    <section className="chapter hook" id="hook" aria-labelledby="hook-title">
      <MarkField />
      <div className="hook-copy">
        <h1 id="hook-title">
          {copy.story.hook.map((line, index) => (
            <span className={index === copy.story.hook.length - 1 ? "line accent-line" : "line"} key={line}>
              {line}
            </span>
          ))}
        </h1>
        <p className="chapter-action">
          <a
            ref={link}
            className="cta magnetic"
            href="#founding-list"
            onPointerMove={magnet}
            onPointerLeave={release}
          >
            {copy.mast.cta}
          </a>
        </p>
      </div>
      <figure className="hero-figure">
        <img
          src={copy.hero.paths[0].src}
          alt=""
          width={864}
          height={1152}
          decoding="async"
          loading="lazy"
        />
      </figure>
      <p className="scroll-cue" aria-hidden="true">
        Scroll
      </p>
    </section>
  );
}
