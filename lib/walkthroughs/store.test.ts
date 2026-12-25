import { afterEach, describe, expect, it, vi } from 'vitest';
import { readManifest, readStored } from './store';

vi.mock('@/lib/site-config', () => ({ firebaseConfig: { storageBucket: 'bucket.example' } }));

const answer = (body: BodyInit | null, status = 200) => {
  const mock = vi.fn(async (_url: string, _init: RequestInit) => new Response(body, { status }));
  vi.stubGlobal('fetch', mock);
  return mock;
};

afterEach(() => vi.unstubAllGlobals());

describe('walkthrough store', () => {
  it("reads from Firebase Storage as the admin, passing the player's range on", async () => {
    const mock = answer('part', 206);
    const found = await readStored('system/tour-0-en.mp4', 'id-token', { range: 'bytes=0-3' });
    expect(found?.status).toBe(206);
    const [url, init] = mock.mock.calls[0];
    expect(url).toBe(
      'https://firebasestorage.googleapis.com/v0/b/bucket.example/o/walkthroughs%2Fsystem%2Ftour-0-en.mp4?alt=media',
    );
    expect(init.headers).toEqual({ range: 'bytes=0-3', Authorization: 'Firebase id-token' });
  });

  it('is empty when nothing is published, and fails when the rules refuse', async () => {
    answer('{}', 404);
    expect(await readManifest('id-token')).toBeNull();
    answer('{}', 403);
    await expect(readManifest('id-token')).rejects.toThrow('403');
  });
});
