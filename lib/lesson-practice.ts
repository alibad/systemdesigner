import { ALL_STEPS, type LearningStep } from "./learning-path";

const PRACTICE_HASH = "#practice=";

const byLesson = new Map<string, LearningStep>();
for (const step of ALL_STEPS)
  if (
    step.kind !== "coding" &&
    !step.isCheckpoint &&
    !byLesson.has(step.lessonPath)
  )
    byLesson.set(step.lessonPath, step);

/** The short guided session that teaches the same idea as a library lesson. */
export const practiceForLesson = (path: string) => byLesson.get(path);

/** A fragment, not a query, so crawlers see one /learn page instead of one per lesson. */
export const practiceHref = (stepId: string) =>
  `/learn${PRACTICE_HASH}${encodeURIComponent(stepId)}`;

export function practiceFromHash(hash: string): LearningStep | undefined {
  if (!hash.startsWith(PRACTICE_HASH)) return undefined;
  try {
    const id = decodeURIComponent(hash.slice(PRACTICE_HASH.length));
    return [...byLesson.values()].find((step) => step.id === id);
  } catch {
    return undefined;
  }
}
