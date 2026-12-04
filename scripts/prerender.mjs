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
  fs.writeFileSync(path.join(joinDir, "index.html"), template.replace("<!--app-->", join));
  console.log(`prerendered ${html.length} characters and /join`);
} finally {
  await vite.close();
}
