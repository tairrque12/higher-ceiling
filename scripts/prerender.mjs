import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const FULL_SITE = process.env.FULL_SITE === "true";
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

function writeRoute(template, body, { dir, title, description, url }) {
  fs.mkdirSync(dir, { recursive: true });
  const replacements = [
    [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
    [/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${description}" />`],
    [/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${url}" />`],
    ...["og:title", "og:description", "og:url", "twitter:title", "twitter:description"].map((name) => {
      const attribute = name.startsWith("og:") ? "property" : "name";
      const value = name.endsWith(":title") ? title : name.endsWith(":description") ? description : url;
      return [new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/>`), `<meta ${attribute}="${name}" content="${value}" />`];
    }),
  ];
  let next = template;
  for (const [pattern, replacement] of replacements) {
    if (!pattern.test(next)) throw new Error(`metadata tag missing for ${url}: ${pattern}`);
    next = next.replace(pattern, replacement);
  }
  // The structured data describes this page, not the home page.
  next = next.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (all, open, json, close) => {
    const data = JSON.parse(json), page = data["@graph"]?.find((x) => x["@type"] === "WebPage");
    if (!page) return all;
    Object.assign(page, { "@id": `${url}#webpage`, url, name: title, description });
    return `${open}${JSON.stringify(data)}${close}`;
  });
  fs.writeFileSync(path.join(dir, "index.html"), next.replace("<!--app-->", body));
}

try {
  const loaded = await vite.ssrLoadModule("/src/entry-server.tsx");
  const html = loaded.render();
  const file = path.resolve("dist/index.html");
  const template = fs.readFileSync(file, "utf8");
  if (!template.includes("<!--app-->")) throw new Error("dist/index.html is missing the app marker");
  fs.writeFileSync(file, template.replace("<!--app-->", html));
  if (!html.includes(FULL_SITE ? "What you see changes what you think is possible." : "Now open one for a student.")) throw new Error("prerender missed the headline");

  // Pages serves folder indexes at the trailing-slash URL, and /join redirects there.
  if (FULL_SITE) writeRoute(template, loaded.render("/join"), {
    dir: path.resolve("dist/join"),
    title: "Apply or get involved | Higher Ceiling",
    description:
      "Apply to Higher Ceiling as a student, or join as a mentor, employer, school, or donor. The program is free for students in grades 10–12.",
    url: "https://higherceiling.org/join/",
  });

  if (FULL_SITE) {
    const sitemap = path.resolve("dist/sitemap.xml");
    fs.writeFileSync(sitemap, fs.readFileSync(sitemap, "utf8").replace("</urlset>", "  <url>\n    <loc>https://higherceiling.org/join/</loc>\n  </url>\n</urlset>"));
  }

  writeRoute(template, loaded.render("/privacy"), {
    dir: path.resolve("dist/privacy"),
    title: "Privacy | Higher Ceiling",
    description:
      "Higher Ceiling uses PostHog for analytics, heatmaps, and session replays. Form inputs and text are masked. Visitor data is never sold.",
    url: "https://higherceiling.org/privacy/",
  });

  if (!FULL_SITE) {
    // The stylesheet is small, so it travels inside the page and the first view needs one trip fewer.
    let styles = "";
    for (const page of ["dist/index.html", "dist/privacy/index.html"]) {
      const html = fs.readFileSync(page, "utf8");
      const link = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
      if (!link) throw new Error(`${page} has no stylesheet to inline`);
      // The headline font (10 KB) travels with it, so the headline is never drawn in another font and then moved.
      const css = fs.readFileSync(path.join("dist", link[1]), "utf8").replace(/\/assets\/league-gothic-[\w-]+\.woff2/, (file) => `data:font/woff2;base64,${fs.readFileSync(path.join("dist", file)).toString("base64")}`);
      if (!css.includes("data:font/woff2")) throw new Error("the headline font was not inlined");
      if (/<\/style/i.test(css) || /url\((?!["']?(?:\/|data:))/.test(css)) throw new Error("stylesheet can't be inlined");
      fs.writeFileSync(page, html.replace(link[0], () => `<style>${css}</style>`));
      styles = css;
    }
    // The 404 page is a plain file with no scripts. It gets the same stylesheet, so it always matches the live pages.
    const missing = fs.readFileSync("dist/404.html", "utf8"), stand = /<!-- scripts\/prerender[\s\S]*?<\/style>/;
    if (!stand.test(missing)) throw new Error("404.html has no place for the stylesheet");
    fs.writeFileSync("dist/404.html", missing.replace(stand, () => `<style>${styles}</style>`));
    // Pictures that belong to the gated full site are not published with the landing page.
    for (const extra of ["images", "landing", "brain", "og-image.png", "apple-touch-icon.png", "favicon.svg"]) fs.rmSync(path.join("dist", extra), { recursive: true, force: true });
    // Old /join links still open the landing form. A real join/index.html makes /join/ a 200
    // and /join a redirect, instead of the homepage fallback. Canonical stays the home page.
    fs.mkdirSync("dist/join", { recursive: true });
    fs.copyFileSync("dist/index.html", "dist/join/index.html");
  }
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync("dist/sitemap.xml", fs.readFileSync("dist/sitemap.xml", "utf8").replace("<loc>https://higherceiling.org/</loc>", `<loc>https://higherceiling.org/</loc>\n    <lastmod>${today}</lastmod>`));

  console.log(`prerendered ${html.length} characters, /join, and /privacy`);
} finally {
  await vite.close();
}
