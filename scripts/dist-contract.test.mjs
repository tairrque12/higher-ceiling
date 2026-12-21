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
  for (const route of ["/", "/join", "/join/", "/privacy", "/privacy/"]) {
    assert.equal(cc(route), "no-cache", route);
  }
});

test("(3) every prerendered HTML file has a no-cache route", () => {
  assert.ok(exists("index.html") && exists("join/index.html") && exists("privacy/index.html"), "prerendered routes missing");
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
//   4. the serif font used by the LCP text is preloaded; italic and Geist Mono never are
//   5. the hero poster is an HTML <img> (discoverable by the preload scanner), high priority,
//      with a phone-sized variant; /join/ never downloads a poster
//   6. italic serif and Geist Mono @font-face rules stay out of the render-blocking stylesheet
// ---------------------------------------------------------------------------
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => m[0]);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((v) => v !== undefined);
const preloads = (html) => tags(html, "link").filter((t) => attr(t, "rel") === "preload");
const stylesheets = (html) => tags(html, "link").filter((t) => attr(t, "rel") === "stylesheet").map((t) => attr(t, "href"));
const fontFamilies = (css) => [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]);
const MOBILE_POSTER_MEDIA = "(max-width: 767.98px), (max-aspect-ratio: 21/20)";
const DARK_MOBILE_POSTER_MEDIA = "(prefers-color-scheme: dark) and (max-width: 767.98px), (prefers-color-scheme: dark) and (max-aspect-ratio: 21/20)";

test("(4) both pages preload the latin Source Serif file that paints the LCP text", () => {
  for (const page of ["index.html", "join/index.html"]) {
    const fonts = preloads(read(page)).filter((t) => attr(t, "as") === "font");
    assert.equal(fonts.length, 1, `${page}: exactly one font preload, got ${fonts.length}`);
    const [tag] = fonts;
    const href = attr(tag, "href");
    assert.match(href, /^\/assets\/source-serif-4-latin-opsz-normal-[\w-]+\.woff2$/, `${page}: ${href}`);
    assert.equal(attr(tag, "type"), "font/woff2", `${page}: preload needs type=font/woff2`);
    assert.ok(/\scrossorigin(?=[\s>=])/i.test(tag), `${page}: font preloads need crossorigin or the file is fetched twice`);
    assert.ok(exists(href.slice(1)), `${page}: preloaded file is missing from dist`);
  }
});

test("(4) italic serif and Geist Mono are never preloaded", () => {
  for (const page of ["index.html", "join/index.html"]) {
    for (const tag of preloads(read(page))) {
      assert.doesNotMatch(attr(tag, "href") || "", /italic|geist-mono|mono/i, `${page}: ${tag}`);
    }
  }
});

