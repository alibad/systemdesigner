import { generateKeyPairSync } from 'node:crypto';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../app/api/admin-activity/route';

const firebaseId = 'learner-account-1';
const feedbackId = '12345678901234567890';
const group = 'system-designer@googlegroups.com';
const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
  .export({ format: 'pem', type: 'pkcs8' });

function request(body: object, token = true) {
  return new NextRequest('https://example.test/api/admin-activity', {
    method: 'POST',
    headers: token ? { Authorization: 'Bearer test-id-token' } : {},
    body: JSON.stringify(body),
  });
}

function mockFirestore({ owner = firebaseId, duplicate = false, recent = true } = {}) {
  const writes: { url: string; fields: unknown }[] = [];
  const fetchMock = vi.fn(async (resource: string, options?: RequestInit) => {
    const url = new URL(resource);
    if (url.host === 'identitytoolkit.googleapis.com') {
      return Response.json({ users: [{ localId: firebaseId, email: 'private@example.com' }] });
    }
    if (url.host === 'oauth2.googleapis.com') {
      return Response.json({ access_token: 'test-oauth-token', expires_in: 3600 });
    }
    if (url.host !== 'firestore.googleapis.com') throw new Error('Unexpected network call');
    if (options?.method === 'POST') {
      writes.push({ url: resource, fields: JSON.parse(String(options.body)).fields });
      return Response.json({}, { status: duplicate && writes.length > 1 ? 409 : 200 });
    }
    return Response.json({
      createTime: new Date(Date.now() - (recent ? 1000 : 31 * 60_000)).toISOString(),
      fields: {
        userId: { stringValue: owner },
        category: { stringValue: 'bug' },
        feedback: { stringValue: 'Private learner report' },
      },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { writes, fetchMock };
}

describe('System Designer admin activity email', () => {
  beforeEach(() => {
    vi.stubEnv('ADMIN_EMAIL_GROUP', group);
    vi.stubEnv('ADMIN_ACTIVITY_FIRESTORE_SERVICE_ACCOUNT', JSON.stringify({
      project_id: 'test-project',
      client_email: 'test-sender@example.test',
      private_key: privateKey,
    }));
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'test-project');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'test-web-key');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('uses the configured Group and stable queue ID for signup retries', async () => {
    const { writes } = mockFirestore({ duplicate: true });
    const body = { source: 'user-registration', to: 'ignored@example.com', message: 'ignored content' };
    expect((await POST(request(body))).status).toBe(204);
    expect((await POST(request(body))).status).toBe(204);
    expect(writes).toHaveLength(2);
    expect(writes[0]).toEqual(writes[1]);
    expect(writes[0].url).toContain('/mail?documentId=admin-activity-');
    expect(writes[0].fields).toMatchObject({
      to: { arrayValue: { values: [{ stringValue: group }] } },
      message: {
        mapValue: {
          fields: {
            subject: { stringValue: '[System Designer] New learner account' },
            html: { stringValue: expect.stringContaining('/admin/users/' + firebaseId) },
            text: { stringValue: expect.stringContaining('/admin/users/' + firebaseId) },
          },
        },
      },
    });
    expect(JSON.stringify(writes[0])).not.toMatch(/private@example|ignored@example|ignored content/);
  });

  it('summarizes an owned bug report and leaves its text in the app', async () => {
    const { writes } = mockFirestore();
    expect((await POST(request({ source: 'feedback-system', feedbackId }))).status).toBe(204);
    expect(JSON.stringify(writes)).toContain('Feedback needs attention');
    expect(JSON.stringify(writes)).not.toContain('Private learner report');
  });

  it('leaves someone else’s feedback out of the queue', async () => {
    const { writes } = mockFirestore({ owner: 'another-learner' });
    expect((await POST(request({ source: 'feedback-system', feedbackId }))).status).toBe(204);
    expect(writes).toHaveLength(0);
  });

  it('leaves old signups out of the queue', async () => {
    const { writes } = mockFirestore({ recent: false });
    expect((await POST(request({ source: 'user-registration' }))).status).toBe(204);
    expect(writes).toHaveLength(0);
  });

  it('rejects direct inbox destinations and unauthenticated activity', async () => {
    const { fetchMock } = mockFirestore();
    expect((await POST(request({ source: 'user-registration' }, false))).status).toBe(401);
    vi.stubEnv('ADMIN_EMAIL_GROUP', 'admin@example.com');
    expect((await POST(request({ source: 'user-registration' }))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
