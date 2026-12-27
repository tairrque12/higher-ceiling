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

// The full site is gated. These tests always cover the files being shipped; the ones about the
// full site's own pages run when it is built (npm run build:full).
const FULL_SITE = process.env.FULL_SITE === "true";
const PAGES = ["index.html", "join/index.html", "privacy/index.html"];
const fullSite = FULL_SITE ? test : () => {};
const gated = FULL_SITE ? () => {} : test;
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

test("(1) a top-level 404.html makes unknown URLs a real 404 instead of the homepage", () => {
  assert.ok(exists("404.html"), "dist/404.html is missing: Pages would serve index.html with 200");
  const html = read("404.html");
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /Page not found/);
  assert.doesNotMatch(html, /<script/i, "404.html must be inert (no app shell, no scripts)");
  assert.doesNotMatch(html, /id=["']root["']/, "404.html must not be the SPA shell");
  assert.doesNotMatch(html, /rel=["']canonical["']/, "a 404 page must not claim a canonical URL");
  if (process.env.FULL_SITE !== "true") {
    assert.match(html, /<style>[\s\S]*--space-128[\s\S]*<\/style>/, "404.html must carry the live stylesheet");
    assert.match(html, /class="mark" href="\/"/, "404.html needs the header mark");
  }
});

test("(1) no _redirects or _routes.json that changes routing behaviour", () => {
  assert.ok(!exists("_redirects"), "_redirects is not part of this contract; review before adding");
  assert.ok(!exists("_routes.json"), "_routes.json is not part of this contract; review before adding");
});

test("(1) /join is a real published page so /join/ is not the homepage fallback", () => {
  assert.ok(exists("join/index.html"), "dist/join/index.html is missing: /join would serve the homepage");
  const html = read("join/index.html");
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  assert.ok(canonical, "join page needs a canonical");
  if (FULL_SITE) {
    assert.equal(canonical[1], "https://higherceiling.org/join/");
    assert.match(html, /Apply or get involved/);
  } else {
    assert.equal(canonical[1], "https://higherceiling.org/");
    assert.equal(html, read("index.html"), "gated /join/ is the landing page, including its home canonical");
  }
  assert.notEqual(canonical[1], "https://higherceiling.org/join", "canonical must not point at slashless /join");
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
  for (const page of PAGES) {
    const refs = [...read(page).matchAll(/["'(]\/assets\/([^"'?#)\s]+)/g)].map((m) => m[1]);
    for (const ref of refs) {
      assert.ok(exists(`assets/${ref}`), `${page} references missing /assets/${ref}`);
      assert.equal(cc(`/assets/${ref}`), IMMUTABLE, ref);
    }
  }
});

test("(3) HTML routes revalidate on every visit", () => {
  for (const route of ["/", "/join", "/join/", "/privacy", "/privacy/"]) {
    assert.equal(cc(route), "no-cache", route);
  }
});

test("(3) every prerendered HTML file has a no-cache route", () => {
  assert.ok(PAGES.every(exists), "prerendered routes missing");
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

// ---------------------------------------------------------------------------
// Critical-path performance contract (perf/lcp-fonts-poster).
// Guards the mobile LCP fix from the 2026-12-04 speed audit:
//   4. the display font that paints the LCP headline is the only preload
//   5. the headline and both hero buttons are in the first HTML, and no image blocks them
//   6. two typefaces only, and the room (WebGL) stays out of the entry script
// ---------------------------------------------------------------------------
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => m[0]);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((v) => v !== undefined);
const preloads = (html) => tags(html, "link").filter((t) => attr(t, "rel") === "preload");
const stylesheets = (html) => tags(html, "link").filter((t) => attr(t, "rel") === "stylesheet").map((t) => attr(t, "href"));
const fontFamilies = (css) => [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]);
fullSite("(4) both pages preload the display font that paints the headline", () => {
  for (const page of ["index.html", "join/index.html"]) {
    const fonts = preloads(read(page)).filter((t) => attr(t, "as") === "font");
    assert.equal(fonts.length, 1, `${page}: exactly one font preload, got ${fonts.length}`);
    const [tag] = fonts;
    const href = attr(tag, "href");
    assert.match(href, /^\/assets\/anybody-latin-standard-normal-[\w-]+\.woff2$/, `${page}: ${href}`);
    assert.equal(attr(tag, "type"), "font/woff2", `${page}: preload needs type=font/woff2`);
    assert.ok(/\scrossorigin(?=[\s>=])/i.test(tag), `${page}: font preloads need crossorigin or the file is fetched twice`);
    assert.ok(exists(href.slice(1)), `${page}: preloaded file is missing from dist`);
  }
});

fullSite("(5) the headline and calls to action are in the first HTML, with no image in the way", () => {
  const home = read("index.html");
  assert.match(home, /<h1><span class="sr">What you see changes what you think is possible\.<\/span>/);
  assert.match(home, /href="\/join\?role=student"/);
  assert.match(home, /href="#involved"/);
  for (const img of tags(home, "img")) assert.equal(attr(img, "loading"), "lazy", "images below the fold wait their turn");
  assert.doesNotMatch(home, /fetchpriority/i);
});

fullSite("(6) two typefaces only, and the entry script loads the room on demand", () => {
  const faces = stylesheets(read("index.html")).flatMap((href) => fontFamilies(read(href.slice(1))));
  const names = new Set(faces.map((face) => face.match(/font-family:\s*["']?([^;"'}]+)/)[1]));
  assert.deepEqual([...names].sort(), ["Anybody Variable", "Atkinson Hyperlegible Next Variable"]);
  const entry = read("index.html").match(/<script type="module"[^>]*src="\/assets\/([^"]+)"/)[1];
  assert.doesNotMatch(read(`assets/${entry}`), /gl_FragColor/, "the shader must not be in the entry script");
  assert.ok(hashed().some((f) => /^room-.*\.js$/.test(f)), "the room is its own chunk");
});

fullSite("join has its own share metadata and the homepage keeps its source metadata", () => {
  const head = (html) => {
    const match = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    assert.ok(match, "missing document head");
    return match[1];
  };
  const source = head(fs.readFileSync(path.resolve("index.full.html"), "utf8"));
  const home = head(read("index.html"));
  const join = head(read("join/index.html"));
  const metadata = (html) => {
    const title = html.match(/<title>([^<]*)<\/title>/i);
    assert.ok(title, "missing title");
    const result = { title: title[1] };
    for (const tag of tags(html, "meta")) {
      const key = attr(tag, "property") || attr(tag, "name");
      if (["description", "og:title", "og:description", "og:url", "og:image", "twitter:title", "twitter:description"].includes(key)) {
        assert.equal(result[key], undefined, `duplicate ${key}`);
        result[key] = attr(tag, "content");
      }
    }
    const canonical = tags(html, "link").filter((tag) => attr(tag, "rel") === "canonical");
    assert.equal(canonical.length, 1, "exactly one canonical");
    result.canonical = attr(canonical[0], "href");
    return result;
  };
  assert.deepEqual(metadata(home), metadata(source), "homepage metadata must match index.html");
  const title = "Apply or get involved | Higher Ceiling";
  const description = "Apply to Higher Ceiling as a student, or join as a mentor, employer, school, or donor. The program is free for students in grades 10–12.";
  assert.deepEqual(metadata(join), {
    title,
    description,
    canonical: "https://higherceiling.org/join/",
    "og:title": title,
    "og:description": description,
    "og:url": "https://higherceiling.org/join/",
    "og:image": "https://higherceiling.org/og-image.png",
    "twitter:title": title,
    "twitter:description": description,
  });
  const withoutRouteMetadata = (html) => html
    .replace(/<title>[^<]*<\/title>/i, "")
    .replace(/<meta (?:name|property)="(?:description|og:title|og:description|og:url|twitter:title|twitter:description)" content="[^"]*"\s*\/>/gi, "")
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, "");
  assert.equal(withoutRouteMetadata(join), withoutRouteMetadata(home), "other head content stays unchanged");
});

fullSite("sitemap and prerendered pages expose the join route, privacy route, and touch icon", () => {
  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /<loc>\s*https:\/\/higherceiling\.org\/join\/\s*<\/loc>/);
  assert.match(sitemap, /<loc>\s*https:\/\/higherceiling\.org\/privacy\/\s*<\/loc>/);
  assert.ok(exists("apple-touch-icon.png"), "touch icon must be in dist");
  const icon = fs.readFileSync(path.join(dist, "apple-touch-icon.png"));
  assert.equal(icon.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "touch icon is PNG");
  assert.equal(icon.readUInt32BE(16), 180, "touch icon width");
  assert.equal(icon.readUInt32BE(20), 180, "touch icon height");
  for (const page of ["index.html", "join/index.html", "privacy/index.html"]) {
    const icons = tags(read(page), "link").filter((tag) => attr(tag, "rel") === "apple-touch-icon");
    assert.equal(icons.length, 1, `${page}: exactly one touch icon`);
    assert.equal(attr(icons[0], "href"), "/apple-touch-icon.png");
  }
});

fullSite("the home page tells the whole story in order, and every role can sign up", () => {
  const html = read("index.html");
  const ids = ["paths", "program", "stage-explore", "stage-build", "stage-land", "stage-stay", "promise", "story", "involved", "questions"];
  const positions = ids.map((id) => html.indexOf(`id="${id}"`));
  assert.ok(positions.every((position) => position >= 0), "all sections are rendered");
  assert.ok(positions.every((position, index) => index === 0 || position > positions[index - 1]), "sections are in order");
  for (const role of ["student", "family", "mentor", "host", "school", "supporter"]) assert.ok(html.includes(`href="/join?role=${role}"`), role);
  for (const answer of ["Exposure", "Skill", "Connections and mentors", "Tools and funding", "Someone who stays"]) assert.ok(html.includes(answer), answer);
});

gated("the gate: the landing page, the /join alias, and the privacy notice are published", () => {
  const pages = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(dist, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, e.name);
      if (e.isDirectory()) walk(rel);
      else if (e.name.endsWith(".html") && rel !== "assets/404.html" && rel !== "404.html") pages.push(rel);
    }
  })(".");
  assert.deepEqual(pages.sort(), ["index.html", "join/index.html", "privacy/index.html"]);
  const shipped = hashed().filter((f) => /\.(js|css)$/.test(f)).map((f) => read(`assets/${f}`)).join("\n") + read("index.html");
  for (const text of ["What you see changes what you think is possible", "Certification exam voucher", "uRes"]) assert.ok(!shipped.includes(text), `full site content leaked: ${text}`);
  assert.doesNotMatch(read("sitemap.xml"), /\/join/);
});

gated("the landing page works before scripts load: every approved line, in order, and the form", () => {
  const html = read("index.html").replace(/&#x27;/g, "'").replace(/<\/?span>/g, "");
  const order = [
    "Who opened the door for you?", "Now open one for a student.", "Become a founding guide", "Students can’t walk through a door they’ve never seen.", "Guides make that happen.",
    "Guides open the door. Students find a higher ceiling.", "great at what they do", "Potential deserves more than a guess.", "Tairrque Baker", "Become a guide.", "Name</label>", "Email</label>", "Job title</label>", "Sign the door", "Signing is an expression of interest.", "It isn’t a commitment. We’ll email program details soon, then schedule a conversation.", "Questions about student safety?", "Not a guide? Tell us who you are.",
  ];
  assert.ok(html.includes("Coming soon"));
  const body = html.slice(html.indexOf("<main"));
  let from = 0;
  for (const text of order) { const at = body.indexOf(text, from); assert.ok(at >= 0, `missing or out of order: ${text}`); from = at; }
});

gated("the landing page preloads one font, and its icons, share card, and every door frame exist", () => {
  const html = read("index.html");
  const fonts = preloads(html).filter((t) => attr(t, "as") === "font");
  assert.equal(fonts.length, 1);
  assert.match(attr(fonts[0], "href"), /^\/assets\/hanken-grotesk-latin-wght-normal-[\w-]+\.woff2$/);
  assert.match(html, /font-family:["']?Gothic["']?[^}]*data:font\/woff2;base64,/, "the headline font is inside the page");
  assert.ok(exists(attr(fonts[0], "href").slice(1)));
  for (const file of ["launch-og.jpg", "launch-icon.svg", "launch-touch-icon.png"]) assert.ok(html.includes(file) && exists(file), file);
  const shots = JSON.parse(fs.readFileSync("src/launch/shots.json", "utf8"));
  for (const view of ["wide", "tall"]) {
    for (let i = 0; i < shots.keys; i++) assert.ok(exists(`door/${shots[view].folder}/k${i}.webp`), `${view} k${i}`);
    for (let i = 0; i < shots.openFrames; i++) assert.ok(exists(`door/${shots[view].folder}/o${i}.webp`), `${view} o${i}`);
  }
  assert.match(cc(`/door/${shots.tall.folder}/k0.webp`), /immutable/);
});

gated("the landing page is quick and easy to find: styles inside the page, nothing extra published, honest metadata", () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.equal(stylesheets(html).length, 0, `${page} waits for a stylesheet`);
    assert.match(html, /@font-face/, `${page} has its styles inside`);
  }
  for (const extra of ["images", "landing", "brain", "og-image.png"]) assert.ok(!exists(extra), `${extra} belongs to the gated site`);
  assert.ok(exists("favicon.ico"));
  const html = read("index.html");
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(data["@graph"].map((x) => x["@type"]), ["Organization", "WebSite", "WebPage", "FAQPage"]);
  const org = data["@graph"].find((x) => x["@type"] === "Organization");
  assert.equal(org.legalName, "Higher Ceiling Foundation");
  assert.equal(org.contactPoint?.email, "info@higherceiling.org");
  assert.ok(org.areaServed);
  assert.equal(org.sameAs, undefined);
  assert.match(read("privacy/index.html"), /"url":"https:\/\/higherceiling\.org\/privacy\/","name":"Privacy \| Higher Ceiling"/);
  assert.doesNotMatch(html, /501\(c\)|tax[- ](exempt|deductible)|NonprofitType/i);
});

gated("AI discovery files ship in dist", () => {
  assert.ok(exists("llms.txt"), "dist/llms.txt missing");
  const llms = read("llms.txt");
  assert.doesNotMatch(llms, /501\(c\)|tax[- ](exempt|deductible)/i);
  const robots = read("robots.txt");
  assert.match(robots, /User-agent: GPTBot/);
  assert.match(robots, /Sitemap: https:\/\/higherceiling\.org\/sitemap\.xml/);
});
