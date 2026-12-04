import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const loaded = await vite.ssrLoadModule("/src/entry-server.tsx");
  const html = loaded.render();
  const file = path.resolve("dist/index.html");
  const template = fs.readFileSync(file, "utf8");
  if (!template.includes("<!--app-->")) throw new Error("dist/index.html is missing the app marker");
  fs.writeFileSync(file, template.replace("<!--app-->", html));
  if (!html.includes("Think Bigger, Dream Bigger.")) throw new Error("prerender missed the motto");
  const join = loaded.render("/join");
  const joinDir = path.resolve("dist/join");
  fs.mkdirSync(joinDir, { recursive: true });
  const joinTitle = "Join The Higher Ceiling Fellowship";
  const joinDescription = "Sign up for the founding list as a student, parent, mentor, partner or supporter and hear what's next for Higher Ceiling.";
  const joinUrl = "https://higherceiling.org/join";
  const replacements = [
    [/<title>[^<]*<\/title>/, `<title>${joinTitle}</title>`],
    [/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${joinDescription}" />`],
    [/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${joinUrl}" />`],
    ...["og:title", "og:description", "og:url", "twitter:title", "twitter:description"].map((name) => {
      const attribute = name.startsWith("og:") ? "property" : "name";
      const value = name.endsWith(":title") ? joinTitle : name.endsWith(":description") ? joinDescription : joinUrl;
      return [new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/>`), `<meta ${attribute}="${name}" content="${value}" />`];
    }),
  ];
  let joinTemplate = template;
  for (const [pattern, replacement] of replacements) {
    if (!pattern.test(joinTemplate)) throw new Error(`join metadata tag missing: ${pattern}`);
    joinTemplate = joinTemplate.replace(pattern, replacement);
  }
  fs.writeFileSync(path.join(joinDir, "index.html"), joinTemplate.replace("<!--app-->", join));
  console.log(`prerendered ${html.length} characters and /join`);
} finally {
  await vite.close();
}