test("(5) the homepage hero poster is an HTML-discoverable <img> with a phone variant", () => {
  const html = read("index.html");
  const hero = html.match(/<div class="mind-hero-art"[^>]*>([\s\S]*?<\/picture>)/i);
  assert.ok(hero, "the poster must live inside .mind-hero-art as a <picture>");
  const inner = hero[1];
  const sources = tags(inner, "source");
  const byMedia = (media) => sources.find((s) => attr(s, "media") === media);
  const lightMobile = byMedia(MOBILE_POSTER_MEDIA);
  const darkMobile = byMedia(DARK_MOBILE_POSTER_MEDIA);
  const dark = sources.find((s) => attr(s, "media") === "(prefers-color-scheme: dark)" && attr(s, "srcset") === "/landing/poster-dark-d.webp");
  const avif = sources.filter((s) => (attr(s, "type") || "").toLowerCase() === "image/avif");
  const darkAvif = avif.find((s) => attr(s, "srcset") === "/landing/poster-dark-d.avif");
  const lightAvif = avif.find((s) => attr(s, "srcset") === "/landing/poster-light-d.avif");
  assert.ok(lightMobile && attr(lightMobile, "srcset") === "/landing/poster-light-m.webp", "light phone poster source");
  assert.ok(darkMobile && attr(darkMobile, "srcset") === "/landing/poster-dark-m.webp", "dark phone poster source");
  assert.ok(dark && attr(dark, "srcset") === "/landing/poster-dark-d.webp", "dark desktop poster source");
  assert.ok(darkAvif, "dark desktop AVIF source");
  assert.equal(attr(darkAvif, "media"), "(prefers-color-scheme: dark)", "dark AVIF is the desktop dark still");
  assert.ok(lightAvif && !attr(lightAvif, "media"), "light desktop AVIF source, before the webp <img>");
  assert.equal(attr(darkAvif, "width"), "998");
  assert.equal(attr(darkAvif, "height"), "811");
  assert.equal(attr(lightAvif, "width"), "998");
  assert.equal(attr(lightAvif, "height"), "811");
  assert.ok(sources.indexOf(darkMobile) < sources.indexOf(darkAvif), "dark phone must be listed before dark desktop AVIF (first match wins)");
  assert.ok(sources.indexOf(darkAvif) < sources.indexOf(dark), "dark AVIF must be listed before the dark WebP fallback");
  assert.ok(sources.indexOf(lightMobile) < sources.indexOf(lightAvif), "light phone must be listed before light desktop AVIF");
  const [img] = tags(inner, "img");
  assert.equal(attr(img, "src"), "/landing/poster-light-d.webp", "light desktop poster is the <img> fallback");
  assert.equal(attr(img, "fetchpriority"), "high", "the poster is the LCP element");
  assert.notEqual(attr(img, "loading"), "lazy", "an LCP image must not be lazy");
  assert.equal(attr(img, "alt"), "", "decorative poster keeps an empty alt");
  assert.ok(attr(img, "width") && attr(img, "height"), "width and height reserve the box");
  for (const asset of ["poster-light-m", "poster-dark-m", "poster-light-d", "poster-dark-d"]) {
    assert.ok(exists(`landing/${asset}.webp`), `${asset}.webp missing from dist`);
  }
  const AVIF_CAP = 150 * 1024;
  const WEBP_CAP = 330 * 1024;
  const size = (file) => fs.statSync(path.join(dist, file)).size;
  for (const asset of ["poster-light-d", "poster-dark-d"]) {
    assert.ok(exists(`landing/${asset}.avif`), `${asset}.avif missing from dist`);
    const avifBytes = size(`landing/${asset}.avif`);
    const webpBytes = size(`landing/${asset}.webp`);
    assert.ok(avifBytes <= AVIF_CAP, `${asset}.avif is ${avifBytes} bytes, cap is ${AVIF_CAP}`);
    assert.ok(webpBytes <= WEBP_CAP, `${asset}.webp is ${webpBytes} bytes, cap is ${WEBP_CAP}`);
  }
});

test("(5) fetchpriority=high is used on the LCP poster only, and /join/ has no poster", () => {
  const home = read("index.html");
  assert.equal(tags(home, "img").filter((t) => /fetchpriority/i.test(t)).length, 1, "one prioritised <img> on /");
  assert.equal([...home.matchAll(/fetchpriority/gi)].length, 1, "no other element carries fetchpriority");
  const join = read("join/index.html");
  assert.doesNotMatch(join, /fetchpriority|poster-(light|dark)-[dm]\.(webp|avif)|<picture/i, "/join/ must not fetch the landing poster");
});

test("(6) italic serif and Geist Mono @font-face rules are not in the render-blocking CSS", () => {
  for (const page of ["index.html", "join/index.html"]) {
    const hrefs = stylesheets(read(page));
    assert.ok(hrefs.length >= 1, `${page}: no stylesheet linked`);
    for (const href of hrefs) {
      const faces = fontFamilies(read(href.slice(1))).join("\n");
      assert.match(faces, /Source Serif 4 Variable/, `${href}: the critical CSS keeps upright Source Serif`);
      assert.match(faces, /Geist Variable/, `${href}: the critical CSS keeps Geist`);
      assert.doesNotMatch(faces, /font-style:\s*italic/, `${href}: italic faces must load later`);
      assert.doesNotMatch(faces, /Geist Mono/, `${href}: Geist Mono must load later`);
    }
  }
});

