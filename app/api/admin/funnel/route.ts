import { people } from '@/lib/people';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The real-people funnel, for an admin's ID token or the read-only FUNNEL_READ_KEY. Counts only. */
export const GET = (request: Request) => people.report(request);
