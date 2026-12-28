import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  captureProductEvent,
  GUIDE_CTA_CLICKED,
  GUIDE_FORM_STARTED,
  GUIDE_SHARE_CLICKED,
  GUIDE_SIGNUP_ERROR,
  GUIDE_SIGNUP_SUBMITTED,
  type GuideFormEntry,
  type GuideSignupErrorField,
} from "@/analytics/posthog";
import { privacyCopy } from "@/analytics/privacy";
import { buildPayload, emptyDetails, submitJoin, validateDetails } from "@/join/submit";
import { onMotionChange, setStill, still } from "@/site/motion";
import { beam, cover, edges, doorBox, onWall, panel, project, smooth, PANEL_SIZE, walk, walked } from "./camera";
import { After } from "./After";
import { Mark } from "./Chrome";
import { Others } from "./Others";
import { EMAIL, launch, splitName, working } from "./content";
import { HAND, inkRuns, measure, ROOM, type Room, type Stroke } from "./ink";
import { onReturn } from "./keys";
import { Signature } from "./Signature";
import { frameUrl, Stage, viewFor } from "./stage";

type Key = "name" | "email" | "work" | "offer";
type Errors = Partial<Record<Key, string>>;
type Phase = "closed" | "sending" | "opening" | "open";
const KEYS: Key[] = ["name", "email", "work", "offer"];
const { hero, mission, guides, who, founder, sign, signed } = launch;
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;


/** How far down inside its step an element starts, ignoring any movement. */
function topIn(step: HTMLElement, el: HTMLElement): number {
  let y = 0;
  for (let at: HTMLElement | null = el; at && at !== step && step.contains(at); at = at.offsetParent as HTMLElement | null) y += at.offsetTop;
  return y;
}

/** Words come closer with the wall but keep to their own margin: the left edge beside the door, the middle above it. */
function steady(wall: string, view: "wide" | "tall", w: number, page: HTMLElement): string {
  if (wall === "none") return wall;
  const [k = 1, , , , , y = 0] = wall.slice(7, -1).split(",").map(Number), soft = Math.sqrt(k);
  const keep = view === "wide" ? parseFloat(getComputedStyle(page).getPropertyValue("--gut")) || 0 : w / 2;
  return `matrix(${soft.toFixed(5)},0,0,${soft.toFixed(5)},${(keep * (1 - soft)).toFixed(2)},${(y * 0.5).toFixed(2)})`;
}

