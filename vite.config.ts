import fs from "node:fs";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { nextStep, validateInterest } from "./src/interest/schema.ts";

/** The site is gated behind the landing page. `FULL_SITE=true` builds the full site instead. */
const FULL_SITE = process.env.FULL_SITE === "true";

function fullSiteHead(): Plugin {
  return {
    name: "full-site-head",
    transformIndexHtml: { order: "pre", handler: () => fs.readFileSync(new URL("./index.full.html", import.meta.url), "utf8") },
  };
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function interestApi(): Plugin {
  const handle = (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    const url = req.url?.split("?")[0];
    if (url !== "/api/interest") return next();
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ ok: false, errors: { form: "Use POST." } }));
      return;
    }
    void readBody(req).then((raw) => {
      let body: unknown;
      try {
        body = JSON.parse(raw || "{}");
      } catch {
        res.statusCode = 400;
        res.setHeader("content-type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: false, errors: { form: "Send JSON." } }));
        return;
      }
      const result = validateInterest(body);
      if (!result.ok) {
        res.statusCode = 400;
        res.setHeader("content-type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: false, errors: result.errors }));
        return;
      }
      const message = nextStep(result.spam ? "supporter" : result.value.involvement);
      res.statusCode = 200;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.setHeader("cache-control", "no-store");
      res.end(JSON.stringify({ ok: true, stored: false, message }));
    }).catch(() => {
      res.statusCode = 400;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ ok: false, errors: { form: "Send JSON." } }));
    });
  };
  return {
    name: "interest-api",
    configureServer(server) {
      server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle);
    },
  };
}

export default defineConfig({
  plugins: [react(), interestApi(), ...(FULL_SITE ? [fullSiteHead()] : [])],
  resolve: {
    alias: { "#app": fileURLToPath(new URL(FULL_SITE ? "./src/App.tsx" : "./src/launch/LaunchApp.tsx", import.meta.url)), "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    modulePreload: false,
  },
});
