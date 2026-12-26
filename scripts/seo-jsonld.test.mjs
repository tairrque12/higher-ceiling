import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  assertJsonLdCompliance,
  assertOrganizationBasics,
  faqMainEntity,
  FAMILY_FAQ,
  FORBIDDEN_JSONLD,
  LANDING_FAQ,
  parseJsonLdFromHtml,
} from "./lib/site-jsonld.mjs";

const root = path.resolve(import.meta.dirname, "..");

test("landing JSON-LD in index.html is complete and compliant", () => {
  const data = parseJsonLdFromHtml(fs.readFileSync(path.join(root, "index.html"), "utf8"));
  const graph = assertJsonLdCompliance(data, { graphTypes: ["Organization", "WebSite", "WebPage", "FAQPage"] });
  assert.deepEqual(
    graph.map((n) => n["@type"]),
    ["Organization", "WebSite", "WebPage", "FAQPage"],
  );
  assertOrganizationBasics(graph[0]);
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  assert.deepEqual(faq.mainEntity, faqMainEntity(LANDING_FAQ));
});

test("full-site JSON-LD in index.full.html is complete and compliant", () => {
  const data = parseJsonLdFromHtml(fs.readFileSync(path.join(root, "index.full.html"), "utf8"));
  const graph = assertJsonLdCompliance(data, { graphTypes: ["Organization", "WebSite", "WebPage", "FAQPage"] });
  assertOrganizationBasics(graph[0]);
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  assert.deepEqual(faq.mainEntity, faqMainEntity(FAMILY_FAQ));
});

test("llms.txt summarizes the organization without forbidden claims", () => {
  const text = fs.readFileSync(path.join(root, "public/llms.txt"), "utf8");
  assert.match(text, /Higher Ceiling Foundation/);
  assert.match(text, /info@higherceiling\.org/);
  assert.match(text, /https:\/\/higherceiling\.org\//);
  assert.doesNotMatch(text, FORBIDDEN_JSONLD);
});

test("robots.txt allows search and AI crawlers and lists the sitemap", () => {
  const robots = fs.readFileSync(path.join(root, "public/robots.txt"), "utf8");
  for (const agent of [
    "Googlebot",
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "PerplexityBot",
  ]) {
    assert.match(robots, new RegExp(`User-agent: ${agent}`));
  }
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: https:\/\/higherceiling\.org\/sitemap\.xml/);
});