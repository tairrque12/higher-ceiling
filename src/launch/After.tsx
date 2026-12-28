import { captureProductEvent, GUIDE_MATCH_SUBMITTED, GUIDE_POSTER_DOWNLOADED, GUIDE_SHARE_CLICKED } from "@/analytics/posthog";
import { privacyCopy } from "@/analytics/privacy";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { buildPayload, submitJoin, validateDetails, type Details } from "@/join/submit";
import { more, posterWords, splitName, working } from "./content";
import type { Stroke } from "./ink";
import { onReturn } from "./keys";
import { makePoster, POSTER } from "./poster";

/** After signing: a poster to keep, and optional answers that help match the guide with a student. */
export function After({ name, work, strokes, details, offer, id, children }: { name: string; work: string; strokes: Stroke[]; details: Details; offer: string; id: string | undefined; children: ReactNode }) {
  return <div className="after"><Poster name={name} work={work} strokes={strokes} />{children}{id && <Match details={details} offer={offer} id={id} />}</div>;
}

function Poster({ name, work, strokes }: { name: string; work: string; strokes: Stroke[] }) {
  const [made, setMade] = useState<{ url: string; file: File }>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [typed, setTyped] = useState("");
  const [opener, setOpener] = useState("");
  const print = useRef<HTMLDivElement>(null);
  const [handed, setHanded] = useState(false);
  const [started, setStarted] = useState(false);
  // The poster is handed over once it exists and the visitor has come to it.
  useEffect(() => {
    if (!made || handed || !print.current) return;
    const seen = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) setHanded(true); }, { threshold: 0.2 });
    seen.observe(print.current);
    return () => seen.disconnect();
  }, [made, handed]);
  useEffect(() => { if (!started) return; const wait = setTimeout(() => setStarted(false), 4000); return () => clearTimeout(wait); }, [started]);
  useEffect(() => { const wait = setTimeout(() => setOpener(typed.trim().replace(/\s+/g, " ")), 450); return () => clearTimeout(wait); }, [typed]);
  const canShare = useMemo(() => !!made && matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [made.file] }), [made]);
  useEffect(() => {
    let url = "", gone = false;
    setFailed(false);
    makePoster({ name, work, strokes, opener }).then((blob) => {
      if (gone) return;
      const slug = Object.values(splitName(name)).join(" ").normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      url = URL.createObjectURL(blob);
      setMade({ url, file: new File([blob], `higher-ceiling-${slug || "guide"}.jpg`, { type: "image/jpeg" }) });
    }).catch(() => { if (!gone) { setMade(undefined); setFailed(true); } });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [name, work, strokes, opener, tries]);
  return (
    <section className="poster" id="poster" aria-labelledby="poster-title">
      <div className="print ph-no-capture" ref={print} data-handed={handed || failed || undefined}>{made && <img src={made.url} width={POSTER.width} height={POSTER.height} alt={`${posterWords.line} Your signature on the opening door, with ${work} in large letters.${opener ? ` ${posterWords.thanks(opener)}` : ""}`} />}</div>
      <div>
        <h2 id="poster-title">{posterWords.title}</h2>
        <p>{failed ? posterWords.failed : posterWords.body}</p>
        {failed && <button type="button" className="btn" onClick={() => setTries((n) => n + 1)}><span className="leaf">{posterWords.again}</span></button>}
        {!failed && <div className="field ph-no-capture">
          <label htmlFor="opener">{posterWords.ask}</label>
          <input id="opener" type="text" autoComplete="off" maxLength={40} value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>}
        {made && <div className="row">
          <a className="btn" href={made.url} download={made.file.name} onClick={() => { captureProductEvent(GUIDE_POSTER_DOWNLOADED); setStarted(true); }}><span className="leaf">{started ? posterWords.started : posterWords.save}</span></a>
          {canShare && <button type="button" className="btn quiet" onClick={() => { captureProductEvent(GUIDE_SHARE_CLICKED, { source: "poster" }); navigator.share({ files: [made.file] }).catch(() => {}); }}><span className="leaf">{posterWords.share}</span></button>}
        </div>}
        <p className="sr" role="status">{started ? posterWords.started : ""}</p>
        <p className="note">{posterWords.privacy}</p>
      </div>
    </section>
  );
}

type Key = "location" | "phone" | "website";

/** The update replaces the first signup, so it carries the answer given at the door. */
function Match({ details, offer, id }: { details: Details; offer: string; id: string }) {
  const [v, setV] = useState<Record<Key, string>>({ location: "", phone: "", website: "" });
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [failed, setFailed] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state !== "idle") return;
    const form = event.currentTarget;
    const website = v.website.trim() && !/^https?:\/\//i.test(v.website.trim()) ? `https://${v.website.trim()}` : v.website.trim();
    const full = { ...details, phone: v.phone, website };
    const found = validateDetails(full);
    const next = { phone: found.phone, website: found.website && more.websiteError };
    setErrors(next); setFailed("");
    if (!Object.values(v).some((x) => x.trim())) { setFailed(more.empty); return; }
    const bad = next.phone ? "phone" : next.website ? "website" : "";
    if (bad) { form.querySelector<HTMLElement>(`[name=${bad}]`)?.focus(); return; }
    setState("sending");
    const result = await submitJoin({ ...buildPayload("guide", [], full), location: v.location.trim(), offer, update: id }, fetch, () => {});
    if (result.kind === "error") { setState("idle"); setErrors({ phone: result.fieldErrors.phone, website: result.fieldErrors.website }); setFailed(more.failed); return; }
    captureProductEvent(GUIDE_MATCH_SUBMITTED);
    setState("done");
  }

  const field = (key: Key, label: string, max: number, props: Record<string, string> = {}) => {
    const shared = { id: `m-${key}`, name: key, maxLength: max, value: v[key], readOnly: state === "sending", "aria-invalid": errors[key] ? true : undefined, "aria-describedby": errors[key] ? `m-${key}-error` : undefined, onChange: (e: { target: { value: string } }) => { setV((all) => ({ ...all, [key]: e.target.value })); setErrors((all) => ({ ...all, [key]: undefined })); setFailed(""); } } as const;
    return (
      <div className="field">
        <label htmlFor={`m-${key}`}>{label}</label>
        <input {...props} {...shared} />
        {errors[key] && <p className="error" id={`m-${key}-error`}>{errors[key]}</p>}
      </div>
    );
  };

  return (
    <section className="match ph-no-capture" aria-labelledby="match-title">
      <h2 id="match-title">{more.title}</h2>
      {state === "done" ? <p role="status">{more.done}</p> : <>
        <p>{more.body}</p>
        <form onSubmit={send} onKeyDown={onReturn} noValidate>
          {field("location", more.location, 120, { autoComplete: "address-level2" })}
          {field("phone", more.phone, 30, { type: "tel", autoComplete: "tel" })}
          {field("website", more.website, 190, { type: "url", inputMode: "url", autoComplete: "url" })}
          <button className="btn quiet" type="submit" aria-disabled={state === "sending"}><span className="leaf">{state === "sending" ? working.saving : more.send}</span></button>
          <p className="note"><a href="/privacy/">{privacyCopy.footerLink}</a></p>
          <p className="error" role="alert">{failed}</p>
        </form>
      </>}
    </section>
  );
}
