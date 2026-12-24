import { hydrateRoot } from "react-dom/client";
import { initPostHog } from "./analytics/posthog";
import { App } from "#app";

initPostHog();

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
hydrateRoot(root, <App />);
