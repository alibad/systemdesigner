import { people } from '@/lib/people';

export const runtime = 'nodejs';

/** How far one person got, sent by their browser: lib/real-people/people-client.ts. */
export const POST = (request: Request) => people.post(request);
