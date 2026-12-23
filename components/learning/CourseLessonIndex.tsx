import Link from "next/link";
import type { Route } from "next";
import { getContentByPath } from "@/lib/content-registry";
import { LEARNING_TRACKS } from "@/lib/learning-path";

/**
 * The full library lessons behind each course. Sessions open in a dialog, so without this list
 * the served /learn page links to none of the lessons it teaches from.
 */
export default function CourseLessonIndex() {
  return (
    <section
      aria-labelledby="course-lessons-heading"
      className="mx-auto max-w-6xl border-t border-neutral-200 pb-48 pt-8 dark:border-neutral-800"
    >
      <h2 id="course-lessons-heading" className="text-lg font-semibold">
        The full lessons behind each course
      </h2>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        Read any of them now, in any order.
      </p>
      <div className="mt-4 space-y-3">
        {LEARNING_TRACKS.map((course) => {
          const paths = [...new Set(course.steps.map((step) => step.lessonPath))];
          return (
            <details
              key={course.id}
              className="rounded-2xl border border-neutral-200 px-5 py-4 dark:border-neutral-800"
            >
              <summary className="cursor-pointer text-sm font-semibold">
                {course.title}
                <span className="ml-2 font-normal text-neutral-500 dark:text-neutral-400">
                  {paths.length} lessons
                </span>
              </summary>
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                {paths.map((path) => (
                  <li key={path}>
                    <Link
                      href={path as Route}
                      prefetch={false}
                      className="inline-flex min-h-9 items-center text-sm text-neutral-700 underline-offset-4 hover:underline dark:text-neutral-300"
                    >
                      {getContentByPath(path)?.title ?? path}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}
