import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkPrEvidence } from "./lib/pr-evidence.mjs";

const cli = path.resolve("scripts/check-pr-evidence.mjs");

function runCli(args = [], input) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    input,
  });
}

function writeBody(name, body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pr-evidence-"));
  const file = path.join(dir, name);
  fs.writeFileSync(file, body);
  return file;
}

const SECTIONS = [
  "## Config or infra diffs",
  "## Story link",
  "## Acceptance criteria and evidence",
  "## Preview URL",
  "## Build and test output",
];

function prBody({
  config = "None",
  story = "https://github.com/tairrque12/higher-ceiling/issues/1",
  evidence = "- [x] Evidence attached\n![desktop](https://example.com/desktop.png)",
  preview = "https://preview.example.com/pr",
  build = "npm test\nok",
} = {}) {
  return [
    "## Config or infra diffs",
    config,
    "",
    "## Story link",
    story,
    "",
    "## Acceptance criteria and evidence",
    evidence,
    "",
    "## Preview URL",
    preview,
    "",
    "## Build and test output",
    build,
    "",
  ].join("\n");
}

test("rejects a body that has none of the required sections", () => {
  const result = checkPrEvidence("This pull request has no template sections.");
  assert.equal(result.ok, false);
  for (const heading of SECTIONS) {
    assert.ok(
      result.errors.some((error) => error === `Missing section: ${heading}`),
      result.errors.join("\n"),
    );
  }
});

test("rejects a section that is empty after HTML comments and whitespace are stripped", () => {
  const result = checkPrEvidence(
    prBody({
      story: "<!--\nhttps://github.com/tairrque12/higher-ceiling/issues/1\n-->\n\n  \n",
    }),
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error === "Empty section: ## Story link"), result.errors.join("\n"));
});

test("allows None in Config or infra diffs when every section has real content", () => {
  const result = checkPrEvidence(prBody({ config: "None" }));
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("rejects an empty Config or infra diffs section", () => {
  const result = checkPrEvidence(prBody({ config: "<!-- list files or write None -->\n" }));
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error === "Empty section: ## Config or infra diffs"),
    result.errors.join("\n"),
  );
});

test("treats a section title that only shares a prefix as missing", () => {
  const body = prBody().replace("## Acceptance criteria and evidence", "## Acceptance criteria");
  const result = checkPrEvidence(body);
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error === "Missing section: ## Acceptance criteria and evidence"),
    result.errors.join("\n"),
  );
});

test("ignores a required heading that appears only inside an HTML comment", () => {
  const body = `<!--
## Story link
https://github.com/tairrque12/higher-ceiling/issues/1
-->
${prBody({ story: "   " })}`;
  const result = checkPrEvidence(body);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error === "Empty section: ## Story link"), result.errors.join("\n"));
});

test("rejects evidence that names a file type but does not link one", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: "- [x] Attach a .png of the flow\nRemember to add shot.png in a follow-up.",
    }),
  );
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error.startsWith("## Acceptance criteria and evidence must include an image or video link")),
    result.errors.join("\n"),
  );
});

test("rejects evidence whose only media link is inside a code fence", () => {
  const fences = [
    "```\n![phone](https://example.com/phone.png)\n```",
    "```markdown\n![desktop](desktop.png)\n```",
    "~~~\n[clip](https://example.com/flow.mp4)\n~~~",
    "~~~text\n<img src=\"phone.webp\">\n~~~",
  ];
  for (const sample of fences) {
    const result = checkPrEvidence(prBody({ evidence: `- [x] Sample below\n${sample}` }));
    assert.equal(result.ok, false, sample);
    assert.ok(
      result.errors.some((error) => error.startsWith("## Acceptance criteria and evidence must include an image or video link")),
      result.errors.join("\n"),
    );
  }
});

