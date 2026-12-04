// Deploy contract for the built site (runs at the end of `npm run build`).
// Guards the "unstyled page" bug: a missing /assets/* file used to come back as
// the homepage HTML (200) with `immutable`, so Cloudflare cached HTML as JS/CSS for a year.
//   1. unknown /assets/* -> real 404 (not HTML-200), never immutable
//   2. every real hashed file -> long immutable cache
//   3. HTML routes -> revalidated on every visit
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseHeaders, headersFor, IMMUTABLE } from "./lib/pages-headers.mjs";

const dist = path.resolve(process.env.DIST_DIR || "dist");
const read = (p) => fs.readFileSync(path.join(dist, p), "utf8");
const exists = (p) => fs.existsSync(path.join(dist, p));
const rules = () => parseHeaders(read("_headers"));
const hashed = () => fs.readdirSync(path.join(dist, "assets")).filter((f) => f !== "404.html");
const cc = (pathname) => headersFor(rules(), pathname)["cache-control"] || "";

test("dist exists and was produced by the full build", () => {
  assert.ok(exists("index.html") && exists("_headers"), "run `npm run build` first");
  assert.ok(hashed().length > 0, "dist/assets has no files");
});

test("(1) a custom 404 lives in assets/ so unmatched /assets/* is a real 404", () => {
  assert.ok(exists("assets/404.html"), "dist/assets/404.html is missing: Pages would serve index.html with 200");
  const html = read("assets/404.html");
  assert.doesNotMatch(html, /<script/i, "assets/404.html must be inert (no app shell, no scripts)");
  assert.doesNotMatch(html, /id=["']root["']/, "assets/404.html must not be the SPA shell");
});

test("(1) no top-level 404.html, _redirects or _routes.json that changes fallback behaviour", () => {
  assert.ok(!exists("404.html"), "a top-level 404.html turns every unknown URL into a 404 (changes the SPA fallback)");
  assert.ok(!exists("_redirects"), "_redirects is not part of this contract; review before adding");
  assert.ok(!exists("_routes.json"), "_routes.json is not part of this contract; review before adding");
});

test("(1) unknown /assets/* files are never immutable or cacheable long-term", () => {
  for (const missing of [
    "/assets/index-qcc2YA8h.js",
    "/assets/definitely-missing.js",
    "/assets/index-x3rZCNo.css",
    "/assets/nested/missing.woff2",
    "/assets/404.html",
  ]) {
    const value = cc(missing);
    assert.doesNotMatch(value, /immutable|max-age=[1-9]/, `${missing} -> "${value}"`);
    assert.equal(value, "no-store", `${missing} should be no-store`);
  }
});

test("(1) no Pages Function intercepts /assets/*", () => {
  assert.ok(!fs.existsSync(path.resolve("functions/assets")), "functions/assets would make every asset request a Function invocation");
});

test("(2) every real hashed file gets exactly one immutable value (no joined directives)", () => {
  for (const file of hashed()) {
    assert.equal(cc(`/assets/${file}`), IMMUTABLE, file);
  }
});

test("(2) every asset the HTML references is a real file with an immutable rule", () => {
  for (const page of ["index.html", "join/index.html"]) {
    const refs = [...read(page).matchAll(/["'(]\/assets\/([^"'?#)\s]+)/g)].map((m) => m[1]);
    for (const ref of refs) {
      assert.ok(exists(`assets/${ref}`), `${page} references missing /assets/${ref}`);
      assert.equal(cc(`/assets/${ref}`), IMMUTABLE, ref);
    }
  }
});

test("(3) HTML routes revalidate on every visit", () => {
  for (const route of ["/", "/join", "/join/"]) {
    assert.equal(cc(route), "no-cache", route);
  }
});

test("(3) every prerendered HTML file has a no-cache route", () => {
  assert.ok(exists("index.html") && exists("join/index.html"), "prerendered routes missing");
  const found = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(dist, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, e.name);
      if (e.isDirectory()) walk(rel);
      else if (e.name === "index.html") found.push("/" + dir.replace(/^\.$/, "") + (dir === "." ? "" : "/"));
    }
  })(".");
  for (const route of found) assert.equal(cc(route), "no-cache", `${route} is an HTML route without no-cache`);
});

test("_headers stays inside Pages limits", () => {
  const text = read("_headers");
  assert.ok(rules().length <= 100, `${rules().length} rules; Pages allows 100 (see PR #asset-cache-fix: switch to a Function if you outgrow this)`);
  for (const line of text.split("\n")) assert.ok(line.length <= 2000, "line over 2,000 characters");
});

test("existing security headers still apply everywhere, and the /api Function is untouched", () => {
  const h = headersFor(rules(), "/");
  for (const name of ["x-content-type-options", "referrer-policy", "x-frame-options", "permissions-policy"]) {
    assert.ok(h[name], `${name} missing on /`);
  }
  assert.ok(fs.existsSync(path.resolve("functions/api/interest.ts")));
});
