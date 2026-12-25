import { describe, expect, it, vi, afterEach } from 'vitest';
import { latestDate, storedDate } from '../stored-date';
import { buildFunnelReport, type VisitorRecord } from './real-people';
import { countsOnly } from './report';
import { decodeFields, encodeFields } from './store';
import { applyUsage, parseUsageReport, sourceOf, type UsageReport } from './visitor';

const id = '3f2b8c1e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
const now = Date.parse('2026-12-25T10:00:00Z');
const DAY = 86_400_000;
const seen = (more: Partial<UsageReport> = {}): UsageReport => ({ id, source: 'google', engaged: false, features: [], ...more });
const member = (createdAt: number, staff = false) => ({ createdAt, staff });

describe('what Hangar may read', () => {
  it('drops the row for each person and keeps every count', () => {
    const report = { ...buildFunnelReport({ id: 'app', name: 'App', url: '', adminUrl: '' }, [], now), people: [] } as Parameters<typeof countsOnly>[0];
    const { people, ...counts } = report;
    expect(people).toBeDefined();
    expect(countsOnly(report)).toEqual(counts);
    expect(countsOnly(report)).not.toHaveProperty('people');
  });
});

describe('usage visitors', () => {
  it('starts a new browser as a visit and changes nothing when the same is said twice', () => {
    const first = applyUsage(null, seen(), null, now);
    expect(first).toEqual({ firstSeenAt: now, source: 'google', days: ['2026-12-25'] });
    expect(applyUsage(first, seen(), null, now + 5)).toBe(first);
  });

  it('lists an opened lesson without calling it using a feature', () => {
    const opened = applyUsage(null, seen({ features: ['lesson_opened'] }), null, now);
    expect(opened.used).toEqual({ lesson_opened: true });
    expect(opened.usedAt).toBeUndefined();
    expect(applyUsage(opened, seen({ features: ['lesson_completed'] }), null, now + 9).usedAt).toBe(now + 9);
  });

  it('separates a sign-up from someone who already had an account', () => {
    const visit = applyUsage(null, seen(), null, now);
    expect(applyUsage(visit, seen(), member(now + 1000), now + 2000).signedUpAt).toBe(now + 1000);
    const old = applyUsage(visit, seen(), member(now - DAY), now + 2000);
    expect(old.existingMember).toBe(true);
    expect(old.signedUpAt).toBeUndefined();
  });

  it('calls a new account active only for what happens after the sign-up', () => {
    const visit = applyUsage(null, seen(), null, now);
    const joined = applyUsage(visit, seen({ features: ['quiz_taken'] }), member(now + 1000), now + 2000);
    expect(joined.active).toBeUndefined();
    expect(applyUsage(joined, seen({ features: ['quiz_taken'] }), member(now + 1000), now + 9000).active).toBe(true);
    expect(applyUsage(joined, seen(), member(now + 1000), now + DAY).active).toBe(true);
  });

  it('leaves the owner out of the report and counts who came back', () => {
    const back = applyUsage(applyUsage(null, seen(), null, now - DAY), seen(), null, now);
    const owner = applyUsage(null, seen(), member(now - DAY, true), now);
    const app = { id: 'a', name: 'A', url: 'https://a.example', adminUrl: 'https://a.example/admin' };
    const [week] = buildFunnelReport(app, [back, owner], now).windows;
    expect(week.steps[0].people).toBe(1);
    expect(week.cameBack).toBe(1);
    expect(week.leftOut.staff).toBe(1);
  });

  it('refuses reports it does not recognise', () => {
    expect(parseUsageReport(seen())).toEqual(seen());
    for (const bad of [null, {}, seen({ id: '../users/x' }), { ...seen(), source: 'evil' }, { ...seen(), features: ['toString'] }, { ...seen(), features: Array(21).fill('quiz_taken') }]) {
      expect(parseUsageReport(bad)).toBeNull();
    }
  });

  it('names where someone came from without keeping the address', () => {
    expect(sourceOf('', 'www.systemdesigner.net')).toBe('direct');
    expect(sourceOf('https://www.google.co.uk/search?q=x', 'www.systemdesigner.net')).toBe('google');
    expect(sourceOf('https://gemini.google.com/app', 'www.systemdesigner.net')).toBe('ai');
    expect(sourceOf('https://t.co/abc', 'www.systemdesigner.net')).toBe('social');
    expect(sourceOf('https://notgithub.com/', 'www.systemdesigner.net')).toBe('other');
    expect(sourceOf('https://systemdesigner.net/x', 'www.systemdesigner.net')).toBe('direct');
  });

  it('keeps a record unchanged through Firestore', () => {
    const record: VisitorRecord = { firstSeenAt: now, days: ['2026-12-25'], source: 'ai', used: { quiz_taken: true }, staff: true };
    expect(decodeFields(encodeFields(record))).toEqual(record);
    expect(decodeFields(encodeFields({ days: [], used: {} }))).toEqual({ days: [], used: {} });
  });
});

describe('read key', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('accepts only the exact key, and none when it is unset or short', async () => {
    const { isReadKey } = await import('./report');
    vi.stubEnv('FUNNEL_READ_KEY', '');
    expect(isReadKey('')).toBe(false);
    vi.stubEnv('FUNNEL_READ_KEY', 'short');
    expect(isReadKey('short')).toBe(false);
    vi.stubEnv('FUNNEL_READ_KEY', 'k'.repeat(64));
    expect(isReadKey('k'.repeat(64))).toBe(true);
    expect(isReadKey('k'.repeat(63))).toBe(false);
  });
});

describe('stored dates', () => {
  it('reads timestamps and ISO text, and never invents a date', () => {
    const date = new Date('2026-11-02T08:00:00Z');
    expect(storedDate({ toDate: () => date })).toEqual(date);
    expect(storedDate(date.toISOString())).toEqual(date);
    for (const none of [undefined, null, '', 'soon', 5]) expect(storedDate(none)).toBeNull();
    expect(latestDate(undefined, '2026-10-01T00:00:00Z', { toDate: () => date })).toEqual(date);
    expect(latestDate(undefined, null)).toBeNull();
  });
});
