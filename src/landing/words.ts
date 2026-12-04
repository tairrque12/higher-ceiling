const PATHWAYS = ["College", "Skilled Trades", "Military", "Direct-to-Work"] as const;

const CONCEPTS = [
  "Apprenticeship",
  "Mentors",
  "Site Visits",
  "Craft",
  "Ownership",
  "Austin",
  "Founding Cohort",
  "Saturday",
  "Campus",
  "Workshop",
  "Builder",
  "Scholarship",
  "Tools",
  "Crew",
  "Trade School",
  "Service",
  "License",
  "Wages",
  "Shop Floor",
  "Studio",
  "Community College",
  "Practice",
  "Decide",
  "Visit",
  "Build",
  "Mentor",
  "Pathway",
  "Cohort",
] as const;

const BAG = [...PATHWAYS, ...PATHWAYS, ...PATHWAYS, ...CONCEPTS];

/** Repeated pathway names and exploration words. No invented quotes. */
export function cortexWords(count: number): string[] {
  return Array.from({ length: count }, (_, i) => BAG[i % BAG.length]);
}

export const WORD_BUDGET = { A: 1800, B: 720 } as const;
export const POINT_BUDGET = { A: 64000, B: 24000 } as const;
