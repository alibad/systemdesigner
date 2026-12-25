import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import type { AdminNotification, Feedback } from './firebase-types';
import { NotificationService } from './notification-service';
import { latestDate, storedDate } from './stored-date';

// The records the admin's numbers count, read together so that a number and the list it opens always agree.

export interface AdminDevice {
  key: string;
  browser: string;
  os: string;
  device: string;
  isMobile: boolean;
  logins: number;
  place: string;
  firstSeen: number | null;
  lastSeen: number | null;
}

export interface AdminBoard {
  id: string;
  uid: string;
  title: string;
  description?: string;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface AdminUser {
  uid: string;
  name: string;
  email: string | null;
  photoURL?: string;
  isAdmin: boolean;
  isAnonymous: boolean;
  createdAt: number | null;
  lastSeen: number | null;
  level: number;
  xp: number;
  streak: number;
  longestStreak: number;
  minutes: number;
  achievements: { id: string; at: number | null }[];
  devices: AdminDevice[];
  boards: AdminBoard[];
}

export interface AdminLesson {
  uid: string;
  slug: string;
  section: string;
  completed: boolean;
  at: number | null;
}

/** One person on one quiz: the best score, and how many times they tried. */
export interface AdminQuiz {
  uid: string;
  topicId: string;
  category: string;
  best: number;
  attempts: number;
  at: number | null;
}

/** A highlight or a note: who made it and where, never what it says. */
export interface AdminMark {
  uid: string;
  kind: 'highlight' | 'note';
  page: string;
  at: number | null;
}

export interface AdminPlan {
  id: string;
  uid: string;
  title: string;
  slug?: string;
  status: string;
  topics: string[];
  createdAt: number | null;
}

export interface AdminFeedback extends Omit<Feedback, 'createdAt'> {
  id: string;
  at: number | null;
}

export interface AdminNotice extends Omit<AdminNotification, 'createdAt'> {
  at: number | null;
}

export interface AdminRecords {
  users: AdminUser[];
  lessons: AdminLesson[];
  quizzes: AdminQuiz[];
  marks: AdminMark[];
  plans: AdminPlan[];
  feedback: AdminFeedback[];
  notices: AdminNotice[];
  /** Collections that could not be read, in words. */
  failed: string[];
}

export const SECTIONS = ['fundamentals', 'genai', 'ml-systems', 'technology', 'case-studies', 'practice', 'reference', 'tools'];

type Doc = { id: string } & Record<string, any>;

const ms = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return storedDate(value)?.getTime() ?? null;
};
const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);
const newest = <T>(items: T[], at: (item: T) => number | null) => items.sort((a, b) => (at(b) ?? 0) - (at(a) ?? 0));

/** The page a highlight or note is on, as a path. */
const pathOf = (url: unknown): string => {
  try {
    return new URL(String(url ?? ''), 'https://site.invalid').pathname;
  } catch {
    return '/';
  }
};

function toDevice(d: any, i: number): AdminDevice {
  const place = [d.location?.city, d.location?.country_name || d.location?.country].filter(Boolean).join(', ');
  return {
    key: d.fingerprint || String(i),
    browser: d.browser || 'Unknown browser',
    os: d.os || 'Unknown system',
    device: d.device || 'Unknown device',
    isMobile: Boolean(d.isMobile),
    logins: d.loginCount || 0,
    place: place || 'Unknown place',
    firstSeen: ms(d.firstSeen),
    lastSeen: ms(d.lastSeen),
  };
}

export function toUser(d: Doc): AdminUser {
  const stats = d.stats ?? {};
  const isAnonymous = Boolean(d.isAnonymous);
  return {
    uid: d.id,
    name: d.displayName || d.email || (isAnonymous ? 'Guest' : 'No name'),
    email: d.email || null,
    photoURL: d.photoURL,
    isAdmin: Boolean(d.isAdmin),
    isAnonymous,
    createdAt: ms(d.createdAt),
    lastSeen: latestDate(d.lastActive, d.lastLoginAt, stats.lastActivityDate)?.getTime() ?? null,
    level: stats.level || 1,
    xp: stats.totalXP || 0,
    streak: stats.currentStreak || 0,
    longestStreak: stats.longestStreak || 0,
    minutes: stats.totalTimeSpentMinutes || 0,
    achievements: list(stats.unlockedAchievements).map((a) => ({ id: a.achievementId, at: ms(a.unlockedAt) })),
    devices: list(d.devices).map(toDevice),
    boards: list(d.whiteboards).map((w) => ({
      id: w.id,
      uid: d.id,
      title: w.title || 'Untitled',
      description: w.description,
      createdAt: ms(w.createdAt),
      updatedAt: ms(w.updatedAt),
    })),
  };
}

