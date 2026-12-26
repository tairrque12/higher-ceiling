/** Verified structured-data helpers for tests (must match index.html / index.full.html). */

export const FORBIDDEN_JSONLD =
  /501\s*\(\s*c\s*\)\s*\(\s*3\s*\)|tax[-\s]deductible|tax[-\s]exempt|NonprofitType/i;

/** Family FAQ copy from src/site/content.ts (public site copy). */
export const FAMILY_FAQ = [
  {
    q: "Do you push students toward college?",
    a: "No. We help each student compare college, trades, work, the military, and business, then choose what fits.",
  },
  {
    q: "What if my child has no idea what they want?",
    a: "That’s who this is for. The first stage is about trying things and ruling things out.",
  },
  {
    q: "Does it replace school?",
    a: "No. It runs alongside high school, and staying on track to graduate is part of the plan.",
  },
  {
    q: "Do you guarantee a job or admission?",
    a: "No. We guarantee preparation, introductions, and support. Employers and schools make the final decision.",
  },
  {
    q: "How do you keep students safe?",
    a: "Mentors pass a background check, and a parent or guardian approves every trip and work placement.",
  },
];

/** Guide / landing FAQ from src/launch/content.ts plus the safety answer above. */
export const LANDING_FAQ = [
  {
    q: "What does Higher Ceiling do?",
    a: "Higher Ceiling pairs high school students in under-resourced communities with people who already do the work they want to do.",
  },
  {
    q: "What is a founding guide?",
    a: "A founding guide is someone already great at their work who mentors a student interested in work like theirs, shows them what they do, and helps them see themselves doing it. No degree is required.",
  },
  {
    q: "Is signing the door a commitment?",
    a: "Signing is an expression of interest. It isn’t a commitment. We’ll email program details soon, then schedule a conversation.",
  },
  {
    q: "How do you keep students safe?",
    a: FAMILY_FAQ[4].a,
  },
];

export function faqMainEntity(items) {
  return items.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  }));
}

export function parseJsonLdFromHtml(html) {
  const match = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/i);
  if (!match) throw new Error("no application/ld+json script");
  return JSON.parse(match[1]);
}

export function assertJsonLdCompliance(data, { graphTypes }) {
  const graph = data["@graph"];
  if (!Array.isArray(graph)) throw new Error("@graph required");
  const types = graph.map((node) => node["@type"]);
  if (graphTypes) {
    for (const t of graphTypes) {
      if (!types.includes(t)) throw new Error(`missing @type ${t}`);
    }
  }
  const serialized = JSON.stringify(data);
  if (FORBIDDEN_JSONLD.test(serialized)) throw new Error("forbidden tax or 501 claim in JSON-LD");
  if (/addressLocality/i.test(serialized)) throw new Error("addressLocality is not published");
  return graph;
}

export function assertOrganizationBasics(org) {
  if (org["@type"] !== "Organization") throw new Error("expected Organization");
  if (org.legalName !== "Higher Ceiling Foundation") throw new Error("legalName");
  if (org.email !== "info@higherceiling.org") throw new Error("email");
  const cp = org.contactPoint;
  if (!cp || cp.email !== "info@higherceiling.org") throw new Error("contactPoint email");
  if (!org.founder?.name) throw new Error("founder");
  if (!org.areaServed) throw new Error("areaServed");
  if (org.sameAs !== undefined) throw new Error("sameAs must be omitted until verified URLs exist");
}