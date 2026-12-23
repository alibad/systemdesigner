import { describe, expect, it } from "vitest";
import {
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
});
