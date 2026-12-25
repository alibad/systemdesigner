import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

export const CARD = 'rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900';

/** The heading every admin page opens with. */
export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-neutral-600 dark:text-neutral-400">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

/** One number. It always opens what it counts. */
export function Stat({ label, value, sub, onOpen }: { label: string; value: ReactNode; sub?: ReactNode; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${CARD} flex flex-col items-stretch justify-start !p-4 text-left transition-colors hover:border-neutral-400 dark:hover:border-neutral-600 sm:!p-5`}
    >
      <span className="flex items-center justify-between gap-2 text-sm text-neutral-600 dark:text-neutral-400">
        {label}
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
      </span>
      <span className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{value}</span>
      {sub && <span className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 sm:text-sm">{sub}</span>}
    </button>
  );
}

export const Stats = ({ children }: { children: ReactNode }) => <div className="sd-stats">{children}</div>;

/** A titled box on an admin page. Its rows are drawn with the shared details styles. */
export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${CARD} min-w-0`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
