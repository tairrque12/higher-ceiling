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
  fs.writeFileSync(path.join(dir, "index.html"), next.replace("<!--app-->", body));
}

try {
  const loaded = await vite.ssrLoadModule("/src/entry-server.tsx");
  const html = loaded.render();
  const file = path.resolve("dist/index.html");
  const template = fs.readFileSync(file, "utf8");
  if (!template.includes("<!--app-->")) throw new Error("dist/index.html is missing the app marker");
  fs.writeFileSync(file, template.replace("<!--app-->", html));
  if (!html.includes(FULL_SITE ? "What you see changes what you think is possible." : "Help a student see how far they can go.")) throw new Error("prerender missed the headline");

  // While the site is gated there is no join page: Pages answers /join with the landing page, which has the form.
  if (FULL_SITE) writeRoute(template, loaded.render("/join"), {
    dir: path.resolve("dist/join"),
    title: "Apply or get involved | Higher Ceiling",
    description:
      "Apply to Higher Ceiling as a student, or join as a mentor, employer, school, or donor. The program is free for students in grades 10–12.",
    url: "https://higherceiling.org/join",
  });

  if (FULL_SITE) {
    const sitemap = path.resolve("dist/sitemap.xml");
    fs.writeFileSync(sitemap, fs.readFileSync(sitemap, "utf8").replace("</urlset>", "  <url>\n    <loc>https://higherceiling.org/join</loc>\n  </url>\n</urlset>"));
  }

  writeRoute(template, loaded.render("/privacy"), {
    dir: path.resolve("dist/privacy"),
    title: "Privacy | Higher Ceiling",
    description:
      "Higher Ceiling uses PostHog for analytics, heatmaps, and session replays. Form inputs and text are masked. Visitor data is never sold.",
    url: "https://higherceiling.org/privacy",
  });

  console.log(`prerendered ${html.length} characters, ${FULL_SITE ? "/join, " : ""}and /privacy`);
} finally {
  await vite.close();
}
