import type { User } from 'firebase/auth';
import { expect, it } from 'vitest';
import { freshToken } from './renew';

it('replaces a sign-in token that would run out before the next renewal', async () => {
  const user = (minutesLeft: number) =>
    ({
      getIdTokenResult: async () => ({
        token: 'current',
        expirationTime: new Date(Date.now() + minutesLeft * 60_000).toUTCString(),
      }),
      getIdToken: async (force?: boolean) => (force ? 'replaced' : 'current'),
    }) as unknown as User;

  expect(await freshToken(user(50))).toBe('current');
  expect(await freshToken(user(7))).toBe('replaced');
});
