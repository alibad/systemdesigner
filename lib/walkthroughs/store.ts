import { firebaseConfig } from '@/lib/site-config';
import { TOUR_ID, type StoredManifest } from './manifest';

/** Where Hangar publishes the films and the live tour's player in Firebase Storage. */
const FOLDER = 'walkthroughs';

export function storeReady(): boolean {
  return Boolean(firebaseConfig.storageBucket);
}

/**
 * Reads a stored file as the signed-in admin, so storage.rules decides again who
 * may see it and the server needs no key of its own. Null when it does not exist.
 */
export async function readStored(
  path: string,
  token: string,
  headers: Record<string, string> = {},
): Promise<Response | null> {
  const object = encodeURIComponent(`${FOLDER}/${path}`);
  const found = await fetch(
    `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o/${object}?alt=media`,
    { headers: { ...headers, Authorization: `Firebase ${token}` }, cache: 'no-store' },
  );
  if (found.ok || found.status === 304 || found.status === 416) return found;
  await found.body?.cancel();
  if (found.status === 404) return null;
  throw new Error(`Firebase Storage answered ${found.status}`);
}

export async function readManifest(token: string): Promise<StoredManifest | null> {
  const found = await readStored(`${TOUR_ID}/manifest.json`, token);
  return found && ((await found.json()) as StoredManifest);
}
