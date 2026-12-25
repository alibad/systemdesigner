import Link from 'next/link';
import type { Route } from 'next';
import { ArrowRight, Zap } from 'lucide-react';
import { practiceForLesson, practiceHref } from '@/lib/lesson-practice';

/** Near the top of a long lesson: the few-minute guided session on the same idea. */
export default function LessonPracticeLink({ path }: { path: string }) {
  const step = practiceForLesson(path);
  if (!step) return null;

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 pb-3">
      <Link
        href={practiceHref(step.id) as Route}
        prefetch={false}
        className="group flex min-h-14 items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-950 transition-colors hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100 dark:hover:border-sky-600 sm:inline-flex print:hidden"
      >
        <Zap className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Short on time? Practice this in {step.minutes} minutes</span>
          <span className="block text-xs text-sky-800 dark:text-sky-300">Free, no account needed</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}
