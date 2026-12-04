// Higher Ceiling word stream for the engraved brain. Program language only.
// The shape matches the vendored scene payload so the engine can place words
// without a network call and without anyone's reading library.

export type SceneTier = "A" | "B";

export const SCENE_LIMITS = {
  A: { maxWords: 3678, share: 1, minPerBook: 30 },
  B: { maxWords: 3678, share: 0.65, minPerBook: 30 },
} as const;

export const MAX_WORD_LENGTH = 28;

export type ScenePayload = {
  v: 1;
  words: string[];
  bookRuns: number[];
  books: { title: string; highlights: number }[];
};

export function tokenize(text: string): string[] {
  return text
    .split(/\s+/u)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim())
    .filter((word) => word.length > 0 && word.length <= MAX_WORD_LENGTH);
}

/** Keeps pathway order. Region 0 is the first passage, then 1, 2, and 3. */
export function buildPathwayScene(
  passages: { title: string; texts: string[] }[],
  tier: SceneTier,
): ScenePayload {
  const limit = SCENE_LIMITS[tier];
  const perBook = passages.map((passage) => passage.texts.flatMap(tokenize));
  const total = perBook.reduce((sum, words) => sum + words.length, 0);
  const budget = Math.min(limit.maxWords, Math.round(total * limit.share));
  const floors = perBook.map((words) => Math.min(words.length, limit.minPerBook));
  const floorSum = floors.reduce((a, b) => a + b, 0);
  const spare = Math.max(0, budget - floorSum);
  const extraPool = perBook.reduce((sum, words, i) => sum + (words.length - floors[i]), 0);
  const keep = perBook.map((words, i) => {
    const extra = extraPool > 0 ? Math.floor((spare * (words.length - floors[i])) / extraPool) : 0;
    return Math.min(words.length, floors[i] + extra);
  });
  const words: string[] = [];
  const bookRuns: number[] = [];
  perBook.forEach((list, i) => {
    const slice = list.slice(0, keep[i]);
    words.push(...slice);
    bookRuns.push(slice.length);
  });
  return {
    v: 1,
    words,
    bookRuns,
    books: passages.map((passage, i) => ({ title: passage.title, highlights: bookRuns[i] ?? 0 })),
  };
}
