import { createHash, timingSafeEqual } from 'node:crypto';
import { SITE_URL } from '@/lib/site-config';
import { buildFunnelReport, FUNNEL_RANGES, funnelPeople, windowStart, type FunnelReport } from './real-people';
import { firstVisitor, visitorsSince } from './store';
import { FEATURES, SOURCES, type Feature, type Source } from './visitor';

const DAY = 86_400_000;
/** Each read costs one Firestore read per visitor, so both readers share an answer for five minutes. */
const FRESH_MS = 5 * 60_000;
let last: { at: number; report: Promise<FunnelReport> } | null = null;

async function build(now: number): Promise<FunnelReport> {
  const [visitors, first] = await Promise.all([visitorsSince(now - 90 * DAY), firstVisitor()]);
  const report = buildFunnelReport(
    { id: 'systemdesigner', name: 'System Designer', url: SITE_URL, adminUrl: `${SITE_URL}/admin/usage` },
    visitors,
    now,
    first,
  );
  const start = windowStart(Math.max(...FUNNEL_RANGES), now);
  report.people = funnelPeople(visitors.filter((v) => v.firstSeenAt >= start && v.firstSeenAt <= now)).map((person) => ({
    ...person,
    source: SOURCES[person.source as Source] ?? person.source,
    used: person.used.map((name) => FEATURES[name as Feature]?.label ?? name),
  }));
  for (const window of report.windows) {
    for (const row of window.sources) row.source = SOURCES[row.source as Source] ?? row.source;
    for (const feature of window.features) {
      feature.name = FEATURES[feature.name as Feature]?.label ?? feature.name;
    }
  }
  return report;
}

/** What Hangar's key may read: the same report without the row for each person. */
export function countsOnly({ people: _people, ...counts }: FunnelReport): FunnelReport {
  return counts;
}

/** The report with one unnamed row per person. Only for the app's own admin; see countsOnly. */
export function usageReport(now = Date.now()): Promise<FunnelReport> {
  if (!last || now - last.at > FRESH_MS) {
    const entry = { at: now, report: build(now) };
    entry.report.catch(() => {
      if (last === entry) last = null;
    });
    last = entry;
  }
  return last.report;
}

/** Hangar's read-only key. Hashing first lets keys of different lengths be compared safely. */
export function isReadKey(token: string): boolean {
  const key = process.env.FUNNEL_READ_KEY?.trim();
  if (!key || key.length < 32 || !token) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(token), digest(key));
}
