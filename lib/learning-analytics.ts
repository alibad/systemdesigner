import type { LearningStep, TrackId } from "./learning-path";

/**
 * Analytics for the guided path at /learn. The names differ from the library's lesson_started and
 * lesson_completed, so the two completion rates can be read apart. No answers, drafts, or account
 * details are sent.
 */
interface SessionContext {
  step: Pick<LearningStep, "id" | "kind" | "isCheckpoint">;
  courseId: TrackId;
  /** The learner had already completed this session before opening it. */
  review: boolean;
  /** The study day in the guided journey; absent when opened from a course. */
  studyDay?: number;
  /** Opened from the matching library lesson. */
  fromLesson?: boolean;
  /** Practiced before the path unlocks it, so nothing is recorded as progress. */
  ahead?: boolean;
}

interface AnalyticsEvent {
  name: "path_session_started" | "path_session_completed";
  params: Record<string, string | number>;
}

const describe = ({
  step,
  courseId,
  review,
  studyDay,
  fromLesson,
  ahead,
}: SessionContext) => ({
  session_id: step.id,
  course: courseId,
  session_kind: step.isCheckpoint ? "checkpoint" : step.kind,
  attempt: review ? "review" : ahead ? "ahead" : "first",
  source: fromLesson ? "lesson" : studyDay ? "journey" : "course",
  ...(studyDay ? { study_day: studyDay } : {}),
});

export function sessionStartedEvent({
  resumed,
  ...context
}: SessionContext & { resumed: boolean }): AnalyticsEvent {
  return {
    name: "path_session_started",
    params: { ...describe(context), resumed: resumed ? "yes" : "no" },
  };
}

export function sessionCompletedEvent({
  seconds,
  ...context
}: SessionContext & { seconds: number }): AnalyticsEvent {
  return {
    name: "path_session_completed",
    params: {
      ...describe(context),
      time_spent: Math.max(0, Math.round(seconds)),
    },
  };
}

export type HelpfulSurface = "lesson" | "path";

/** The answer is in the event name, so Google Analytics counts it without a custom dimension. */
export function helpfulEvent({
  contentId,
  surface,
  helpful,
}: {
  contentId: string;
  surface: HelpfulSurface;
  helpful: boolean;
}) {
  return {
    name: helpful ? "lesson_helpful_yes" : "lesson_helpful_no",
    params: { content_id: contentId, surface },
  };
}
