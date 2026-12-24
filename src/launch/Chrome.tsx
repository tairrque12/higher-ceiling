import { useEffect, useState } from "react";
import { privacyCopy } from "@/analytics/privacy";
import { onMotionChange, setStill, still } from "@/site/motion";
import { EMAIL } from "./content";

/** The mark is the line of light at the edge of the door. */
export function Mark() {
  return <a className="mark" href="/" aria-label="Higher Ceiling, home"><i aria-hidden="true" /><span>Higher</span> <span>Ceiling</span></a>;
}

export function Links() {
  const [paused, setPaused] = useState(false);
  useEffect(() => { const sync = () => setPaused(still()); sync(); return onMotionChange(sync); }, []);
  return (
    <ul>
      <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
      <li><a href="/privacy/">{privacyCopy.footerLink}</a></li>
      <li><button type="button" onClick={() => setStill(!still())}>{paused ? "Play motion" : "Pause motion"}</button></li>
    </ul>
  );
}
