import { AdminAuthenticationError, verifyFirebaseAdminToken } from '@/lib/server-admin-auth';

/** 200 when the ID token belongs to an admin: the same check the content editor uses. */
export async function adminStatus(token: string): Promise<200 | 401 | 403 | 503> {
  if (!token) return 401;
  try {
    await verifyFirebaseAdminToken(token);
    return 200;
  } catch (error) {
    if (error instanceof AdminAuthenticationError) return error.status;
    throw error;
  }
}
