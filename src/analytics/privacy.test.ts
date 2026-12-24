import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { privacyCopy, privacyPageText } from "./privacy.ts";

const root = path.resolve(import.meta.dirname, "../..");

// Kept in *.test.ts so check-copy does not treat the assertion strings as product copy.
const FORBIDDEN_PRIVACY_CLAIMS = ["501(c)(3)", "tax-deductible", "tax deductible"] as const;

describe("privacy disclosure", () => {
  it("discloses PostHog analytics, heatmaps, session replays, masking, and no data sale", () => {
    const text = privacyPageText().toLowerCase();
    assert.match(text, /posthog/);
    assert.match(text, /analytics/);
    assert.match(text, /heatmaps/);
    assert.match(text, /session replays?/);
    assert.match(text, /masked|blocked/);
    assert.match(privacyCopy.masking.toLowerCase(), /public page text is recorded/);
    assert.match(privacyCopy.footerNotice.toLowerCase(), /public page text may appear/);
    assert.match(text, /never sold/);
    assert.equal(privacyCopy.footerLink, "Privacy");
    assert.match(privacyCopy.footerNotice.toLowerCase(), /posthog/);
  });

  it("never claims nonprofit tax status in privacy copy or the privacy page", () => {
    const blob = [
      privacyCopy.title,
      privacyCopy.eyebrow,
      privacyCopy.summary,
      privacyCopy.masking,
      privacyCopy.sale,
      privacyCopy.contact,
      privacyCopy.footerNotice,
      privacyPageText(),
      fs.readFileSync(path.join(root, "src/site/PrivacyPage.tsx"), "utf8"),
      fs.readFileSync(path.join(root, "src/analytics/privacy.ts"), "utf8"),
    ].join("\n");
    for (const claim of FORBIDDEN_PRIVACY_CLAIMS) {
      assert.equal(blob.toLowerCase().includes(claim.toLowerCase()), false, claim);
    }
  });

  it("is linked from the footer and rendered by PrivacyPage", () => {
    const footer = fs.readFileSync(path.join(root, "src/site/Chrome.tsx"), "utf8");
    const page = fs.readFileSync(path.join(root, "src/site/PrivacyPage.tsx"), "utf8");
    const app = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");
    assert.match(footer, /href="\/privacy"/);
    assert.match(footer, /privacyCopy\.footerLink|Privacy/);
    assert.match(page, /privacyCopy\.summary/);
    assert.match(app, /\/privacy/);
    assert.match(app, /PrivacyPage/);
  });
});
