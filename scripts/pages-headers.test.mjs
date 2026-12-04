// Unit tests for the Cloudflare Pages `_headers` simulator and the generator
// that gives every fingerprinted file its own immutable rule.
// Semantics follow https://developers.cloudflare.com/pages/configuration/headers/
import test from "node:test";
import assert from "node:assert/strict";
import { parseHeaders, headersFor, assetRules, IMMUTABLE } from "./lib/pages-headers.mjs";

test("headers: a request inherits every matching rule, in file order", () => {
  const rules = parseHeaders(`
# comment
/*
  X-A: 1

/static/*
  X-B: 2
  X-A: 3
`);
  assert.deepEqual(headersFor(rules, "/static/x.css"), { "x-a": "1, 3", "x-b": "2" });
  assert.deepEqual(headersFor(rules, "/other"), { "x-a": "1" });
});

test("headers: '! Name' detaches only what earlier rules added", () => {
  const rules = parseHeaders(`
/assets/*
  Cache-Control: no-store

/assets/app.js
  ! Cache-Control
  Cache-Control: immutable
`);
  assert.equal(headersFor(rules, "/assets/app.js")["cache-control"], "immutable");
  assert.equal(headersFor(rules, "/assets/missing.js")["cache-control"], "no-store");
  const reversed = parseHeaders(`
/assets/app.js
  ! Cache-Control
  Cache-Control: immutable

/assets/*
  Cache-Control: no-store
`);
  assert.equal(headersFor(reversed, "/assets/app.js")["cache-control"], "immutable, no-store");
});

test("headers: exact paths do not match children, placeholders stop at '/'", () => {
  const rules = parseHeaders(`
/join
  X-Exact: 1

/p/:name
  X-Ph: 1
`);
  assert.ok(headersFor(rules, "/join")["x-exact"]);
  assert.equal(headersFor(rules, "/join/")["x-exact"], undefined);
  assert.ok(headersFor(rules, "/p/a")["x-ph"]);
  assert.equal(headersFor(rules, "/p/a/b")["x-ph"], undefined);
});

test("assetRules: one detach-and-set immutable block per hashed file, none for 404.html", () => {
  const text = assetRules(["index-BxcJ1OSG.js", "404.html", "a-b-C0abcdEF.woff2"]);
  const rules = parseHeaders(text);
  assert.equal(rules.length, 2);
  assert.equal(headersFor(rules, "/assets/index-BxcJ1OSG.js")["cache-control"], IMMUTABLE);
  assert.equal(headersFor(rules, "/assets/404.html")["cache-control"], undefined);
  assert.equal(headersFor(rules, "/assets/index-OTHER123.js")["cache-control"], undefined);
});

test("assetRules: refuses an unfingerprinted file so it can never be cached forever", () => {
  assert.throws(() => assetRules(["logo.png"]), /fingerprint/i);
});
