import { buildPathwayScene, type ScenePayload, type SceneTier } from "./words.ts";

const REPEAT = 6;

function stanza(lines: string[]): string[] {
  return Array.from({ length: REPEAT }, () => lines).flat();
}

const visit = [
  "Think bigger and dream bigger.",
  "A company visit lets you see the work.",
  "You don't need to know what you're good at before you start.",
  "Notice what holds your attention.",
  "See a real workplace before you decide.",
  "Strengths start to stand out when you try something real.",
  "Higher Ceiling helps high school students discover what they're good at.",
  "Firsthand exposure comes before a decision.",
  "A visit is a chance to watch the work.",
  "What you see changes what you think is possible.",
];

const shadow = [
  "Think bigger and dream bigger.",
  "A job shadow lets you ask what it's actually like.",
  "Ask what the day is really like.",
  "A student who shadows an electrician can want to learn more.",
  "Ask someone who does the work.",
  "Notice where you improve.",
  "A shadow is a chance to ask questions.",
  "See the tools, the pace, and the people.",
  "Higher Ceiling keeps the next step open.",
  "You can look before you choose.",
];

const workshop = [
  "Think bigger and dream bigger.",
  "A hands-on workshop lets you find out what you can do.",
  "Try the work yourself.",
  "Notice what holds your attention and where you improve.",
  "Visit another workplace, try a new task, or get feedback from someone who does the work.",
  "A workshop is a chance to use your hands.",
  "Strengths show up in the doing.",
  "You don't have to name a path first.",
  "Find out what you can do before you decide.",
  "Higher Ceiling helps students try real work.",
];

const mentor = [
  "Think bigger and dream bigger.",
  "A mentor who's taken the path you're considering.",
  "Explore further through real work and mentorship.",
  "Someone who came through an apprenticeship can compare training options.",
  "Together they can figure out what applying would take.",
  "A mentor match follows firsthand exposure.",
  "The mentor has taken a path the student is considering.",
  "Compare training options before you commit.",
  "An illustrative example, not a promised outcome.",
  "Higher Ceiling makes the mentor match concrete.",
];

const passages = [
  { title: "Company visit", texts: stanza(visit) },
  { title: "Job shadow", texts: stanza(shadow) },
  { title: "Hands-on workshop", texts: stanza(workshop) },
  { title: "Mentor", texts: stanza(mentor) },
];

export function sceneFor(tier: SceneTier): ScenePayload {
  return buildPathwayScene(passages, tier);
}
