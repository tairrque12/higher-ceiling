// Post-deploy smoke test: node scripts/smoke-deploy.mjs https://<deployment>.higher-3xi.pages.dev
// Checks the live headers behind the "unstyled page" bug. Exit code 1 on any failure.
const base = (process.argv[2] || process.env.SMOKE_URL || "").replace(/\/$/, "");
if (!/^https:\/\//.test(base)) {
  console.error("usage: node scripts/smoke-deploy.mjs https://<deployment>.higher-3xi.pages.dev");
  process.exit(2);
}
const nonce = Date.now().toString(36);
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  -> ${detail}`}`);
  if (!ok) failed++;
};
const get = (p) => fetch(base + p, { redirect: "manual", headers: { "cache-control": "no-cache" } });

for (const ext of ["js", "css"]) {
  const r = await get(`/assets/smoke-${nonce}.${ext}`);
  const cc = r.headers.get("cache-control") || "";
  const type = r.headers.get("content-type") || "";
  check(`(1) missing /assets/*.${ext} is 404`, r.status === 404, `status ${r.status}`);
  check(`(1) missing /assets/*.${ext} is not served as the app`, r.status !== 200 && !(await r.text()).includes('id="root"'), `${type}`);
  check(`(1) missing /assets/*.${ext} is not cached long-term`, !/immutable|max-age=[1-9]/.test(cc), cc);
}

const home = await get("/");
const html = await home.text();
check("(3) / is 200 HTML", home.status === 200 && /text\/html/.test(home.headers.get("content-type") || ""), `${home.status} ${home.headers.get("content-type")}`);
check("(3) / is no-cache", /no-cache|max-age=0/.test(home.headers.get("cache-control") || ""), home.headers.get("cache-control"));
for (const route of ["/join/"]) {
  const r = await get(route);
  check(`(3) ${route} is 200 HTML`, r.status === 200 && /text\/html/.test(r.headers.get("content-type") || ""), `${r.status}`);
  check(`(3) ${route} is no-cache`, /no-cache|max-age=0/.test(r.headers.get("cache-control") || ""), r.headers.get("cache-control"));
}

const joinSlashless = await get("/join");
check("(3) /join redirects to /join/", joinSlashless.status === 308 && joinSlashless.headers.get("location") === "/join/", `${joinSlashless.status} ${joinSlashless.headers.get("location")}`);

for (const route of ["/nonexistent-xyz", "/about/", "/404-check"]) {
  const r = await get(route);
  const body = await r.text();
  check(`(1) ${route} is a real 404`, r.status === 404, `status ${r.status}`);
  check(`(1) ${route} is not the homepage`, !body.includes('id="root"') && /Page not found/.test(body), body.slice(0, 80));
}

const refs = [...new Set([...html.matchAll(/["'](\/assets\/[^"'?#]+\.(?:js|css))/g)].map((m) => m[1]))];
check("(2) home page references /assets/ files", refs.length > 0, "none found");
for (const ref of refs) {
  const r = await get(ref);
  const type = r.headers.get("content-type") || "";
  const want = ref.endsWith(".css") ? /text\/css/ : /javascript/;
  check(`(2) ${ref} is 200 with the right type`, r.status === 200 && want.test(type), `${r.status} ${type}`);
  check(`(2) ${ref} is immutable`, /immutable/.test(r.headers.get("cache-control") || "") && /max-age=31536000/.test(r.headers.get("cache-control") || ""), r.headers.get("cache-control"));
}
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
