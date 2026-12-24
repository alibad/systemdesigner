import { get } from '@vercel/blob';
import { TOUR_ID, type StoredManifest } from './manifest';

/** Set when the shared, private walkthrough store is connected to this Vercel project. */
export function storeId(): string | null {
  return process.env.WALKTHROUGHS_STORE_ID?.trim() || null;
}

export async function readStored(path: string, headers?: Record<string, string>, fresh = false) {
  const id = storeId();
  if (!id) return null;
  return get(path, { access: 'private', storeId: id, headers, useCache: !fresh });
}

/** Read past the cache, so a recording published a second ago is listed. */
export async function readManifest(): Promise<StoredManifest | null> {
  const found = await readStored(`${TOUR_ID}/manifest.json`, undefined, true);
  if (!found?.stream) return null;
  return (await new Response(found.stream as unknown as BodyInit).json()) as StoredManifest;
}
