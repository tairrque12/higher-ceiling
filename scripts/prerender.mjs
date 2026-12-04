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
  if (!html.includes("your life figured out")) throw new Error("prerender missed the hook");
  if (!html.includes("out there.")) throw new Error("prerender missed the headline");
  if (!html.includes("Join the Founding List")) throw new Error("prerender missed the signup");
  console.log(`prerendered ${html.length} characters`);
} finally {
  await vite.close();
}
