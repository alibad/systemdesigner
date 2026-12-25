import { del, list, put } from '@vercel/blob';
import { isEmailAdmin } from '@/lib/admin-security';
import { PEOPLE_FEATURES } from '@/lib/people-features';
import { createPeople } from '@/lib/real-people/people-server';
import { blobPeople } from '@/lib/real-people/people-store-blob';
import { SITE_URL } from '@/lib/site-config';
import { adminStatus } from '@/lib/walkthroughs/access';

interface AccountRecord {
  localId?: string;
  email?: string;
  emailVerified?: boolean;
  createdAt?: string;
  providerUserInfo?: unknown[];
}

/** The account behind an ID token. Every visitor gets an anonymous one; those are not signups. */
export async function peopleAccount(idToken: string, fetchImpl: typeof fetch = fetch) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  const response = await fetchImpl(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      cache: 'no-store',
    },
  );
  if (response.status >= 500) throw new Error(`Account lookup answered ${response.status}`);
  if (!response.ok) return null;
  const account = ((await response.json()) as { users?: AccountRecord[] }).users?.[0];
  if (!account?.localId || (!account.email && !account.providerUserInfo?.length)) return null;
  return {
    uid: account.localId,
    createdAt: Number(account.createdAt),
    staff: account.emailVerified === true && isEmailAdmin(account.email?.toLowerCase() ?? ''),
  };
}

/** The private Blob store visits are kept in, once it is connected to this Vercel project. */
function store() {
  const storeId = process.env.PEOPLE_STORE_ID?.trim();
  if (!storeId) return null;
  return blobPeople({
    put: (path, body, options) => put(path, body, { ...options, storeId }),
    list: (options) => list({ ...options, storeId }),
    del: (paths) => del(paths, { storeId }),
  });
}

export const people = createPeople({
  app: { id: 'system-designer', name: 'System Designer', url: SITE_URL, adminUrl: `${SITE_URL}/admin/people` },
  store,
  features: PEOPLE_FEATURES,
  account: peopleAccount,
  isAdmin: async (token) => (await adminStatus(token)) === 200,
  readKey: () => process.env.FUNNEL_READ_KEY,
});
