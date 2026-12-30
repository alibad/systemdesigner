import { createSign } from 'node:crypto';

const tokenUrl = 'https://oauth2.googleapis.com/token';

let cachedToken: { key: string; value: string; expiresAt: number } | undefined;

async function firestoreAccessToken(config: string, projectId: string) {
  if (cachedToken?.key === config && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  const credentials = JSON.parse(config) as {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  if (credentials.project_id !== projectId || !credentials.client_email || !credentials.private_key) {
    throw new Error('Invalid admin activity Firestore credentials');
  }
  const issuedAt = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const assertion = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: tokenUrl,
    iat: issuedAt,
    exp: issuedAt + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(assertion).sign(credentials.private_key, 'base64url');
  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${assertion}.${signature}`,
    }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Firestore authorization failed');

  const result = await response.json() as { access_token?: string; expires_in?: number };
  if (!result.access_token) throw new Error('Firestore access token is missing');
  cachedToken = {
    key: config,
    value: result.access_token,
    expiresAt: Date.now() + Math.max(0, (result.expires_in ?? 0) - 60) * 1000,
  };
  return result.access_token;
}

interface ActivityDocument {
  createTime: string;
  fields?: Record<string, { stringValue?: string }>;
}

export async function getActivityFirestore(config: string, projectId: string) {
  const token = await firestoreAccessToken(config, projectId);
  const documentsUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  return {
    async read(collection: 'users' | 'feedback', id: string): Promise<ActivityDocument | null> {
      const response = await fetch(`${documentsUrl}/${collection}/${encodeURIComponent(id)}`, {
        headers,
        cache: 'no-store',
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Admin activity document read failed');
      return response.json();
    },

    async queue(id: string, to: string, message: { subject: string; html: string; text: string }) {
      const response = await fetch(`${documentsUrl}/mail?documentId=${encodeURIComponent(id)}`, {
        method: 'POST',
        headers,
        cache: 'no-store',
        body: JSON.stringify({
          fields: {
            to: { arrayValue: { values: [{ stringValue: to }] } },
            message: {
              mapValue: {
                fields: {
                  subject: { stringValue: message.subject },
                  html: { stringValue: message.html },
                  text: { stringValue: message.text },
                },
              },
            },
          },
        }),
      });
      if (!response.ok && response.status !== 409) throw new Error('Admin activity mail write failed');
    },
  };
}
