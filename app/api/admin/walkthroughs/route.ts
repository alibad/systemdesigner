import { NextResponse, type NextRequest } from 'next/server';
import { adminStatus } from '@/lib/walkthroughs/access';
import { FILE_COOKIE, FILES, toWalkthroughs } from '@/lib/walkthroughs/manifest';
import { readManifest, storeReady } from '@/lib/walkthroughs/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * What there is to watch, plus the cookie that lets this browser load it.
 *
 * The cookie holds the caller's own ID token. It is sent only to the file
 * address below, scripts cannot read it, and it lasts no longer than the token.
 * The page asks again every few minutes, which renews it.
 */
export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1] ?? '';
  const status = await adminStatus(token);
  if (status !== 200) {
    return NextResponse.json(
      { error: status === 403 ? 'Not authorised.' : 'Sign-in required.' },
      { status },
    );
  }
  if (!storeReady()) {
    return NextResponse.json({ error: 'The walkthrough store is not connected.' }, { status: 503 });
  }

  let manifest;
  try {
    manifest = await readManifest(token);
  } catch (error) {
    console.error('[walkthroughs] manifest read failed:', (error as Error)?.message);
    return NextResponse.json(
      { error: 'The walkthrough store could not be read.' },
      { status: 502 },
    );
  }

  const res = NextResponse.json({ walkthroughs: manifest && toWalkthroughs(manifest) });
  res.headers.set('Cache-Control', 'private, no-store');
  res.cookies.set(FILE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: FILES,
    maxAge: 60 * 60,
  });
  return res;
}
