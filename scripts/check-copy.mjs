import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const banned = [
  [/unlock your potential/i, "banned phrase: unlock your potential"],
  [/empower the next generation/i, "banned phrase: empower the next generation"],
  [/501\(c\)\(3\)/i, "do not claim 501(c)(3) status"],
  [/tax[- ]deductible/i, "do not claim a tax deduction"],
  [/\bJAG\b/, "do not mention JAG"],
  [/army ethics/i, "do not mention Army ethics review"],
  [/lorem ipsum/i, "placeholder copy"],
  [/\bAustin\b/, "do not name a city"],
  [/\bTexas\b/, "do not name a state"],
  [/\bLanett\b/, "do not name a city"],
  [/addressLocality/, "do not publish a locality"],
];

function filesUnder(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) filesUnder(full, acc);
    else if (/\.(tsx?|html|css|mjs|txt|svg)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) acc.push(full);
  }
  return acc;
}

function visibleText(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
}

const failures = [];
const targets = [
  ...filesUnder(path.join(root, "src")),
  ...filesUnder(path.join(root, "functions")),
  path.join(root, "index.html"),
];

for (const file of targets) {
  const text = fs.readFileSync(file, "utf8");
  for (const [pattern, message] of banned) {
    if (pattern.test(text)) failures.push(`${path.relative(root, file)}: ${message}`);
  }
}

for (const file of ["src/copy.ts", "src/site/content.ts", "src/launch/content.ts"]) {
  const copy = fs.readFileSync(path.join(root, file), "utf8");
  if (copy.includes("!")) failures.push(`${file}: exclamation mark`);
  if (/\b0\d\b/.test(copy)) failures.push(`${file}: leading zero`);
}

const renderedFlag = process.argv.indexOf("--rendered");
if (renderedFlag !== -1) {
  const rendered = path.resolve(process.argv[renderedFlag + 1] || "");
  const text = visibleText(fs.readFileSync(rendered, "utf8"));
  for (const [pattern, message] of banned) {
    if (pattern.test(text)) failures.push(`${path.relative(root, rendered)} text: ${message}`);
  }
  if (/\b0\d\b/.test(text)) failures.push(`${path.relative(root, rendered)} text: leading zero`);
  targets.push(rendered);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`copy check ok (${targets.length} files)`);
