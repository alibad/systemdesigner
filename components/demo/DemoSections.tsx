import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import AppGlyph from '@/components/ui/AppGlyph';
import HeroLoop from '@/components/demo/HeroLoop';
import YouTubeFacade from '@/components/demo/YouTubeFacade';
import { DEMO_VIDEO } from '@/lib/demo-video';

/*
 * The home page introduction, in the order every Human Quest product site uses:
 * hero with a silent loop of real footage, the narrated tour, three chapters of
 * it, proof a visitor can check, and a closing call to action.
 */

const primaryCta =
  'inline-flex items-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700';
const secondaryCta =
  'inline-flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 px-5 py-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100 hover:border-neutral-400 dark:hover:border-neutral-500';

export function DemoHero() {
  return (
    <section className="relative mt-8 overflow-hidden rounded-3xl border border-neutral-200 bg-white px-6 py-8 shadow-card dark:border-neutral-800 dark:bg-neutral-900 md:px-10 md:py-10">
      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-2">
        <div>
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-neutral-200 bg-white/70 shadow dark:border-neutral-800 dark:bg-neutral-900/70">
            <AppGlyph className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight md:text-5xl">A little practice. A better engineer.</h1>
          <p className="mt-3 max-w-xl text-neutral-600 dark:text-neutral-300">
            Build a daily habit with bite-sized system design lessons and hands-on coding. Learn a concept, put it into
            practice, and take the next step.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/learn" className={primaryCta}>
              Start your daily learning path <span aria-hidden="true">→</span>
            </Link>
            <Link href="/gym" className={secondaryCta}>
              Try the Interview Gym
            </Link>
          </div>
        </div>
        <HeroLoop
          webm={DEMO_VIDEO.loop.webm}
          mp4={DEMO_VIDEO.loop.mp4}
          poster={DEMO_VIDEO.loop.poster}
          className="rounded-2xl border border-neutral-200 shadow-lg dark:border-neutral-800"
        />
      </div>
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-tr from-indigo-400/30 to-violet-400/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-gradient-to-tr from-emerald-400/20 to-teal-400/20 blur-3xl" />
    </section>
  );
}

export function DemoTour() {
  return (
    <section aria-labelledby="tour-heading" className="mt-12">
      <h2 id="tour-heading" className="text-2xl font-semibold tracking-tight md:text-3xl">
        See it in 90 seconds
      </h2>
      <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-300">
        A narrated tour recorded on the live site: the daily path, a lesson, real code, the capacity tools and the
        Interview Gym.
      </p>
      <YouTubeFacade videoId={DEMO_VIDEO.youtubeId} title={DEMO_VIDEO.title} poster={DEMO_VIDEO.poster} className="mt-6 shadow-card" />
      <details className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">
        <summary className="cursor-pointer font-medium text-neutral-900 dark:text-neutral-100">Read the transcript</summary>
        <div className="mt-3 max-w-3xl space-y-2">
          {DEMO_VIDEO.transcript.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </details>

      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {DEMO_VIDEO.chapters.map((chapter) => (
          <li key={chapter.title}>
            {DEMO_VIDEO.youtubeId ? (
              <YouTubeFacade
                videoId={DEMO_VIDEO.youtubeId}
                title={`${DEMO_VIDEO.title}: ${chapter.title}`}
                poster={chapter.still}
                start={chapter.start}
                end={chapter.end}
              />
            ) : (
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
                <Image src={chapter.still} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
            )}
            <h3 className="mt-3 font-semibold">{chapter.title}</h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{chapter.blurb}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DemoProof({ facts }: { facts: { value: number; label: string; href: Route }[] }) {
  // Every number is counted from the site's own content at build time.
  return (
    <section aria-label="What is inside" className="mt-12">
      {/* One compact row per fact on phones (the site keeps phone grids to one column), four tiles from md up. */}
      <dl className="grid gap-3 md:grid-cols-4 md:gap-4">
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="flex items-baseline gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-card dark:border-neutral-800 dark:bg-neutral-900 md:flex-col md:items-start md:gap-0 md:p-5"
          >
            <dt className="text-sm text-neutral-600 dark:text-neutral-400">
              <Link href={fact.href} className="hover:text-emerald-700 dark:hover:text-emerald-400">
                {fact.label}
              </Link>
            </dt>
            <dd className="order-first text-2xl font-semibold tracking-tight md:text-3xl">{fact.value.toLocaleString('en-US')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function DemoCta() {
  return (
    <section className="mt-12 rounded-3xl border border-emerald-200 bg-emerald-50 px-6 py-8 text-center dark:border-emerald-900 dark:bg-emerald-950/30 md:px-10">
      <h2 className="text-2xl font-semibold tracking-tight">Start day 1 today</h2>
      <p className="mt-2 text-neutral-700 dark:text-neutral-300">Free, and no account needed to start. Sign in later to sync your progress.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href="/learn" className={primaryCta}>
          Start your daily learning path <span aria-hidden="true">→</span>
        </Link>
        <Link href="/fundamentals" className={secondaryCta}>
          Browse the library
        </Link>
      </div>
    </section>
  );
}
