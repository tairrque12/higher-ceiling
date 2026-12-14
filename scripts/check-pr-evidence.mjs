#!/usr/bin/env node
// Read a pull request body from a file path or stdin and exit non-zero
// when a required section is missing or empty.
import fs from "node:fs";
import { checkPrEvidence } from "./lib/pr-evidence.mjs";

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const file = process.argv[2];
let body;
if (file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    fail(`pr-evidence: PR body file not found: ${file}`, 2);
  }
  body = fs.readFileSync(file, "utf8");
} else if (process.stdin.isTTY) {
  fail(
    "pr-evidence: pass a PR body file, or pipe the body on stdin.\nUsage: node scripts/check-pr-evidence.mjs <pr-body.md>",
    2,
  );
} else {
  body = await readStdin();
}

const result = checkPrEvidence(body);
if (!result.ok) {
  fail(result.errors.map((error) => `pr-evidence: ${error}`).join("\n"));
}
console.log("pr-evidence: ok");
