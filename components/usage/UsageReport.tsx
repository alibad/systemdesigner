'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { FUNNEL_RANGES, type FunnelRange, type FunnelReport } from '@/lib/usage/real-people';

const CARD =
  'rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900';
const MUTED = 'text-sm text-neutral-600 dark:text-neutral-400';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const share = (part: number, whole: number) => {
  if (!whole) return '–';
  const percent = (100 * part) / whole;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
};

/** The same report Hangar reads, for the signed-in admin whose ID token `getToken` returns. */
export function UsageReport({ getToken }: { getToken: () => Promise<string> }) {
  const [report, setReport] = useState<FunnelReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<FunnelRange>(30);
  const token = useRef(getToken);
  useEffect(() => {
    token.current = getToken;
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/funnel', {
        headers: { Authorization: `Bearer ${await token.current()}` },
        cache: 'no-store',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `The report could not be loaded (${res.status}).`);
      setReport(body as FunnelReport);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const window = report?.windows.find((w) => w.days === range);
  const people = window?.steps[0].people ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`max-w-2xl ${MUTED}`}>
          New people by how far they got. Bots, your own browsers and people who already had an
          account are left out. Hangar shows this same report.
        </p>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Range" className="flex rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
            {FUNNEL_RANGES.map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={range === days}
                onClick={() => setRange(days)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${FOCUS} ${range === days ? 'bg-indigo-600 text-white' : 'text-neutral-600 dark:text-neutral-300'}`}
              >
                {days} days
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Read the report again"
            className={`rounded-lg border border-neutral-200 p-2.5 dark:border-neutral-800 ${FOCUS}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className={`${CARD} text-sm`}>
          {error}
        </p>
      )}
      {!report && !error && (
        <p role="status" className={`flex items-center gap-2 py-10 ${MUTED}`}>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Counting visitors
        </p>
      )}

      {report && window && (
        <>
          <section className={CARD} aria-label="How far people got">
            <h2 className="text-xl font-semibold">How far people got</h2>
            <p className={`mb-5 ${MUTED}`}>
              {report.countedFrom
                ? `Counted since ${report.countedFrom}`
                : 'Counting is on. Nobody has been counted yet.'}
            </p>
            <ol className="space-y-5">
              {window.steps.map((step, i) => (
                <li key={step.key}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-medium">{step.label}</span>
                    <span className="text-xl font-bold tabular-nums">{step.people.toLocaleString()}</span>
                  </div>
                  <div aria-hidden="true" className="my-1.5 h-3 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className="h-full rounded bg-indigo-600"
                      style={{ width: step.people ? `max(4px, ${(100 * step.people) / people}%)` : 0 }}
                    />
                  </div>
                  <p className={MUTED}>
                    {i > 0 && `${share(step.people, window.steps[i - 1].people)} of ${window.steps[i - 1].label.toLowerCase()}. `}
                    {step.means}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className={CARD} aria-label="What they did">
              <h2 className="mb-4 text-xl font-semibold">What they did</h2>
              <dl className="space-y-3">
                <Row label="Came back on a later day" value={window.cameBack} of={people} />
                {window.features.map((feature) => (
                  <Row key={feature.name} label={feature.name} value={feature.people} of={people} />
                ))}
              </dl>
            </section>
            <section className={CARD} aria-label="Where they came from">
              <h2 className="mb-4 text-xl font-semibold">Where they came from</h2>
              {window.sources.length ? (
                <dl className="space-y-3">
                  {window.sources.map((source) => (
                    <Row key={source.source} label={source.source} value={source.visited} of={people} />
                  ))}
                </dl>
              ) : (
                <p className={MUTED}>Nobody counted in this range.</p>
              )}
            </section>
          </div>
          <p className={MUTED}>
            Left out: {window.leftOut.staff} of your own browsers and {window.leftOut.existingMembers}{' '}
            from people who already had an account. The report refreshes every five minutes.
          </p>
        </>
      )}
    </div>
  );
}

function Row({ label, value, of }: { label: string; value: number; of: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt>{label}</dt>
      <dd className="tabular-nums">
        <strong>{value.toLocaleString()}</strong>{' '}
        <span className={MUTED}>{share(value, of)}</span>
      </dd>
    </div>
  );
}