/** Progress is one document per person, with a map of lessons for each section and a list of quizzes. */
export function toProgress(d: Doc): { lessons: AdminLesson[]; quizzes: AdminQuiz[] } {
  return {
    lessons: SECTIONS.flatMap((section) =>
      Object.entries((d[section] ?? {}) as Record<string, any>)
        .filter(([, lesson]) => lesson)
        .map(([slug, lesson]) => ({
          uid: d.id,
          slug: lesson.item || slug,
          section,
          completed: Boolean(lesson.completed),
          at: ms(lesson.completedAt),
        })),
    ),
    quizzes: list(d.quizzes)
      .filter((q) => q?.topicId)
      .map((q) => ({
        uid: d.id,
        topicId: q.topicId,
        category: q.category || '',
        best: q.bestScore || 0,
        attempts: Math.max(q.attempts || 0, 1),
        at: ms(q.lastAttempt),
      })),
  };
}

export async function getAdminRecords(): Promise<AdminRecords> {
  const failed: string[] = [];
  const read = async (name: string, words: string): Promise<Doc[]> => {
    try {
      return (await getDocs(collection(db, name))).docs.map((d) => ({ ...d.data(), id: d.id }));
    } catch (error) {
      console.error(`Admin records: ${name} could not be read:`, error);
      failed.push(words);
      return [];
    }
  };
  const [users, progress, annotations, plans, feedback, notices] = await Promise.all([
    read('users', 'users'),
    read('progress', 'lessons and quizzes'),
    read('annotations', 'highlights and notes'),
    read('learningPlans', 'learning plans'),
    read('feedback', 'feedback'),
    NotificationService.getRecentNotifications(500),
  ]);
  // Without the people there is nothing to show.
  if (failed.includes('users')) throw new Error('The users could not be read.');

  const learned = progress.map(toProgress);
  const { getContentById } = await import('./content-registry');
  const mark = (uid: string, kind: AdminMark['kind']) => (m: any): AdminMark => ({ uid, kind, page: pathOf(m.pageUrl), at: ms(m.timestamp) });
  return {
    users: newest(users.map(toUser), (u) => u.createdAt),
    lessons: newest(learned.flatMap((p) => p.lessons), (l) => l.at),
    quizzes: newest(
      learned.flatMap((p) => p.quizzes).map((q) => ({ ...q, category: q.category || getContentById(q.topicId)?.section || 'unknown' })),
      (q) => q.at,
    ),
    marks: newest(
      annotations.flatMap((a) => [...list(a.highlights).map(mark(a.id, 'highlight')), ...list(a.notes).map(mark(a.id, 'note'))]),
      (m) => m.at,
    ),
    plans: newest(
      plans.map((p) => ({
        id: p.id,
        uid: p.userId,
        title: p.title || 'Untitled plan',
        slug: p.slug,
        status: p.status || 'active',
        topics: list(p.topics).map((t) => (typeof t === 'string' ? t : t?.contentId)).filter(Boolean),
        createdAt: ms(p.createdAt),
      })),
      (p) => p.createdAt,
    ),
    feedback: newest(feedback.map(({ createdAt, ...f }) => ({ ...f, at: ms(createdAt) }) as AdminFeedback), (f) => f.at),
    notices: notices.map(({ createdAt, ...x }) => ({ ...x, at: ms(createdAt) })),
    failed,
  };
}

export const averageScore = (quizzes: AdminQuiz[]) =>
  quizzes.length ? Math.round(quizzes.reduce((sum, q) => sum + q.best, 0) / quizzes.length) : 0;
export const attemptsIn = (quizzes: AdminQuiz[]) => quizzes.reduce((sum, q) => sum + q.attempts, 0);
