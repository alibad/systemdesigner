import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isActivitySource, renderAdminActivityEmail } from '@/lib/admin-activity-email';
import { getActivityFirestore } from '@/lib/admin-activity-firestore';
import {
  AdminAuthenticationError,
  lookupFirebaseAccount,
  readBearerToken,
} from '@/lib/server-admin-auth';
import { APP_URL } from '@/lib/site-config';

export const runtime = 'nodejs';

function newEventDate(createTime?: string) {
  const timestamp = Date.parse(createTime ?? '');
  const elapsedMs = Date.now() - timestamp;
  return elapsedMs >= 0 && elapsedMs < 30 * 60_000 ? new Date(timestamp) : null;
}

export async function POST(request: NextRequest) {
  const group = process.env.ADMIN_EMAIL_GROUP?.trim();
  if (!group) return new NextResponse(null, { status: 204 });
  const credentials = process.env.ADMIN_ACTIVITY_FIRESTORE_SERVICE_ACCOUNT;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!/^[a-z\d][a-z\d._-]*@googlegroups\.com$/i.test(group) || !credentials || !projectId) {
    return NextResponse.json({ error: 'Admin activity email is misconfigured.' }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => null);
    const source = body?.source;
    if (!isActivitySource(source)) {
      return NextResponse.json({ error: 'Unknown admin activity.' }, { status: 400 });
    }
    const { localId } = await lookupFirebaseAccount(readBearerToken(request));
    const firestore = await getActivityFirestore(credentials, projectId);
    const now = new Date();
    let occurredAt = now;
    let event: typeof source | 'urgent-feedback' = source;
    // Collapse repeated lightweight activity for this learner into one entry per hour.
    let key = `${source}:${localId}:${now.toISOString().slice(0, 13)}`;

    if (source === 'user-registration') {
      const user = await firestore.read('users', localId);
      const createdAt = newEventDate(user?.createTime);
      if (!createdAt) return new NextResponse(null, { status: 204 });
      occurredAt = createdAt;
      key = `${source}:${localId}`;
    }

    if (source === 'feedback-system') {
      const id = body?.feedbackId;
      if (typeof id !== 'string' || !/^[a-z\d]{20}$/i.test(id)) {
        return NextResponse.json({ error: 'A feedback record is required.' }, { status: 400 });
      }
      const feedback = await firestore.read('feedback', id);
      const createdAt = newEventDate(feedback?.createTime);
      if (!createdAt || feedback?.fields?.userId?.stringValue !== localId) {
        return new NextResponse(null, { status: 204 });
      }
      const category = feedback.fields?.category?.stringValue;
      const description = feedback.fields?.feedback?.stringValue ?? '';
      if (category === 'bug' || /\b(bug|error|broken|urgent|critical)\b/i.test(description)) {
        event = 'urgent-feedback';
      }
      occurredAt = createdAt;
      key = `${source}:${id}`;
    }

    const id = 'admin-activity-' + createHash('sha256').update(key).digest('hex');
    const message = renderAdminActivityEmail(event, occurredAt, APP_URL, localId);
    await firestore.queue(id, group, message);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof AdminAuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Admin activity could not be queued.', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Admin activity could not be queued.' }, { status: 502 });
  }
}
