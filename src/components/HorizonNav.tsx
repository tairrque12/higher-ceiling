import { useEffect, useRef, useState } from "react";
import { copy } from "@/copy";
import { PauseMotion } from "./PauseMotion";

const destinations = [
  { id: "hero", label: "The Mission" },
  { id: "exposure", label: "The Experience" },
  { id: "founder", label: "The Founder" },
] as const;

export function HorizonNav() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.max(110, window.innerHeight * 0.3);
      let index = 0;
      destinations.forEach(({ id }, i) => {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= line) index = i;
      });
      setActive(index);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => { window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("hashchange", schedule); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menu.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      if (event.key !== "Tab") return;
      const items = [trigger.current, ...Array.from(menu.current?.querySelectorAll<HTMLElement>("a, button") ?? [])].filter((item): item is HTMLElement => !!item);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const onResize = () => { if (window.innerWidth > 1100) setOpen(false); };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => { document.body.style.overflow = prior; document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); };
  }, [open]);

  const links = (mobile = false) => destinations.map(({ id, label }, index) => (
    <a key={id} href={`#${id}`} aria-current={active === index ? "location" : undefined} onClick={() => { if (mobile) setOpen(false); }}>
      <span className="horizon-node" aria-hidden="true" /><span>{label}</span>
    </a>
  ));

  return <header className="ld-head horizon-head">
    <a className="ld-mark-link horizon-brand" href="#hero" aria-label="Higher Ceiling, back to top" onClick={() => setOpen(false)}><span>HIGHER</span>{" "}<span>CEILING</span></a>
    <nav className="horizon-nav" aria-label="Explore Higher Ceiling" data-active={active}>
      <div className="horizon-thread" aria-hidden="true"><i /></div>{links()}
    </nav>
    <div className="horizon-utility"><PauseMotion label={copy.pause} playLabel={copy.play} /><a className="ld-cta horizon-join" href="/join">{copy.cta}</a></div>
    <a className="horizon-compact-join" href="/join" aria-label={copy.cta}>Join</a>
    <button ref={trigger} className="horizon-menu-toggle" type="button" aria-expanded={open} aria-controls="horizon-mobile-menu" onClick={() => setOpen(value => !value)}>{open ? "Close" : "Menu"}<span aria-hidden="true">{open ? "×" : "+"}</span></button>
    {open && <div className="horizon-mobile-menu" id="horizon-mobile-menu" ref={menu}><nav aria-label="Explore Higher Ceiling"><p className="horizon-menu-kicker">Explore Higher Ceiling</p>{links(true)}</nav><a className="ld-cta horizon-mobile-join" href="/join">{copy.cta}</a><PauseMotion label={copy.pause} playLabel={copy.play} /></div>}
  </header>;
}
