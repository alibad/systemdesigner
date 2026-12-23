import type { Metadata } from "next";
import CourseLessonIndex from "@/components/learning/CourseLessonIndex";
import DailyLearningPath from "@/components/learning/DailyLearningPath";
import { ALL_UNITS } from "@/lib/learning-path";

export const metadata: Metadata = {
  title: "Learn System Design, Coding, GenAI & ML",
  description: `Build engineering skills across four courses with ${ALL_UNITS.length} units, lesson checkpoints, runnable JavaScript exercises, and spaced reviews.`,
  alternates: { canonical: "/learn" },
};

export default function LearnPage() {
  return (
    <>
      <DailyLearningPath />
      <CourseLessonIndex />
    </>
  );
}
