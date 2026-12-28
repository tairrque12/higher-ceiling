import assert from "node:assert/strict";
import test from "node:test";
import {
  allowedExpression,
  licenseMode,
  checkLicenses
} from "../../scripts/sbom-license-gate.mjs";

const policy = {
  version: 1,
  allowed: ["MIT", "Apache-2.0"],
  blockedPatterns: ["GPL", "AGPL", "Proprietary"],
  notice: ["MPL-2.0"]
};

test("allowedExpression handles OR and AND", () => {
  assert.equal(allowedExpression("MIT OR GPL-3.0-only", policy), true);
  assert.equal(allowedExpression("MIT AND Apache-2.0", policy), true);
  assert.equal(allowedExpression("GPL-3.0-only", policy), false);
});

test("licenseMode enforces commercial repos", () => {
  assert.equal(licenseMode("tairrque12/RIQMIND", {}), "enforce");
  assert.equal(
    licenseMode("tairrque12/higher-ceiling", {
      licenseMode: "report",
      classification: "nonprofit"
    }),
    "report"
  );
});

test("checkLicenses blocks unknown and honors waiver", () => {
  const inventory = [
    { project: ".", name: "bad", version: "1.0.0", licenses: ["Proprietary"] },
    { project: ".", name: "ok", version: "1.0.0", licenses: ["MIT"] }
  ];
  const blocked = checkLicenses(inventory, policy, []);
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].name, "bad");

  const waived = checkLicenses(inventory, policy, [
    {
      project: ".",
      name: "bad",
      version: "1.0.0",
      license: "Proprietary",
      reason: "reviewed",
      approved_by: "tairrque12",
      expires_at: "2099-01-01T00:00:00Z"
    }
  ], Date.parse("2026-01-01T00:00:00Z"));
  assert.equal(waived.length, 0);
});

test("notice licenses are reported not blocking", () => {
  const inventory = [
    { project: ".", name: "mpl", version: "1.0.0", licenses: ["MPL-2.0"] }
  ];
  const findings = checkLicenses(inventory, policy, []);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].notice, true);
});

test("expired waiver does not exempt", () => {
  const inventory = [
    { project: ".", name: "bad", version: "1.0.0", licenses: ["Proprietary"] }
  ];
  const findings = checkLicenses(
    inventory,
    policy,
    [
      {
        project: ".",
        name: "bad",
        version: "1.0.0",
        license: "Proprietary",
        reason: "old",
        approved_by: "tairrque12",
        expires_at: "2020-01-01T00:00:00Z"
      }
    ],
    Date.parse("2026-01-01T00:00:00Z")
  );
  assert.equal(findings.length, 1);
  assert.ok(!findings[0].notice);
});