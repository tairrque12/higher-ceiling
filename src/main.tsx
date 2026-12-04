import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource-variable/source-serif-4/opsz-italic.css";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import { hydrateRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/base.css";
import "./styles/landing.css";

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
hydrateRoot(root, <App />);
