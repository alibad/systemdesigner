import { NextResponse, type NextRequest } from 'next/server';
import { AdminAuthenticationError, verifyFirebaseAdminToken } from '@/lib/server-admin-auth';
import { isReadKey, usageReport } from '@/lib/usage/report';
import { usageConnected } from '@/lib/usage/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const answer = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

/** The real-people funnel, for a signed-in admin or for Hangar's read-only key. Counts only. */
export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1] ?? '';
  if (!isReadKey(token)) {
    if (!token) return answer({ error: 'Sign-in required.' }, 401);
    try {
      await verifyFirebaseAdminToken(token);
    } catch (error) {
      if (!(error instanceof AdminAuthenticationError)) throw error;
      return answer({ error: 'Not authorised.' }, error.status);
    }
  }
  if (!usageConnected()) return answer({ error: 'Counting is not connected yet.' }, 503);
  try {
    return answer(await usageReport());
  } catch (error) {
    console.error('[usage] report failed:', (error as Error).message);
    return answer({ error: 'The usage report could not be read.' }, 502);
  }
}
