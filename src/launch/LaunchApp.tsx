import { useEffect } from "react";
import { schedulePageLoadMetric } from "@/analytics/metrics";
import { privacyCopy } from "@/analytics/privacy";
import { Links, Mark } from "./Chrome";
import { LandingPage } from "./LandingPage";
import "./launch.css";

/** While the site is gated, every address is the landing page except the privacy notice the form links to. */
export function App({ path = typeof window === "undefined" ? "/" : window.location.pathname }: { path?: string }) {
  useEffect(() => schedulePageLoadMetric({ env: import.meta.env }), []);
  if (path !== "/privacy" && path !== "/privacy/") return <LandingPage />;
  return (
    <>
      <header className="top"><Mark /></header>
      <main className="privacy">
        <h1>{privacyCopy.title}</h1>
        {[privacyCopy.form, privacyCopy.summary, privacyCopy.masking, privacyCopy.sale, privacyCopy.contact].map((p) => <p key={p}>{p}</p>)}
      </main>
      <footer className="foot"><Links /><p>{privacyCopy.footerNotice}</p></footer>
    </>
  );
}
