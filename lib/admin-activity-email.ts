const eventDetails = {
  'user-registration': {
    title: 'New learner account',
    description: 'A learner created an account in System Designer.',
    path: '/admin/users',
    action: 'View learner accounts',
  },
  'feedback-system': {
    title: 'New product feedback',
    description: 'A report is ready to review in the feedback inbox.',
    path: '/admin/feedback',
    action: 'Review feedback',
  },
  'urgent-feedback': {
    title: 'Feedback needs attention',
    description: 'A learner submitted a bug report or flagged an urgent issue.',
    path: '/admin/feedback',
    action: 'Review feedback',
  },
  'content-analytics': {
    title: 'Lesson completion milestone',
    description: 'A lesson reached a completion milestone.',
    path: '/admin/content',
    action: 'View content analytics',
  },
  'system-monitoring': {
    title: 'System alert',
    description: 'System monitoring flagged an event for review.',
    path: '/admin/notifications',
    action: 'Review notifications',
  },
  'gamification-system': {
    title: 'Learner achievement',
    description: 'A learner unlocked an achievement or reached a milestone.',
    path: '/admin/notifications',
    action: 'Review notifications',
  },
  'learning-plan-system': {
    title: 'Learning plan created',
    description: 'A learner created a learning plan.',
    path: '/admin/users',
    action: 'View learner accounts',
  },
  'ai-interaction-system': {
    title: 'AI assistance used',
    description: 'A learner used an AI explanation or chat.',
    path: '/admin/notifications',
    action: 'Review notifications',
  },
  'content-engagement-system': {
    title: 'Lesson annotation',
    description: 'A learner added a highlight or note.',
    path: '/admin/notifications',
    action: 'Review notifications',
  },
  'whiteboard-system': {
    title: 'Whiteboard activity',
    description: 'A learner created or shared a whiteboard.',
    path: '/admin/whiteboards',
    action: 'View whiteboards',
  },
  'quiz-analytics': {
    title: 'Quiz needs review',
    description: 'A quiz crossed the low-score threshold.',
    path: '/admin/quiz-analytics',
    action: 'Review quizzes',
  },
} as const;

type ActivityEmailKind = keyof typeof eventDetails;
export type ActivitySource = Exclude<ActivityEmailKind, 'urgent-feedback'>;

export function isActivitySource(source: unknown): source is ActivitySource {
  return typeof source === 'string' && source !== 'urgent-feedback' &&
    Object.hasOwn(eventDetails, source);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

export function renderAdminActivityEmail(
  kind: ActivityEmailKind,
  occurredAt: Date,
  appUrl: string,
  learnerId?: string,
) {
  const { title, description, path, action } = eventDetails[kind];
  const date = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(occurredAt) + ' UTC';
  const learnerPath = kind === 'user-registration' && learnerId
    ? `${path}/${encodeURIComponent(learnerId)}`
    : path;
  const href = new URL(learnerPath, appUrl).href;
  const safeHref = escapeHtml(href);
  const actionLabel = kind === 'user-registration' && learnerId ? 'View learner profile' : action;

  return {
    subject: `[System Designer] ${title}`,
    text: `SYSTEM DESIGNER · ADMIN ACTIVITY\n\n${title}\n${description}\n${date}\n\n${actionLabel}: ${href}\n\nDelivered to your System Designer Google Group.`,
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#eef2ff;color:#15213b;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2ff;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dbe4fa;border-collapse:separate;border-radius:16px;">
        <tr><td style="padding:20px 24px;background:#18294f;border-radius:15px 15px 0 0;color:#fff;font-size:16px;font-weight:bold;">System Designer</td></tr>
        <tr><td style="padding:26px 24px;">
          <p style="margin:0 0 8px;color:#405580;font-size:13px;line-height:1.5;">Admin activity &middot; ${escapeHtml(date)}</p>
          <h1 style="margin:0 0 10px;color:#15213b;font-size:25px;line-height:1.25;">${title}</h1>
          <p style="margin:0 0 22px;color:#364564;font-size:16px;line-height:1.6;">${description}</p>
          <a href="${safeHref}" style="display:inline-block;padding:12px 16px;border-radius:8px;background:#244bab;color:#fff;font-size:15px;line-height:1.4;font-weight:bold;text-decoration:underline;">${actionLabel}</a>
        </td></tr>
        <tr><td style="padding:15px 24px;border-top:1px solid #dbe4fa;color:#405580;font-size:13px;line-height:1.5;">Delivered to your System Designer Google Group.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}