test("(6) the deferred italic and Geist Mono faces still ship and the entry script loads them", () => {
  const all = hashed().filter((f) => f.endsWith(".css")).map((f) => [f, fontFamilies(read(`assets/${f}`)).join("\n")]);
  const italic = all.find(([, faces]) => /Source Serif 4 Variable/.test(faces) && /font-style:\s*italic/.test(faces));
  const mono = all.find(([, faces]) => /Geist Mono Variable/.test(faces));
  assert.ok(italic, "a CSS asset must still define italic Source Serif");
  assert.ok(mono, "a CSS asset must still define Geist Mono");
  const linked = new Set([...stylesheets(read("index.html")), ...stylesheets(read("join/index.html"))].map((h) => h.split("/").pop()));
  for (const [file] of [italic, mono]) assert.ok(!linked.has(file), `${file} must not be a <link rel=stylesheet> in the HTML`);
  const entry = read("index.html").match(/<script type="module"[^>]*src="\/assets\/([^"]+)"/)[1];
  const js = read(`assets/${entry}`);
  for (const [file] of [italic, mono]) assert.ok(js.includes(file), `entry script never loads ${file}`);
});

test("(5) on phones the second poster figure reuses the phone poster, so only one poster is downloaded", () => {
  // The bundler rewrites media queries (width<=767.98px), so match the rule bodies, not the query text.
  const css = stylesheets(read("index.html")).map((h) => read(h.slice(1))).join("\n");
  const phoneBlock = css.match(/@media[^{]*\{html\[data-mind-live\]:not\(\.rq-gl-on\) \.mind-art\{[^}]*poster-light-m\.webp[^}]*\}html\.dark\[data-mind-live\]:not\(\.rq-gl-on\) \.mind-art\{[^}]*poster-dark-m\.webp/);
  assert.ok(phoneBlock, "a media block must point .mind-art at poster-light-m / poster-dark-m");
  assert.match(phoneBlock[0], /^@media[^{]*767\.98px/, "and it must be the stacked-layout breakpoint");
});

test("join has its own share metadata and the homepage keeps its source metadata", () => {
  const head = (html) => {
    const match = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    assert.ok(match, "missing document head");
    return match[1];
  };
  const source = head(fs.readFileSync(path.resolve("index.html"), "utf8"));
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
  const title = "Join The Higher Ceiling Fellowship";
  const description = "Sign up for the founding list as a student, parent, mentor, partner or supporter and hear what's next for Higher Ceiling.";
  assert.deepEqual(metadata(join), {
    title,
    description,
    canonical: "https://higherceiling.org/join",
    "og:title": title,
    "og:description": description,
    "og:url": "https://higherceiling.org/join",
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

test("sitemap and prerendered pages expose the join route, privacy route, and touch icon", () => {
  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /<loc>\s*https:\/\/higherceiling\.org\/join\s*<\/loc>/);
  assert.match(sitemap, /<loc>\s*https:\/\/higherceiling\.org\/privacy\s*<\/loc>/);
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

test("fellowship journey preserves the three chapters and supporter registration link", () => {
  const html = read("index.html");
  const ids = ["strength-title", "explore-title", "next-step-title", "funding-title", "invitation-title"];
  const positions = ids.map((id) => html.indexOf(`id="${id}"`));
  assert.ok(positions.every((position) => position >= 0), "all story headings are rendered");
  assert.ok(positions.every((position, index) => index === 0 || position > positions[index - 1]), "the story follows discovery to invitation");
  assert.match(html, /class="fellowship-journey"/);
  assert.match(html, /href="\/join\?role=supporter"/);
  assert.doesNotMatch(html, /class="ld-sec fellowship-chapter/);
});
