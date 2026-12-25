import { describe, expect, it } from "vitest";
import {
  helpfulEvent,
  sessionCompletedEvent,
  sessionStartedEvent,
} from "./learning-analytics";

const step = { id: "cache-basics", kind: "quiz", isCheckpoint: false } as const;

describe("guided path analytics", () => {
  it("records a first journey session with its study day", () => {
    expect(
      sessionStartedEvent({
        step,
        courseId: "design",
        review: false,
        studyDay: 4,
        resumed: false,
      }),
    ).toEqual({
      name: "path_session_started",
      params: {
        session_id: "cache-basics",
        course: "design",
        session_kind: "quiz",
        attempt: "first",
        source: "journey",
        study_day: 4,
        resumed: "no",
      },
    });
  });

  it("separates reviews, checkpoints and course sessions, and never sends undefined", () => {
    const event = sessionCompletedEvent({
      step: { ...step, isCheckpoint: true },
      courseId: "ml",
      review: true,
      seconds: 61.6,
    });
    expect(event).toEqual({
      name: "path_session_completed",
      params: {
        session_id: "cache-basics",
        course: "ml",
        session_kind: "checkpoint",
        attempt: "review",
        source: "course",
        time_spent: 62,
      },
    });
    expect("study_day" in event.params).toBe(false);
  });

  it("marks practice opened from a lesson before the path reaches it", () => {
    const { params } = sessionCompletedEvent({
      step,
      courseId: "design",
      review: false,
      fromLesson: true,
      ahead: true,
      seconds: 5,
    });
    expect(params).toMatchObject({ attempt: "ahead", source: "lesson" });
  });

  it("counts helpful answers by event name", () => {
    const answer = { contentId: "redis", surface: "lesson" } as const;
    expect(helpfulEvent({ ...answer, helpful: true })).toEqual({
      name: "lesson_helpful_yes",
      params: { content_id: "redis", surface: "lesson" },
    });
    expect(helpfulEvent({ ...answer, helpful: false }).name).toBe(
      "lesson_helpful_no",
    );
  });
});
