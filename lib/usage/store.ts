import { createSign } from 'node:crypto';
import type { VisitorRecord } from './real-people';

/**
 * Visitor records in Firestore, written only by this server. The browser has no access: no rule in
 * firestore.rules matches this collection, and Firestore refuses what no rule allows.
 */
const COLLECTION = 'usageVisitors';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

type Value =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { arrayValue: { values?: Value[] } }
  | { mapValue: { fields?: Record<string, Value> } };
interface Doc {
  name: string;
  fields?: Record<string, Value>;
  updateTime: string;
}

export function encode(value: unknown): Value {
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'number') return { integerValue: String(Math.round(value)) };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { mapValue: { fields: encodeFields(value as object) } };
}
export const encodeFields = (value: object) =>
  Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, encode(v)]),
  );
export function decode(value: Value): unknown {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(decode);
  return decodeFields(value.mapValue.fields);
}
export const decodeFields = (fields: Record<string, Value> = {}) =>
  Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));

/** True once the server credential is set. Until then nothing is counted and nothing breaks. */
export const usageConnected = () => Boolean(process.env.USAGE_SERVICE_ACCOUNT?.trim());

let cached: { config: string; token: string; until: number } | null = null;

async function connect() {
  const config = process.env.USAGE_SERVICE_ACCOUNT?.trim();
  if (!config) throw new Error('USAGE_SERVICE_ACCOUNT is not set.');
  const account = JSON.parse(config) as {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error('USAGE_SERVICE_ACCOUNT is not a service account key.');
  }
  if (cached?.config !== config || cached.until < Date.now()) {
    const iat = Math.floor(Date.now() / 1000);
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const claim = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: TOKEN_URL,
      iat,
      exp: iat + 3600,
    })}`;
    const signature = createSign('RSA-SHA256').update(claim).sign(account.private_key, 'base64url');
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${claim}.${signature}`,
      }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Google refused the usage service account (${res.status}).`);
    const { access_token, expires_in } = (await res.json()) as {
      access_token: string;
      expires_in: number;
    };
    cached = { config, token: access_token, until: Date.now() + (expires_in - 60) * 1000 };
  }
  return {
    root: `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents`,
    headers: { Authorization: `Bearer ${cached.token}`, 'Content-Type': 'application/json' },
  };
}

/**
 * Reads one visitor, applies the change and writes it back only if nobody else wrote in between.
 * Two tabs can report at once, so a lost race is tried again.
 */
export async function updateVisitor(
  id: string,
  change: (before: VisitorRecord | null) => VisitorRecord,
): Promise<void> {
  const { root, headers } = await connect();
  const url = `${root}/${COLLECTION}/${id}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const found = await fetch(url, { headers, cache: 'no-store' });
    if (!found.ok && found.status !== 404) throw new Error(`Visitor read failed (${found.status}).`);
    const doc = found.ok ? ((await found.json()) as Doc) : null;
    const before = doc ? (decodeFields(doc.fields) as unknown as VisitorRecord) : null;
    const after = change(before);
    if (after === before) return;
    const guard = doc
      ? `currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`
      : 'currentDocument.exists=false';
    const saved = await fetch(`${url}?${guard}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ fields: encodeFields(after) }),
      cache: 'no-store',
    });
    if (saved.ok) return;
    if (![400, 409, 412].includes(saved.status)) {
      throw new Error(`Visitor write failed (${saved.status}).`);
    }
  }
  throw new Error('Visitor write kept colliding.');
}

async function query(structuredQuery: object): Promise<VisitorRecord[]> {
  const { root, headers } = await connect();
  const res = await fetch(`${root}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: COLLECTION }], ...structuredQuery } }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Visitor list failed (${res.status}).`);
  const rows = (await res.json()) as { document?: Doc }[];
  return rows.flatMap((row) =>
    row.document ? [decodeFields(row.document.fields) as unknown as VisitorRecord] : [],
  );
}

const byFirstSeen = [{ field: { fieldPath: 'firstSeenAt' }, direction: 'ASCENDING' }];

export const visitorsSince = (since: number) =>
  query({
    where: {
      fieldFilter: {
        field: { fieldPath: 'firstSeenAt' },
        op: 'GREATER_THAN_OR_EQUAL',
        value: encode(since),
      },
    },
    orderBy: byFirstSeen,
  });

export const firstVisitor = async () =>
  (await query({ orderBy: byFirstSeen, limit: 1 }))[0]?.firstSeenAt ?? null;
