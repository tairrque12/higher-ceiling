import { useEffect } from "react";
import { schedulePageLoadMetric } from "./analytics/metrics";
import { JoinPage } from "./join/JoinPage";
import { HomePage } from "./site/HomePage";
import { PrivacyPage } from "./site/PrivacyPage";
import "./site/fonts.css";
import "./site/site.css";

export function App({ path = typeof window === "undefined" ? "/" : window.location.pathname }: { path?: string }) {
  useEffect(() => schedulePageLoadMetric({ env: import.meta.env }), []);

  if (path === "/join" || path === "/join/") return <JoinPage />;
  if (path === "/privacy" || path === "/privacy/") return <PrivacyPage />;
  return <HomePage />;
}
