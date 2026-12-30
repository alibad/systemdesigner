import { describe, expect, it } from 'vitest';
import { adminEmail, feedbackResolvedEmail, teamRecipients, TEAM_GROUP } from './emails';
import type { AdminNotification } from './firebase-types';

const alert = (over: Record<string, unknown>) =>
  ({ type: 'user_activity', priority: 'medium', title: 'New User Registration', message: 'New user Sam has registered', source: 'user-registration', ...over }) as unknown as AdminNotification;

describe('teamRecipients', () => {
  it('always uses the group on the live site, whatever the admin list says', () => {
    expect(teamRecipients('system-designer-net', 'someone@example.com')).toEqual([TEAM_GROUP]);
  });
  it('lets a fork name its own people, and sends nothing without them', () => {
    expect(teamRecipients('my-fork', 'a@example.com, b@example.com')).toEqual(['a@example.com', 'b@example.com']);
    expect(teamRecipients('my-fork', '')).toEqual([]);
  });
});

describe('adminEmail', () => {
  it('says who signed up and from where', () => {
    const mail = adminEmail('n1', alert({
      data: { userId: 'u1', userName: 'Sam Lee', userEmail: 'sam@example.com', deviceInfo: { browser: 'Chrome', os: 'Windows', isMobile: false, location: { city: 'Doha', country: 'Qatar' } } },
      actions: [{ label: 'View User', url: '/admin/users/u1', type: 'view' }],
    }));
    expect(mail.subject).toBe('New user: sam@example.com');
    expect(mail.text).toContain('Sam Lee signed up');
    expect(mail.text).toContain('From: Doha, Qatar');
    expect(mail.html).toContain('/admin/users/u1');
    expect(mail.html).not.toContain('[object Object]');
  });
  it('quotes feedback in full and never runs what someone typed', () => {
    const mail = adminEmail('n2', alert({
      type: 'feedback', source: 'feedback-system',
      data: { feedbackCategory: 'Bug', feedbackText: '<img src=x onerror=alert(1)> broken', pageTitle: 'Caching', pageUrl: 'https://www.systemdesigner.net/caching', pagePath: '/caching' },
    }));
    expect(mail.subject).toBe('Feedback on “Caching”');
    expect(mail.html).not.toContain('<img src=x');
    expect(mail.text).toContain('broken');
  });
});

it('feedbackResolvedEmail thanks the person and says what changed', () => {
  const mail = feedbackResolvedEmail({ userName: 'Sam Lee', category: 'Bug', feedback: 'The diagram is cut off', url: '/caching' }, 'It fits on phones now.');
  expect(mail.text).toContain('It fits on phones now.');
  expect(mail.text).toContain('The diagram is cut off');
});
