import type { NextRequest } from 'next/server';
import { lookupFirebaseAccount } from '@/lib/server-admin-auth';
import { isEmailAdmin } from '@/lib/admin-security';
import { updateVisitor, usageConnected } from '@/lib/usage/store';
import { applyUsage, parseUsageReport, type UsageAccount } from '@/lib/usage/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|python|curl|wget/i;
const done = (status = 204) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

/** One browser saying how far its visitor got. See components/usage/UsageTracker.tsx. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get('host')) {
    return done(403);
  }
  if (!usageConnected() || BOTS.test(req.headers.get('user-agent') ?? 'bot')) return done();

  const text = await req.text();
  let body: unknown = null;
  if (text.length <= 2000) {
    try {
      body = JSON.parse(text);
    } catch {
      /* refused below */
    }
  }
  const report = parseUsageReport(body);
  if (!report) return done(400);

  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  let account: UsageAccount | null = null;
  try {
    if (token) {
      const found = await lookupFirebaseAccount(token);
      const createdAt = Number(found.createdAt);
      if (found.email && createdAt > 0) {
        account = { createdAt, staff: found.emailVerified === true && isEmailAdmin(found.email) };
      }
    }
  } catch {
    return done(401);
  }

  try {
    await updateVisitor(report.id, (before) => applyUsage(before, report, account, Date.now()));
    return done();
  } catch (error) {
    console.error('[usage] not counted:', (error as Error).message);
    return done(503);
  }
}