test("rejects media and preview URLs that appear only in inline code", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: "- [x] Sample `![phone](https://example.com/phone.png)`",
      preview: "Preview: `https://preview.example.com/pr`",
    }),
  );
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error.startsWith("## Acceptance criteria and evidence must include an image or video link")),
    result.errors.join("\n"),
  );
  assert.ok(result.errors.includes("## Preview URL must contain an https URL"), result.errors.join("\n"));
});

test("treats a section whose only content is a code fence as empty", () => {
  const result = checkPrEvidence(prBody({ story: "```\nhttps://github.com/tairrque12/higher-ceiling/issues/1\n```" }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("Empty section: ## Story link"), result.errors.join("\n"));
});

test("does not count a heading that appears only inside a code fence", () => {
  const body = prBody().replace(
    "## Acceptance criteria and evidence",
    "```markdown\n## Acceptance criteria and evidence\n![phone](https://example.com/phone.png)\n```",
  );
  const result = checkPrEvidence(body);
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.includes("Missing section: ## Acceptance criteria and evidence"),
    result.errors.join("\n"),
  );
});

test("still accepts a capture that sits outside a fence", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: "- [x] Real flow\n![phone](https://example.com/phone.png)\n```\n![ignored](ignored.png)\n```",
    }),
  );
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("does not treat a fenced copy of a heading as a duplicate", () => {
  const body = `${prBody()}\n\`\`\`markdown\n## Acceptance criteria and evidence\n![phone](phone.png)\n\`\`\`\n`;
  assert.deepEqual(checkPrEvidence(body), { ok: true, errors: [] });
});

test("fails when a real heading is duplicated, whichever copy has the content", () => {
  const again = "\n## Acceptance criteria and evidence\n![phone](https://example.com/phone.png)\n";
  const filledThenAgain = checkPrEvidence(prBody() + again);
  const emptyThenFilled = checkPrEvidence(prBody({ evidence: "   " }) + again);
  for (const result of [filledThenAgain, emptyThenFilled]) {
    assert.equal(result.ok, false);
    assert.deepEqual(result.errors, ["Duplicate section: ## Acceptance criteria and evidence"]);
  }
});

test("does not count media hidden in an HTML comment", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: "- [x] Flow captured\n<!-- ![phone](https://example.com/phone.png) -->",
    }),
  );
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error.startsWith("## Acceptance criteria and evidence must include an image or video link")),
    result.errors.join("\n"),
  );
});

test("accepts each allowed evidence link form", () => {
  const forms = [
    "![phone](https://example.com/phone.png)",
    "![desktop](desktop.webp)",
    '<img alt="phone" src="https://example.com/phone.jpg">',
    '<img src="recording.gif" />',
    "https://github.com/user-attachments/assets/01234567-89ab-cdef-0123-456789abcdef",
    "https://example.com/walkthrough.mp4",
    "[desktop recording](https://example.com/flow.mov)",
    "[clip](./captures/flow.webm)",
    "https://example.com/shots/desktop.jpeg",
    '<video src="https://example.com/flow.mp4"></video>',
  ];
  for (const evidence of forms) {
    const result = checkPrEvidence(prBody({ evidence: `- [x] Real flow\n${evidence}` }));
    assert.deepEqual(result, { ok: true, errors: [] }, evidence);
  }
});

test("rejects a preview that is not https and reports it with the evidence failure", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: "- [x] Criterion without a capture",
      preview: "http://preview.example.com/pr",
    }),
  );
  assert.equal(result.ok, false);
  assert.ok(
    result.errors.some((error) => error.startsWith("## Acceptance criteria and evidence must include an image or video link")),
    result.errors.join("\n"),
  );
  assert.ok(result.errors.some((error) => error === "## Preview URL must contain an https URL"), result.errors.join("\n"));
});

test("rejects a preview of bare https:// and an empty build section", () => {
  const result = checkPrEvidence(prBody({ preview: "https://", build: " \n\t" }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error === "## Preview URL must contain an https URL"), result.errors.join("\n"));
  assert.ok(result.errors.some((error) => error === "Empty section: ## Build and test output"), result.errors.join("\n"));
});

