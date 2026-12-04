// Minimal model of Cloudflare Pages `_headers` semantics, used by the build and its tests.
// Docs: https://developers.cloudflare.com/pages/configuration/headers/
//  - every matching rule applies, in file order
//  - the same header set twice is joined with ", " (so two Cache-Control values conflict)
//  - "! Name" removes what EARLIER rules added
//  - "*" is a greedy splat, ":name" matches one path segment

export const IMMUTABLE = "public, max-age=31536000, immutable";
const FINGERPRINT = /-[A-Za-z0-9_-]{8}\.[A-Za-z0-9]+$/;

export function parseHeaders(text) {
  const rules = [];
  let current = null;
  for (const raw of text.split("\n")) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    if (!/^\s/.test(raw)) {
      current = { pattern: raw.trim(), ops: [] };
      rules.push(current);
      continue;
    }
    if (!current) throw new Error(`header line before any URL: ${raw}`);
    const line = raw.trim();
    if (line.startsWith("!")) current.ops.push({ detach: line.slice(1).trim().toLowerCase() });
    else {
      const i = line.indexOf(":");
      current.ops.push({ name: line.slice(0, i).trim().toLowerCase(), value: line.slice(i + 1).trim() });
    }
  }
  return rules;
}

function matcher(pattern) {
  const p = pattern.replace(/^https:\/\/[^/]+/, "");
  const source = p
    .split(/(\*|:[A-Za-z]\w*)/)
    .map((part) => (part === "*" ? ".*" : part.startsWith(":") && part.length > 1 ? "[^/]+" : part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")))
    .join("");
  return new RegExp(`^${source}$`);
}

export function headersFor(rules, pathname) {
  const out = {};
  for (const rule of rules) {
    if (!matcher(rule.pattern).test(pathname)) continue;
    for (const op of rule.ops) {
      if (op.detach) delete out[op.detach];
      else out[op.name] = out[op.name] === undefined ? op.value : `${out[op.name]}, ${op.value}`;
    }
  }
  return out;
}

/** One block per fingerprinted file: detach the /assets/* default, then set immutable. */
export function assetRules(files) {
  const blocks = [];
  for (const file of files) {
    if (file === "404.html") continue;
    if (!FINGERPRINT.test(file)) throw new Error(`/assets/${file} has no content fingerprint; refusing to cache it forever`);
    blocks.push(`/assets/${file}\n  ! Cache-Control\n  Cache-Control: ${IMMUTABLE}\n`);
  }
  return blocks.join("\n");
}
