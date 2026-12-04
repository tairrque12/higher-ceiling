import { buildPathwayScene, type ScenePayload, type SceneTier } from "./words.ts";

const REPEAT = 6;

function stanza(lines: string[]): string[] {
  return Array.from({ length: REPEAT }, () => lines).flat();
}

const college = [
  "Think bigger and dream bigger.",
  "College is one path with equal standing.",
  "See a lecture, a lab, and a residence floor.",
  "Ask what the first year costs after aid.",
  "Learn how majors, credits, and financial aid work.",
  "A campus on a regular weekday, not the tour route.",
  "A mentor who has taken the college path.",
  "Rising seniors in Austin look before they choose.",
  "Saturday mornings with the founding cohort.",
  "No path is ranked above another.",
  "The decision after high school can wait for a real visit.",
  "Higher Ceiling keeps college level with the other three paths.",
];

const trades = [
  "Think bigger and dream bigger.",
  "Skilled trades stand level with college.",
  "See the tools, the pace, and the safety rules.",
  "Ask how an apprenticeship pays while you learn.",
  "Learn the steps from apprentice to licensed work.",
  "A working shop or a training center.",
  "A mentor who has taken a trades path.",
  "Craft, skill, and a full week of real work.",
  "Saturday mornings on a job or in a lab.",
  "No path is a backup.",
  "Rising seniors can watch the work before they sign on.",
  "Higher Ceiling keeps the trades in the same conversation.",
];

const military = [
  "Think bigger and dream bigger.",
  "Military service is one path with equal standing.",
  "See the roles, the schedules, and the training.",
  "Ask what you sign up for, and for how long.",
  "Ask what carries over after service.",
  "The jobs behind the uniform.",
  "A mentor who has served and come home to the next work.",
  "Training, education benefits, and a clear term.",
  "Saturday mornings with people who do the job.",
  "No path is ranked above another.",
  "Rising seniors can hear the terms before they commit.",
  "Higher Ceiling keeps military service level with the other paths.",
];

const builder = [
  "Think bigger and dream bigger.",
  "Direct to work and building stand level with the other paths.",
  "See how work gets made, shipped, and paid for.",
  "Ask how people get hired right out of school.",
  "Ask how a founder started.",
  "A company floor or a builder's shop.",
  "A mentor who went straight to work or built something.",
  "Skills, income, and ownership.",
  "Saturday mornings where the work actually happens.",
  "No path is a backup.",
  "Rising seniors can watch a week of real work.",
  "Higher Ceiling keeps this path in the same room.",
];

const passages = [
  { title: "College", texts: stanza(college) },
  { title: "Skilled Trades", texts: stanza(trades) },
  { title: "Military", texts: stanza(military) },
  { title: "Direct-to-Work / Builder", texts: stanza(builder) },
];

export function sceneFor(tier: SceneTier): ScenePayload {
  return buildPathwayScene(passages, tier);
}
