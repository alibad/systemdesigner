import Link from 'next/link';
import { getSectionRouteConfig } from '@/lib/content-model';
import { getContentById } from '@/lib/content-registry';
import { CORE_LESSON_IDS } from '@/lib/core-lessons';

export default function CoreLessons() {
  const lessons = CORE_LESSON_IDS.map((id) => getContentById(id)).filter((node) => node?.status === 'active');
  return (
    <section aria-labelledby="core-lessons-heading" className="mt-8">
      <h2 id="core-lessons-heading" className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
        Start with a core lesson
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {lessons.map((node) => (
          <li key={node!.id}>
            <Link
              href={node!.path as any}
              className="block h-full rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-emerald-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-emerald-700"
            >
              <span className="block font-medium text-neutral-900 dark:text-neutral-100">{node!.title}</span>
              <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
                {getSectionRouteConfig(node!.section).title} · {node!.duration}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
