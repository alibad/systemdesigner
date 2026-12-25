import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { people, peopleAccount } from './people';

const lookup = (user: object, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify({ users: [user] }), { status })) as unknown as typeof fetch;

describe('real people', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'key');
    vi.stubEnv('FUNNEL_READ_KEY', 'r'.repeat(40));
    vi.stubEnv('PEOPLE_STORE_ID', '');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('takes a linked account for a signup, and an anonymous one for nobody', async () => {
    const created = { localId: 'a', createdAt: '1766600000000' };
    expect(await peopleAccount('t', lookup(created))).toBeNull();
    expect(await peopleAccount('t', lookup({ ...created, email: 'someone@example.com', emailVerified: true }))).toEqual({
      uid: 'a',
      createdAt: 1766600000000,
      staff: false,
    });
    expect(await peopleAccount('t', lookup({}, 400))).toBeNull();
    await expect(peopleAccount('t', lookup({}, 503))).rejects.toThrow('503');
  });

  it('answers only the read key or an admin, and says when its store is not connected', async () => {
    const ask = (key: string) =>
      people.report(new Request('https://x.test/api/admin/funnel', { headers: { Authorization: `Bearer ${key}` } }));
    expect((await ask('')).status).toBe(401);
    expect((await ask('r'.repeat(40))).status).toBe(503);
  });
});