test("accepts sections in any order when preview is https", () => {
  const result = checkPrEvidence(
    [
      "## Build and test output",
      "ok",
      "## Preview URL",
      "See https://preview.example.com/higher-ceiling",
      "## Acceptance criteria and evidence",
      '- [x] Phone and desktop\n<img src="phone.png"><img src="desktop.png">',
      "## Story link",
      "Story 14 in docs/COMPANY_STANDARD.md",
      "## Config or infra diffs",
      "- package.json",
    ].join("\n"),
  );
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("CLI exits non-zero when the evidence section is empty", () => {
  const file = writeBody("empty-evidence.md", prBody({ evidence: "<!-- phone and desktop -->\n\n" }));
  const result = runCli([file]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Empty section: ## Acceptance criteria and evidence/);
});

test("CLI exits zero when the evidence section links a capture", () => {
  const file = writeBody("filled.md", prBody());
  const result = runCli([file]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /pr-evidence: ok/);
});

test("CLI reads the PR body from stdin", () => {
  const empty = runCli([], prBody({ evidence: "   " }));
  assert.notEqual(empty.status, 0);
  assert.match(empty.stderr, /Empty section: ## Acceptance criteria and evidence/);
  const filled = runCli([], prBody());
  assert.equal(filled.status, 0, filled.stderr);
  assert.match(filled.stdout, /pr-evidence: ok/);
});

test("CLI tells you when the body file is missing", () => {
  const result = runCli(["scripts/no-such-pr-body.md"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not found/i);
});

test("accepts a multiline img whose address has no media extension", () => {
  const result = checkPrEvidence(
    prBody({
      evidence: '- [x] Phone\n<img\n  alt="phone"\n  src="https://example.com/capture"\n>',
    }),
  );
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("rejects an img tag with an empty src", () => {
  const result = checkPrEvidence(prBody({ evidence: '- [x] Phone\n<img alt="phone" src="">' }));
  assert.equal(result.ok, false);
});

test("pull request template lists the required sections in order and stays empty until filled", () => {
  const template = fs.readFileSync(new URL("../.github/pull_request_template.md", import.meta.url), "utf8");
  const headings = [...template.matchAll(/^## .+$/gm)].map((match) => match[0]);
  assert.deepEqual(headings, SECTIONS);
  assert.match(template, /<!--[\s\S]*?-->/);
  const uncommented = template.replace(/<!--[\s\S]*?-->/g, "");
  assert.equal(uncommented.includes("Playwright"), false);
  assert.match(template, /phone/i);
  assert.match(template, /desktop/i);
  assert.match(template, /Playwright/);
  const result = checkPrEvidence(template);
  assert.equal(result.ok, false);
  for (const heading of SECTIONS) {
    assert.ok(result.errors.some((error) => error === `Empty section: ${heading}`), result.errors.join("\n"));
  }
});

test("docs give Platform a pull_request step that writes the body from an env var", () => {
  const doc = fs.readFileSync(new URL("../docs/pr-evidence.md", import.meta.url), "utf8");
  assert.match(doc, /opened/);
  assert.match(doc, /edited/);
  assert.match(doc, /synchronize/);
  assert.match(doc, /PR_BODY:\s*\$\{\{\s*github\.event\.pull_request\.body\s*\}\}/);
  assert.match(doc, /process\.env\.PR_BODY/);
  assert.match(doc, /node scripts\/check-pr-evidence\.mjs/);
  const runs = [...doc.matchAll(/run:\s*\|?\s*\n((?: {2,}.*\n)*)/g)].map((match) => match[1]);
  assert.ok(runs.length >= 1, "expected a GitHub Actions run step");
  for (const run of runs) {
    assert.equal(run.includes("github.event.pull_request.body"), false, run);
  }
});

test("package.json runs the checker as check:pr-evidence and the unit tests from check", () => {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(pkg.scripts["check:pr-evidence"], "node scripts/check-pr-evidence.mjs");
  assert.match(pkg.scripts.check, /scripts\/check-pr-evidence\.test\.mjs/);
});
