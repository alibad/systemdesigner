import { utcDay, type VisitorRecord } from './real-people';

/**
 * The names a browser may report. `uses: false` marks something worth listing that is still
 * reading: opening a lesson shows up beside the features but doesn't count as using one.
 */
export const FEATURES = {
  lesson_opened: { label: 'Opened a lesson', uses: false },
  lesson_completed: { label: 'Finished a lesson', uses: true },
  path_opened: { label: 'Opened a guided session', uses: false },
  path_completed: { label: 'Finished a guided session', uses: true },
  quiz_taken: { label: 'Took a quiz', uses: true },
  challenge_graded: { label: 'Got a design graded', uses: true },
  whiteboard_created: { label: 'Made a whiteboard', uses: true },
} as const;
export type Feature = keyof typeof FEATURES;

export const SOURCES = {
  google: 'Google',
  search: 'Other search',
  ai: 'AI assistants',
  social: 'Social',
  github: 'GitHub',
  direct: 'Direct',
  other: 'Other sites',
} as const;
export type Source = keyof typeof SOURCES;

export interface UsageReport {
  id: string;
  source: Source;
  engaged: boolean;
  features: Feature[];
}

/** The signed-in account behind a report, as Firebase itself describes it. */
export interface UsageAccount {
  createdAt: number;
  staff: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function parseUsageReport(value: unknown): UsageReport | null {
  if (!value || typeof value !== 'object') return null;
  const { id, source, engaged, features } = value as Record<string, unknown>;
  if (typeof id !== 'string' || !UUID.test(id)) return null;
  if (typeof source !== 'string' || !Object.hasOwn(SOURCES, source) || typeof engaged !== 'boolean') return null;
  if (!Array.isArray(features) || features.length > 20) return null;
  if (!features.every((name) => typeof name === 'string' && Object.hasOwn(FEATURES, name))) {
    return null;
  }
  return { id, source: source as Source, engaged, features: features as Feature[] };
}

/** Folds one report into what is known about that browser. Returns the same object when nothing is new. */
export function applyUsage(
  before: VisitorRecord | null,
  report: UsageReport,
  account: UsageAccount | null,
  now: number,
): VisitorRecord {
  const next: VisitorRecord = before
    ? { ...before }
    : { firstSeenAt: now, source: report.source, days: [] };
  const today = utcDay(now);
  // Only "came back" needs the days, so a daily learner's record stays small.
  const days = next.days ?? [];
  if (!days.includes(today) && days.length < 100) next.days = [...days, today];
  if (report.engaged) next.engagedAt ??= now;

  const fresh = report.features.filter((name) => !next.used?.[name]);
  if (fresh.length) {
    next.used = { ...next.used, ...Object.fromEntries(fresh.map((name) => [name, true])) };
  }
  const usedNow = report.features.some((name) => FEATURES[name].uses);
  if (usedNow) next.usedAt ??= now;

  if (account?.staff) next.staff = true;
  if (account && !next.signedUpAt && !next.existingMember) {
    // The first report leaves the browser a moment after the first click, so allow a minute.
    if (account.createdAt >= next.firstSeenAt - 60_000) next.signedUpAt = account.createdAt;
    else next.existingMember = true;
  }
  if (account && next.signedUpAt && !next.active) {
    // What came in with the sign-up itself was done before there was an account.
    if ((usedNow && before?.signedUpAt) || today > utcDay(next.signedUpAt)) next.active = true;
  }
  return before && JSON.stringify(before) === JSON.stringify(next) ? before : next;
}

/** What a referrer says about where someone came from. The address itself is never sent. */
export function sourceOf(referrer: string, ownHost: string): Source {
  if (!referrer || !URL.canParse(referrer)) return 'direct';
  const host = new URL(referrer).hostname.replace(/^www\./, '');
  const is = (...names: string[]) => names.some((n) => host === n || host.endsWith(`.${n}`));
  if (host === ownHost.replace(/^www\./, '')) return 'direct';
  if (is('chatgpt.com', 'openai.com', 'claude.ai', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com')) return 'ai';
  if (/^google\.[a-z.]+$/.test(host)) return 'google';
  if (is('bing.com', 'duckduckgo.com', 'search.yahoo.com', 'yandex.ru', 'baidu.com', 'search.brave.com', 'ecosia.org')) return 'search';
  if (is('x.com', 't.co', 'twitter.com', 'linkedin.com', 'lnkd.in', 'facebook.com', 'instagram.com', 'reddit.com', 'youtube.com', 'news.ycombinator.com')) return 'social';
  if (is('github.com')) return 'github';
  return 'other';
}
