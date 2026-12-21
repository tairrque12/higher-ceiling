import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource-variable/geist/wght.css";
import { hydrateRoot } from "react-dom/client";
import { emitPageLoadMetric } from "./analytics/metrics";
import { initPostHog } from "./analytics/posthog";
import { App } from "./App";
import { loadDeferredFonts } from "./fonts/deferred";
import "./styles/base.css";
import "./styles/landing.css";

initPostHog();
void emitPageLoadMetric(undefined, { env: import.meta.env });

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
hydrateRoot(root, <App />);
loadDeferredFonts();