export function LandingPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  /** The field being filled in. Its answer counts once the visitor moves on. */
  const [writingIn, setWritingIn] = useState("");
  const balk = useRef(0);
  const letGo = useRef(0);
  const [settled, setSettled] = useState(false);
  const ctaPlacement = useRef<"hero" | "header" | null>(null);
  const formStarted = useRef(false);
  const arrivedViaJoin = useRef(typeof location !== "undefined" && /^\/join\/?$/.test(location.pathname));
  const resolveEntry = (): GuideFormEntry =>
    ctaPlacement.current ?? (arrivedViaJoin.current ? "join_link" : "scroll");
  const trackCta = (placement: "hero" | "header") => {
    ctaPlacement.current = placement;
    captureProductEvent(GUIDE_CTA_CLICKED, { placement });
  };
  const maybeFormStarted = () => {
    if (formStarted.current || phase !== "closed") return;
    formStarted.current = true;
    captureProductEvent(GUIDE_FORM_STARTED, { entry: resolveEntry() });
  };
  const validationErrorField = (next: Errors): GuideSignupErrorField => KEYS.find((k) => next[k]) ?? "form";
  const serverErrorField = (fieldErrors: Record<string, string>): GuideSignupErrorField => {
    if (fieldErrors.first || fieldErrors.last) return "name";
    if (fieldErrors.email) return "email";
    if (fieldErrors.field) return "work";
    return "form";
  };
  const [values, setValues] = useState<Record<Key, string>>({ name: "", email: "", work: "", offer: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [failed, setFailed] = useState("");
  const [phase, setPhase] = useState<Phase>("closed");
  const [emailed, setEmailed] = useState<boolean>();
  const [company, setCompany] = useState("");
  const [copied, setCopied] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [byHand, setByHand] = useState(false);
  const [saved, setSaved] = useState<string>();
  const [near, setNear] = useState(false);
  const [arrived, setArrived] = useState(false);
  /** The founder signs first: their name is on the door until the visitor steps up to it. */
  const [mine, setMine] = useState(false);
  /** The clear part of the door to sign on. On a phone that is between the title and the fields. */
  const [room, setRoom] = useState<Room>(ROOM);
  /** Someone who paused motion here before can turn it back on. A device set to reduce motion is left alone. */
  const [paused, setPaused] = useState(false);
  useEffect(() => { const sync = () => setPaused(still() && !matchMedia("(prefers-reduced-motion: reduce)").matches); sync(); return onMotionChange(sync); }, []);
  const closed = phase === "closed" || phase === "sending";
  const { first, last } = splitName(values.name);

  useEffect(() => {
    if (!canvas.current || !plate.current) return;
    const s = (stage.current = new Stage({ canvas: canvas.current, name: plate.current, still, onWalk: (u, view, w, h) => {
      // The name lives on the ceiling, so it shrinks as the ceiling passes overhead.
      page.current?.style.setProperty("--head", `${view === "wide" ? Math.round(Math.min(200, edges(view, w, h, u)[0])) : 0}px`);
      // On a phone the room dims behind the words between the opening and the form: a little above the door, more once they cross it.
      page.current?.style.setProperty("--shade", ((0.45 * smooth(u * 5 - 0.1) + 0.55 * smooth(u * 5 - 2)) * (1 - smooth(u * 5 - 4))).toFixed(3));
      if (!page.current?.classList.contains("pinned")) return;
      const pins = page.current.querySelectorAll<HTMLElement>("[data-step] > .pin");
      const last = pins.length - 1;
      const heads = [...pins].map((el) => el.querySelector<HTMLElement>("h1, h2")!), tops = heads.map((el, i) => topIn(pins[i]!, el));
      pins.forEach((el, i) => {
        const away = u * last - i;
        const seen = 1 - smooth((Math.abs(away) - 0.2) / 0.3);
        const wall = seen > 0 ? steady(onWall(view, w, h, i / last, u), view, w, page.current!) : "none";
        el.style.transform = wall;
        // Walking closer lifts the words. On a phone a headline is gone before it reaches the name and button above it.
        const m = view === "tall" && away > 0 && wall !== "none" ? wall.slice(7, -1).split(",").map(Number) : null, top = tops[i]!;
        heads[i]!.style.opacity = m ? Math.max(0, Math.min(1, (m[3]! * top + m[5]! - 58) / Math.max(8, top - 62))).toFixed(3) : "";
        el.style.setProperty("--seen", seen.toFixed(3));
        el.style.setProperty("--rise", smooth((away + 0.36) / 0.36).toFixed(4));
        el.toggleAttribute("data-on", seen > 0.5);
      });
    } }));
    return () => { s.destroy(); stage.current = null; };
  }, []);

  // Scrolling walks you toward the door.
  useEffect(() => {
    if (!closed) return;
    const steps = [...document.querySelectorAll<HTMLElement>("[data-step]")];
    let frame = 0;
    // Words stay on the wall only when every step fits the screen. Otherwise the page scrolls like any other.
    const fitPins = () => {
      const root = page.current; if (!root) return;
      const tall = canvas.current?.clientHeight || innerHeight;
      const [ceiling, floor] = edges(viewFor(innerWidth, tall), innerWidth, tall, 0);
      root.style.setProperty("--ceiling", `${Math.round(ceiling)}px`); root.style.setProperty("--floor", `${Math.round(innerHeight - floor)}px`);
      for (const [side, n] of Object.entries(doorBox(viewFor(innerWidth, tall), canvas.current?.clientWidth || innerWidth, tall))) root.style.setProperty(`--door-${side}`, `${n.toFixed(1)}px`);
      // On a computer the words stop short of the door, wherever it is by then. On a phone they sit above it or over it.
      steps.forEach((el, i) => {
        const view = viewFor(innerWidth, tall), u = i / (steps.length - 1), c = cover(view, innerWidth, tall, u);
        el.style.setProperty("--door-edge", view === "wide" ? `${Math.round(c.x + project(view, walk(view, u), [-0.5, 0, 1])[0] * c.scale)}px` : "none");
      });
      root.classList.add("pinned");
      // Error messages may push the form past the screen. That screen scrolls on, so opening a keyboard then must not change the whole page.
      const fits = steps.every((el) => { const step = el.querySelector<HTMLElement>(".step"); return !step || step.offsetHeight <= innerHeight + 1 || !!step.querySelector("[aria-invalid=true]"); });
      root.classList.toggle("pinned", fits && !still());
      const title = document.getElementById("sign-title"), fields = form.current, view = viewFor(innerWidth, tall);
      if (view === "wide" || !title || !fields) setRoom(ROOM);
      else {
        const c = cover(view, innerWidth, tall, 1), [tl, tr, br, bl] = panel(view, walk(view, 1)) as [number, number][], top = (tl![1] + tr![1]) / 2, unit = ((br![1] + bl![1]) / 2 - top) * c.scale / PANEL_SIZE.height;
        const at = (y: number) => (y - c.y - top * c.scale) / unit, step = title.parentElement!, lead = title.offsetParent === step ? 0 : step.offsetTop;
        const from = at(title.offsetTop - lead + title.offsetHeight + 8), to = at(fields.offsetTop - lead - 16);
        setRoom((old) => (Math.abs(old.top - from) + Math.abs(old.height - to + from) < 2 ? old : { top: from, height: to - from }));
      }
      if (!root.classList.contains("pinned")) root.querySelectorAll<HTMLElement>(".pin, .pin h1, .pin h2").forEach((el) => el.removeAttribute("style"));
    };
    const read = () => {
      frame = 0;
      const pinned = page.current?.classList.contains("pinned");
      const half = innerHeight / 2, last = steps.length - 1;
      const middles = steps.map((el, i) => {
        const r = el.getBoundingClientRect();
        if (pinned && i === 0) return r.top + half;
        if (pinned && i === last) return r.bottom - el.querySelector<HTMLElement>(".pin")!.offsetHeight + half;
        return r.top + r.height / 2;
      });
      const u = walked(middles, half);
      // Only a form made taller by its error messages scrolls under the header, which then needs its backing.
      page.current?.toggleAttribute("data-past", steps[last]!.querySelector(".pin")!.getBoundingClientRect().top < -8);
      stage.current?.walkTo(still() ? Math.round(u * last) / last : u);
      // The opening is only downloaded by people who reach the form.
      if (u > 0.86) stage.current?.prepare();
      setNear(u > 0.1 && u < 0.9);
      setArrived(u > 0.9);
      const here = u > 0.7 && u <= 0.9;
      setMine(here);
      if (!pinned) steps.forEach((el) => {
        const r = el.getBoundingClientRect();
        // Fades by how far its own edges are from the reading area, so a tall step never dims while it is read.
        const away = Math.max(0, r.top - innerHeight * 0.28, innerHeight * 0.72 - r.bottom) / innerHeight;
        el.style.setProperty("--seen", String(still() ? 1 : Math.max(0, 1 - away * 3.4)));
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    const refit = () => { fitPins(); ask(); };
    fitPins(); read();
    document.documentElement.setAttribute("data-live", "");
    document.fonts?.ready.then(refit, () => {});
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", refit);
    const off = onMotionChange(refit);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", refit); off(); };
  }, [closed]);

  // Links to the old signup page still arrive at the form.
  useEffect(() => { if (/^\/join\/?$/.test(location.pathname)) document.getElementById("sign")?.scrollIntoView({ behavior: "instant" }); }, []);

  // Each answer lets a little more light through the door, and opens the button a little further. The tall room keeps its own daylight.
  const answered: Record<Key, boolean> = { name: !!(first && last), email: /^\S+@\S+\.\S+$/.test(values.email.trim()), work: !!values.work.trim(), offer: !!values.offer.trim() };
  const landed = (key: Key) => answered[key] && writingIn !== key;
  // Nothing comes after the last field, so it counts while it is written.
  const done = KEYS.filter((key) => (key === "offer" ? answered.offer : landed(key))).length;
  useEffect(() => { stage.current?.glow(phase === "sending" ? 1.5 : closed ? done / 4 : 0); }, [done, phase, closed]);

  useBrowserLayoutEffect(() => { if (phase === "opening" || phase === "open") scrollTo({ top: 0, behavior: "instant" }); }, [phase]);
  useEffect(() => { if (phase === "open") thanks.current?.focus({ preventScroll: true }); }, [phase]);
  // A hand-drawn signature is framed by its own edges, so it sits centred on the wall.
  const inked = useMemo(() => {
    const all = strokes.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), m = HAND.pen * 2;
    const x = Math.min(...xs) - m, y = Math.min(...ys) - m, w = Math.max(...xs) - x + m, h = Math.max(...ys) - y + m;
    return { box: all.length ? `${x} ${y} ${w} ${h}` : "0 0 1 1" };
  }, [strokes]);
  // The words hang under the beam, wherever that is on this screen.
  useBrowserLayoutEffect(() => {
    if (closed) return;
    const hang = () => {
      const w = canvas.current?.clientWidth || innerWidth, h = canvas.current?.clientHeight || innerHeight;
      for (const [k, n] of Object.entries(beam(viewFor(w, h), w, h))) page.current?.style.setProperty(`--beam-${k}`, `${n.toFixed(1)}px`);
    };
    hang(); addEventListener("resize", hang);
    return () => removeEventListener("resize", hang);
  }, [closed]);
  const settle = () => { setSettled(true); stage.current?.finish(); };

  const set = (key: Key, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const show = (next: Errors) => {
    setErrors(next);
    const key = KEYS.find((k) => next[k]);
    if (key) form.current?.querySelector<HTMLElement>(`[name=${key}]`)?.focus();
  };

  /** A hand on the big door. The light stays a moment after letting go, while the walk begins. */
  const press = (on: boolean) => {
    clearTimeout(letGo.current);
    if (on) stage.current?.lean(true); else letGo.current = window.setTimeout(() => stage.current?.lean(false), 260);
  };
  /** Signing too early: the button and the door both push against the lock and settle, then the visitor is taken to what is missing. */
  const locked = (then: () => void) => {
    clearTimeout(balk.current);
    const face = form.current?.querySelector<HTMLElement>(".btn .leaf");
    if (still() || !face?.animate) return then();
    const turn = (deg: number) => ({ transform: `rotateY(${deg}deg)` });
    face.animate([{}, { ...turn(-20), offset: 0.3 }, { ...turn(0), offset: 0.55 }, { ...turn(-5), offset: 0.72 }, {}], { duration: 480, easing: "ease-out" });
    press(true); press(false);
    // Short enough that a phone still opens its keyboard for the tap.
    balk.current = window.setTimeout(then, 330);
  };
  useEffect(() => () => { clearTimeout(balk.current); clearTimeout(letGo.current); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (phase !== "closed") return;
    clearTimeout(balk.current);
    setFailed("");
    const details = { ...emptyDetails, first, last, email: values.email, field: values.work };
    const found = validateDetails(details);
    const next: Errors = {
      name: found.first || found.last ? working.nameError : undefined,
      email: values.email.trim() ? found.email : working.emailError,
      work: values.work.trim() ? undefined : working.workError,
      offer: values.offer.trim() ? undefined : working.offerError,
    };
    if (KEYS.some((k) => next[k])) {
      captureProductEvent(GUIDE_SIGNUP_ERROR, { reason: "validation", field: validationErrorField(next) });
      return locked(() => show(next));
    }
    setErrors({});
    setPhase("sending");
    const result = await submitJoin({ ...buildPayload("guide", [], details), offer: values.offer.trim(), company }, fetch, () => {});
    if (result.kind === "error") {
      captureProductEvent(GUIDE_SIGNUP_ERROR, {
        reason: result.errorReason,
        field: result.errorReason === "network" ? "form" : serverErrorField(result.fieldErrors),
      });
      const { first: f, last: l, email, field } = result.fieldErrors;
      setPhase("closed"); setFailed(result.message);
      show({ name: f || l, email, work: field });
      return;
    }
    setEmailed(result.emailed);
    setSaved(result.id);
    navigator.vibrate?.([14, 70, 34]);
    captureProductEvent(GUIDE_SIGNUP_SUBMITTED, {
      entry: resolveEntry(),
      signature: strokes.length > 0 ? "drawn" : "typed",
    });
    (document.activeElement as HTMLElement | null)?.blur();
    setPhase("opening");
    await stage.current?.swing(() => setPhase("open"));
    setPhase("open");
  }

  async function share() {
    const url = "https://higherceiling.org/";
    captureProductEvent(GUIDE_SHARE_CLICKED, { source: "pass_link" });
    try {
      if (navigator.share) await navigator.share({ title: "Higher Ceiling", text: `${hero.title} ${hero.turn}`, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); }
    } catch { /* closed the share sheet */ }
  }

  const input = (key: Key, label: string, type: string, autoComplete: string, max: number) => {
    const shared = { id: `s-${key}`, name: key, autoComplete, maxLength: max, value: values[key], enterKeyHint: key === "offer" ? "send" : "next", readOnly: phase !== "closed", onChange: (e: { target: { value: string } }) => set(key, e.target.value), "aria-required": true, "aria-invalid": errors[key] ? true : undefined, "aria-describedby": errors[key] ? `s-${key}-error` : undefined } as const;
    return (
    <div className="field" data-landed={(landed(key) && !errors[key]) || undefined}>
      <label htmlFor={`s-${key}`}>{label}</label>
      {key === "offer" ? <textarea rows={2} placeholder={working.offerHint} {...shared} /> : <input type={type} {...shared} />}
      {key === "name" && <button type="button" className="pen" onClick={() => { if (strokes.length) { setStrokes([]); setByHand(true); } else setByHand(!byHand); }}>{strokes.length ? working.clear : byHand ? working.typed : working.byHand}</button>}
      {errors[key] && <p className="error" id={`s-${key}-error`}>{errors[key]}</p>}
    </div>
    );
  };

  return (
    <div ref={page} className="page" data-phase={phase} data-settled={settled || undefined}>
      {closed && <a className="skip" href="#sign">{working.skipToSign}</a>}
      <div className="stage">
        <picture><source media="(max-aspect-ratio: 105/100)" srcSet={frameUrl("tall", "k0")} /><img src={frameUrl("wide", "k0")} alt="" width={1600} height={1000} fetchPriority="low" /></picture>
        <canvas ref={canvas} aria-hidden="true" />
        <Signature name={closed && mine ? founder.name : values.name} work={closed && mine ? "" : values.work} mine={closed && mine} house={!closed || arrived} room={closed ? room : ROOM} hush={closed && arrived} strokes={strokes} onStrokes={setStrokes} byHand={byHand} writing={closed && arrived} box={plate} />
      </div>
      <header className="top">
        <Mark />
        {closed && <p className="soon" data-gone={near || arrived ? "" : undefined}>{hero.soon}</p>}
        <a className="btn small" href="#sign" data-show={closed && near ? "" : undefined} tabIndex={closed && near ? undefined : -1} aria-hidden={!(closed && near)} onClick={() => trackCta("header")}><span className="leaf">{hero.cta}</span></a>
      </header>
      <main>
        {closed ? (
          <>
            <section className="stop" data-step=""><div className="pin"><div className="step hero">
              <div className="wall">
                <h1><span>Who opened</span> <span>the door for you?</span></h1>
                <p className="turn">{hero.turn}</p>
              </div>
              <div className="floor">
              <p>{hero.body}</p>
              </div>
              <a className="knock" href="#sign" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerLeave={() => press(false)} onPointerCancel={() => press(false)} onClick={() => trackCta("hero")}><span className="plaque">{hero.door.map((line) => <span key={line}>{`${line} `}</span>)}</span></a>
            </div></div></section>
            <section className="stop" data-step=""><div className="pin"><div className="step">
              <h2 className="say">{mission.title}</h2>
              <p className="large">{mission.body}</p>
              <p className="turn">{mission.turn}</p>
            </div></div></section>
            <section className="stop" data-step=""><div className="pin"><div className="step">
              <h2 className="big raise">{guides.title.map((line) => <span key={line}>{`${line} `}</span>)}</h2>
              <p className="helps"><span className="large">{guides.body}</span>{guides.lines.map((line) => <span key={line}> {line}</span>)}</p>
            </div></div></section>
            <section className="stop" data-step=""><div className="pin"><div className="step">
              <h2 className="fit">{who.title.map((line) => <span key={line}>{line} </span>)}</h2>
              <p className="large">{who.body}</p>
              <p className="turn">{who.turn}</p>
            </div></div></section>
            <section className="stop" data-step="" aria-labelledby="founder-title"><div className="pin"><div className="step founder">
              <h2 className="say" id="founder-title">{founder.title}</h2>
              <div>
                {founder.body.map((p) => <p className="large" key={p}>{p}</p>)}
                <p className="sr">{founder.name}, {founder.role}</p>
              </div>
            </div></div></section>
            <section className="stop" id="sign" data-step="" aria-labelledby="sign-title"><div className="pin"><div className="step sign">
              <h2 className="big" id="sign-title">{sign.title}</h2>
              <form ref={form} className="ph-no-capture" onSubmit={submit} onKeyDown={onReturn} onBlurCapture={() => setWritingIn("")} onFocusCapture={(e) => { setWritingIn((e.target as HTMLElement).getAttribute("name") ?? ""); if (e.target !== form.current) maybeFormStarted(); if (!arrived) document.getElementById("sign")?.scrollIntoView(); }} onInput={maybeFormStarted} noValidate>
                {input("name", sign.name, "text", "name", 90)}
                {input("email", sign.email, "email", "email", 120)}
                {input("work", sign.work, "text", "organization-title", 120)}
                {input("offer", sign.offer, "", "off", 600)}
                <div className="trap" aria-hidden="true"><label>Company<input tabIndex={-1} autoComplete="off" name="company" value={company} onChange={(e) => setCompany(e.target.value)} /></label></div>
                <p className="sr" role="status">{byHand && !strokes.length ? working.draw : ""}</p>
                <button className="btn" type="submit" data-done={done} aria-disabled={phase === "sending"}><span className="leaf">{phase === "sending" ? working.sending : sign.submit}</span></button>
                <p className="promise">{sign.note}</p>
                <p className="next-steps">{sign.next}</p>
                <p className="next-steps safety">{`${sign.safety} `}<a href={`mailto:${EMAIL}`}><span className="roomy">Write {EMAIL}</span><span className="tight">Write us</span></a>.</p>
                <p className="error" role="alert">{failed && <>{failed.replace(`, or write ${EMAIL}.`, "")}{failed.includes(EMAIL) && <>, or write <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</>}</>}</p>
              </form>
              <footer className="foot-line">
                <Others />
                {paused && <button type="button" className="aside" onClick={() => setStill(false)}>Play motion</button>}
                <a className="aside" href="/privacy/">{privacyCopy.footerLink}</a>
              </footer>
            </div></div></section>
          </>
        ) : (
          <section key="signed" className="step signed ph-no-capture" aria-labelledby="signed-title" hidden={phase !== "open"} onAnimationEnd={(e) => { if (e.animationName === "settled") setSettled(true); }}>
            <h1 id="signed-title" className="line-up" tabIndex={-1} ref={thanks}>{signed.line.map((line) => <span key={line}>{`${line} `}</span>)}</h1>
            <div className="wall-name" aria-hidden={strokes.length > 0 || undefined} style={{ "--w": Math.max(2.2, measure(values.name.trim())) } as CSSProperties}>
              {strokes.length > 0 ? <svg viewBox={inked.box} fill="none" strokeLinecap="round" strokeLinejoin="round">{strokes.flatMap(inkRuns).map((run, n) => <path key={n} d={run.d} strokeWidth={run.w} />)}</svg> : <p>{values.name.trim()}</p>}
            </div>
            {strokes.length > 0 && <p className="sr">{values.name.trim()}</p>}
            <p className="wall-work">{values.work.trim()}</p>
            <p className="large">{signed.body}</p>
            {emailed === true && <p>{working.emailed(values.email.trim())}</p>}
            {emailed === false && <p>{working.notEmailed}</p>}
            <p className="next"><a className="btn" href="#poster"><span className="leaf">{working.getPoster}</span></a></p>
          </section>
        )}
        {!closed && !settled && <button type="button" className="pass-by" onClick={settle}><span className="sr">{working.skip}</span></button>}
        {phase === "open" && <After name={values.name.trim()} work={values.work.trim()} strokes={strokes} details={{ ...emptyDetails, first, last, email: values.email, field: values.work }} offer={values.offer.trim()} id={saved}>
          <section className="pass" aria-labelledby="pass-title">
            <h2 id="pass-title">{signed.ask}</h2>
            <button type="button" className="btn quiet" onClick={share}><span className="leaf">{copied ? working.copied : signed.share}</span></button>
            <p className="sr" role="status">{copied ? working.copied : ""}</p>
          </section>
        </After>}
      </main>
    </div>
  );
}
