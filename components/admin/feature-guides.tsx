'use client';

import { useState } from 'react';
import { ArrowUpRight, Clapperboard, Monitor, Smartphone } from 'lucide-react';
import { Choice, FOCUS, Message } from '@/components/admin/walkthrough-library';
import {
  GUIDES,
  GUIDES_RECORDED,
  guideClip,
  stepImage,
  type Guide,
  type Surface,
} from '@/lib/walkthroughs/guides';

type View = Surface | 'clip';

const VIEWS = [
  { value: 'desktop' as const, label: 'Desktop', icon: <Monitor className="h-4 w-4" aria-hidden="true" /> },
  { value: 'mobile' as const, label: 'Phone', icon: <Smartphone className="h-4 w-4" aria-hidden="true" /> },
  { value: 'clip' as const, label: 'Clip', icon: <Clapperboard className="h-4 w-4" aria-hidden="true" /> },
];

const recorded = new Date(`${GUIDES_RECORDED}T00:00:00Z`).toLocaleDateString('en', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/** One feature at a time, step by step: what to do, what it shows, and a picture of each step. */
export function FeatureGuides() {
  const [picked, setPicked] = useState(GUIDES[0].id);
  const [view, setView] = useState<View>('desktop');
  const guide = GUIDES.find((entry) => entry.id === picked) ?? GUIDES[0];

  return (
    <section aria-labelledby="feature-guides" className="mt-12 space-y-6">
      <div>
        <h2 id="feature-guides" className="text-2xl font-bold">
          Feature guides
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Follow one feature step by step, on a desktop or a phone, or watch the steps as a short
          silent clip.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Guides">
        {GUIDES.map((entry) => {
          const active = entry.id === guide.id;
          return (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setPicked(entry.id)}
                className={`flex h-full w-full items-center gap-3 rounded-xl border bg-white p-3 text-start transition-colors dark:bg-neutral-900 sm:flex-col sm:items-stretch ${FOCUS} ${
                  active
                    ? 'border-indigo-600 dark:border-indigo-400'
                    : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stepImage(entry, 'desktop', 0)}
                  alt=""
                  loading="lazy"
                  className="aspect-[8/5] w-28 shrink-0 rounded-lg bg-neutral-100 object-cover object-top dark:bg-neutral-800 sm:w-full"
                />
                <span className="min-w-0 sm:px-1 sm:pb-1">
                  <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    {entry.name}
                  </span>
                  <span className="block text-xs text-neutral-600 dark:text-neutral-400">
                    {entry.steps.length} steps
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900 sm:p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {guide.headline}
            </h3>
            <a
              href={guide.path}
              target="_blank"
              rel="noopener"
              className={`mt-1 inline-flex items-center gap-1 rounded text-sm text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}
            >
              Open {guide.name.toLowerCase()} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <Choice label="Guide view" value={view} onChange={setView} options={VIEWS} />
        </div>
        {view === 'clip' ? (
          <Clip key={guide.id} guide={guide} />
        ) : (
          <Steps key={`${guide.id}-${view}`} guide={guide} surface={view} />
        )}
      </div>

      <p className="text-xs text-neutral-600 dark:text-neutral-400">
        Recorded {recorded} while signed out.
      </p>
    </section>
  );
}

function Steps({ guide, surface }: { guide: Guide; surface: Surface }) {
  const phone = surface === 'mobile';
  return (
    <ol className={phone ? 'grid gap-8 sm:grid-cols-2 lg:grid-cols-4' : 'space-y-8'}>
      {guide.steps.map((step, index) => (
        <li
          key={step.title}
          className={phone ? 'space-y-3' : 'grid items-start gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6'}
        >
          <div>
            <p className="text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
              Step {index + 1} of {guide.steps.length}
            </p>
            <h4 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {step.title}
            </h4>
            <p className="mt-2 text-sm text-neutral-900 dark:text-neutral-100">{step.action}</p>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              {step.description}
            </p>
          </div>
          <a
            href={stepImage(guide, surface, index)}
            target="_blank"
            rel="noopener"
            aria-label={`Open the picture of step ${index + 1} at full size`}
            className={`block rounded-lg ${phone ? 'max-w-[16rem]' : ''} ${FOCUS}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stepImage(guide, surface, index)}
              alt={step.alt}
              width={phone ? 786 : 1440}
              height={phone ? 1704 : 900}
              loading="lazy"
              className="h-auto w-full rounded-lg border border-neutral-200 dark:border-neutral-800"
            />
          </a>
        </li>
      ))}
    </ol>
  );
}

function Clip({ guide }: { guide: Guide }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Message tone="error">The clip could not be played. Reload the page to try again.</Message>;
  return (
    <video
      src={guideClip(guide)}
      poster={stepImage(guide, 'desktop', 0)}
      controls
      muted
      playsInline
      preload="metadata"
      aria-label={`${guide.name}, silent clip`}
      onError={() => setFailed(true)}
      className="aspect-[8/5] w-full rounded-lg bg-black"
    />
  );
}
