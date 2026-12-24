import { hydrateRoot } from "react-dom/client";
import { initPostHog } from "./analytics/posthog";
import { App } from "#app";

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
hydrateRoot(root, <App />);

// Analytics waits until the page is up, or the first touch, so it never slows the first view.
let started = false;
const start = () => { if (!started) { started = true; initPostHog(); } };
addEventListener("pointerdown", start, { once: true, capture: true });
addEventListener("keydown", start, { once: true, capture: true });
const soon = () => setTimeout(start, 600);
if (document.readyState === "complete") soon(); else addEventListener("load", soon, { once: true });
