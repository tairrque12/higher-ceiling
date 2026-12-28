import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  inspect,
  npmPackages,
  parseYarn,
  parsePnpm,
  LOCKS
} from "../../scripts/lockfile-gate.mjs";

test("npmPackages rejects invalid lockfile version", () => {
  assert.throws(() => npmPackages({ lockfileVersion: 1, packages: {} }), /lockfileVersion/);
});

test("inspect detects missing locked dependency when package.json drifted", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lockgate-"));
  try {
    const pkg = {
      name: "tmp",
      version: "1.0.0",
      dependencies: { leftpad: "1.0.0", extra: "1.0.0" }
    };
    const lock = {
      lockfileVersion: 3,
      packages: {
        "": { name: "tmp", version: "1.0.0", dependencies: { leftpad: "1.0.0" } },
        "node_modules/leftpad": { name: "leftpad", version: "1.0.0" }
      }
    };
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(pkg));
    fs.writeFileSync(path.join(dir, "package-lock.json"), JSON.stringify(lock));
    const orig = process.cwd();
    process.chdir(dir);
    try {
      const result = inspect(".", "npm");
      assert.ok(result.errors.some(e => e.includes("extra")));
    } finally {
      process.chdir(orig);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("parseYarn classic lockfile", () => {
  const content = `# yarn lockfile v1

left-pad@^1.0.0:
  version "1.3.0"
`;
  const { packages } = parseYarn(content);
  assert.equal(packages[0].name, "left-pad");
  assert.equal(packages[0].version, "1.3.0");
});

test("parsePnpm lockfile version 9", () => {
  const content = `lockfileVersion: '9.0'

importers:
  .:
    dependencies:
      chalk:
        specifier: ^5.0.0
        version: 5.0.0

packages:
  chalk@5.0.0:
    resolution: {integrity: abc}
`;
  const parsed = parsePnpm(content);
  assert.ok(parsed.importers["."].dependencies.chalk);
  assert.equal(parsed.packages[0].name, "chalk");
});

test("LOCKS maps npm manager", () => {
  assert.equal(LOCKS.npm, "package-lock.json");
});