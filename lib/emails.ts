/**
 * What System Designer's emails say. The layout is email-kit.ts, installed from Hangar: no email HTML is written here.
 */
import { renderEmail, type Block, type Brand, type Email, type Fact, type Message, type Tone } from './email-kit';
import type { AdminNotification } from './firebase-types';

const SITE = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.systemdesigner.net').replace(/\/$/, '');

const BRAND: Brand = {
  name: 'System Designer',
  color: '#047857',
  logo: `${SITE}/icons/icon-192x192.png`,
  site: SITE,
};

/** The Google Group for everything about System Designer: sign-ups, feedback, errors. */
export const TEAM_GROUP = 'system-designer@googlegroups.com';

/**
 * Who hears about activity. The live site always writes to the group, never to one person's address. A fork names
 * its own people in ADMIN_NOTIFICATION_EMAILS (or NEXT_PUBLIC_ADMIN_EMAILS); without those it sends nothing.
 */
export function teamRecipients(
  projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  configured = process.env.ADMIN_NOTIFICATION_EMAILS || process.env.NEXT_PUBLIC_ADMIN_EMAILS
): string[] {
  if (projectId === 'system-designer-net') return [TEAM_GROUP];
  return (configured || '').split(',').map((email) => email.trim()).filter(Boolean);
}

const absolute = (url: string) => (/^https?:/i.test(url) ? url : `${SITE}${url.startsWith('/') ? '' : '/'}${url}`);
const words = (key: string) => {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};
const shown = (value: unknown) => (typeof value === 'object' ? JSON.stringify(value) : String(value));
const has = (value: unknown) => value !== undefined && value !== null && value !== '';

/** Data the email shows in a better place than the small print. */
const PLACED = new Set([
  'feedbackText', 'feedbackCategory', 'pageTitle', 'pageUrl', 'pagePath', 'userName', 'displayName', 'userEmail', 'email',
  'deviceInfo', 'location', 'ipAddress',
]);

function deviceFacts(data: Record<string, any>): Fact[] {
  const device = data.deviceInfo || {};
  const place = data.location || device.location || {};
  const where = [place.city, place.country].filter(Boolean).join(', ');
  const what = [device.browser, device.os, device.isMobile === undefined ? '' : device.isMobile ? 'phone' : 'computer'].filter(Boolean).join(', ');
  return [
    ...(where ? [{ label: 'From', value: where }] : []),
    ...(what ? [{ label: 'Device', value: what }] : []),
  ];
}

/** An alert for the team: a sign-up, feedback, an achievement, an error. */
export function adminEmail(id: string, notification: AdminNotification, at = new Date()): Message {
  const data = (notification.data || {}) as Record<string, any>;
  const name = data.userName || data.displayName;
  const address = data.userEmail || data.email;
  const person = name || address || 'Someone';
  const urgent = notification.priority === 'urgent';
  const blocks: Block[] = [];
  const facts: Fact[] = [];

  let subject = notification.title;
  let title = notification.title;
  let lead: string | undefined = notification.message;
  let kind = words(notification.type);
  let tone: Tone = urgent ? 'bad' : notification.priority === 'high' ? 'warn' : 'plain';

  if (notification.type === 'feedback') {
    kind = urgent ? 'Urgent feedback' : `${data.feedbackCategory || 'New'} feedback`;
    title = data.pageTitle ? `Feedback on “${data.pageTitle}”` : 'New feedback';
    subject = `${urgent ? 'Urgent: ' : ''}${title}`;
    lead = undefined;
    blocks.push({ type: 'quote', text: data.feedbackText || notification.message, from: address });
    if (data.pageUrl) facts.push({ label: 'Page', value: data.pagePath || data.pageUrl, url: absolute(data.pageUrl) });
  } else if (data.achievementTitle) {
    kind = `${words(String(data.achievementRarity || ''))} achievement`.trim();
    tone = 'good';
    title = `${person} earned “${data.achievementTitle}”`;
    subject = title;
    lead = data.achievementDescription;
  } else if (notification.source === 'user-registration') {
    kind = 'New user';
    tone = 'good';
    title = `${person} signed up`;
    subject = `New user: ${address || person}`;
    lead = undefined;
  } else if (notification.type === 'error' || notification.type === 'system_health') {
    kind = 'Problem';
    tone = 'bad';
    subject = `Problem: ${data.errorCode || notification.title}`;
  }

  if (notification.type !== 'feedback' || name) {
    if (name && address) facts.unshift({ label: 'Who', value: `${name} (${address})` });
    else if (name || address) facts.unshift({ label: 'Who', value: name || address });
  }
  facts.push(...deviceFacts(data));
  if (facts.length) blocks.push({ type: 'facts', rows: facts });

  const [first, ...more] = notification.actions || [];
  const details: Fact[] = [
    ...Object.entries(data).filter(([key, value]) => !PLACED.has(key) && has(value)).map(([key, value]) => ({ label: words(key), value: shown(value) })),
    ...(data.ipAddress || data.deviceInfo?.ip ? [{ label: 'IP address', value: data.ipAddress || data.deviceInfo.ip }] : []),
    { label: 'When', value: `${at.toISOString().slice(0, 16).replace('T', ' ')} UTC` },
    { label: 'Alert', value: id },
  ];

  const email: Email = {
    subject,
    preview: notification.type === 'feedback' ? data.feedbackText || notification.message : notification.message,
    kind,
    tone,
    title,
    lead,
    blocks,
    action: first ? { label: first.label, url: absolute(first.url) } : { label: 'Open the admin page', url: `${SITE}/admin` },
    links: more.map((a) => ({ label: a.label, url: absolute(a.url) })),
    details,
    why: 'Sent to the System Designer team group.',
    manage: { label: 'All alerts', url: `${SITE}/admin/notifications` },
  };
  return renderEmail(BRAND, email);
}

/** Tells someone that what they reported has been dealt with. */
export function feedbackResolvedEmail(feedback: { userName?: string | null; category?: string; feedback: string; url?: string }, notes: string): Message {
  return renderEmail(BRAND, {
    subject: 'Your System Designer feedback is dealt with',
    preview: notes || feedback.feedback,
    kind: 'Your feedback',
    tone: 'good',
    title: feedback.userName ? `Done, ${feedback.userName.trim().split(/\s+/)[0]}. Thank you` : 'Done. Thank you',
    blocks: [
      { type: 'quote', text: feedback.feedback, from: 'Your feedback' },
      { type: 'text', title: 'What we did', text: notes || 'We looked into it and made the change.' },
    ],
    action: feedback.url ? { label: 'See the page', url: absolute(feedback.url) } : { label: 'Open System Designer', url: SITE },
    why: 'You got this because you sent us feedback.',
  });
}
