'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { DayBars, Facts, Rows, Section, useDetails, type Detail, type Row } from '@/components/admin-kit/admin-kit';
import { getContentById } from '@/lib/content-registry';
import { ACHIEVEMENTS } from '@/lib/gamification';
import {
  attemptsIn, averageScore, getAdminRecords,
  type AdminBoard, type AdminDevice, type AdminFeedback, type AdminLesson, type AdminMark, type AdminNotice,
  type AdminPlan, type AdminQuiz, type AdminRecords, type AdminUser,
} from '@/lib/admin-records';

// What the admin's numbers open into: the people, lessons, quizzes and feedback they count.

const DAY = 24 * 60 * 60 * 1000;
export const n = (value: number) => value.toLocaleString('en');
export const share = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : '–');
export const words = (text: string) => {
  const t = text.replace(/[_-]/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const SECTION_NAMES: Record<string, string> = { genai: 'GenAI', 'ml-systems': 'ML systems' };
export const sectionName = (key: string) => SECTION_NAMES[key] ?? words(key);
const KIND_NAMES: Record<string, string> = { ui: 'Look and feel' };
export const kindName = (key: string) => KIND_NAMES[key] ?? words(key || 'general');
const times = (count: number, one: string) => `${n(count)} ${count === 1 ? one : `${one}s`}`;

const lessonOf = (slug: string) =>
  ['', 'case-study-', 'practice-', 'reference-', 'tool-'].map((prefix) => getContentById(prefix + slug)).find(Boolean);
export const lessonName = (slug: string) => lessonOf(slug)?.title ?? words(slug);

const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10);
export const dateOf = (at: number | null) =>
  at ? new Date(at).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown';
const dayName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** One bar a day for the last 30 days, in UTC. */
export const lastDays = (at: (number | null)[]) => {
  const counts = new Map<string, number>();
  for (const t of at) if (t) counts.set(utcDay(t), (counts.get(utcDay(t)) ?? 0) + 1);
  return Array.from({ length: 30 }, (_, i) => utcDay(Date.now() - (29 - i) * DAY)).map((date) => ({ date, value: counts.get(date) ?? 0 }));
};
export const groups = <T,>(items: T[], key: (item: T) => string): [string, T[]][] => {
  const map = new Map<string, T[]>();
  for (const item of items) map.set(key(item), [...(map.get(key(item)) ?? []), item]);
  return [...map].sort((a, b) => b[1].length - a[1].length);
};
const activeSince = () => Date.now() - 7 * DAY;
export const isActive = (u: AdminUser) => (u.lastSeen ?? 0) > activeSince();

interface Records {
  load: () => Promise<AdminRecords>;
  loaded: AdminRecords | null;
  /** Repeat here what was just saved, so the counts are right without reading everything again. */
  change: (edit: (records: AdminRecords) => AdminRecords) => void;
}
const RecordsContext = createContext<Records | null>(null);

/** Reads the records once, the first time a page, a panel or the search needs them. */
export function AdminRecordsProvider({ children }: { children: ReactNode }) {
  const reading = useRef<Promise<AdminRecords> | null>(null);
  const [loaded, setLoaded] = useState<AdminRecords | null>(null);
  const load = useCallback(() => {
    if (!reading.current) {
      const mine = getAdminRecords();
      reading.current = mine;
      mine.then(
        (records) => { if (reading.current === mine) setLoaded(records); },
        () => { if (reading.current === mine) reading.current = null; },
      );
    }
    return reading.current;
  }, []);
  const change = useCallback((edit: (records: AdminRecords) => AdminRecords) => {
    const before = reading.current;
    if (!before) return;
    const after = before.then(edit);
    reading.current = after;
    after.then(setLoaded, () => {});
  }, []);
  const value = useMemo(() => ({ load, loaded, change }), [load, loaded, change]);
  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>;
}

export function useAdminRecords() {
  const records = useContext(RecordsContext);
  if (!records) throw new Error('useAdminRecords needs an AdminRecordsProvider.');
  return records;
}

/** Draws with the records once they are read, on a page or in a panel. */
export function WithRecords({ children }: { children: (records: AdminRecords) => ReactNode }) {
  const { load, loaded } = useAdminRecords();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    load().catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [load]);
  if (loaded) {
    return (
      <>
        {loaded.failed.length > 0 && (
          <p role="alert" className="mb-4 text-sm">Some records could not be read, so this may be short: {loaded.failed.join(', ')}.</p>
        )}
        {children(loaded)}
      </>
    );
  }
  if (failed) return <p role="alert" className="py-6 text-sm">The records could not be read. Reload the page to try again.</p>;
  return (
    <div role="status" aria-label="Reading the records" className="flex justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
    </div>
  );
}

function makeAdminDrill(open: (detail: Detail) => void) {
  const show = (detail: Omit<Detail, 'body'>, body: (records: AdminRecords) => ReactNode) =>
    open({ ...detail, body: <WithRecords>{body}</WithRecords> });
  const byId = (r: AdminRecords, uid: string | null | undefined) => r.users.find((u) => u.uid === uid);

  // ── People ──
  type Pick = (u: AdminUser, r: AdminRecords) => boolean;
  const personRow = (u: AdminUser, value?: ReactNode): Row => ({
    key: u.uid, label: u.name, sub: `joined ${dateOf(u.createdAt)}, last here ${dateOf(u.lastSeen)}`, value, onOpen: () => person(u),
  });
  /** Someone's row, also when the account is gone. */
  const anyRow = (r: AdminRecords, uid: string | null | undefined, value?: ReactNode): Row => {
    const u = byId(r, uid);
    return u ? personRow(u, value) : { key: uid || 'none', label: uid ? 'Deleted account' : 'Someone without an account', value };
  };
  /** Things grouped by who made them, most first. */
  const byPerson = <T extends { uid: string }>(r: AdminRecords, items: T[], onOpen: (u: AdminUser | undefined, some: T[]) => void, count: (some: T[]) => number = (some) => some.length): Row[] => {
    const ranked = groups(items, (i) => i.uid).map(([uid, some]) => ({ uid, some, value: count(some) })).sort((a, b) => b.value - a.value);
    return ranked.map(({ uid, some, value }) => ({ ...anyRow(r, uid, n(value)), sub: undefined, part: value / ranked[0].value, onOpen: () => onOpen(byId(r, uid), some) }));
  };

  const people = (title: string, sub: string, pick: Pick, when: (u: AdminUser) => number | null = (u) => u.createdAt, unit = 'signups', note?: (u: AdminUser) => ReactNode) =>
    show({ kicker: 'People', title, sub }, (r) => {
      const some = r.users.filter((u) => pick(u, r)).sort((a, b) => (when(b) ?? 0) - (when(a) ?? 0));
      return (
        <>
          {some.length > 1 && (
            <Section title="Last 30 days">
              <DayBars unit={unit} days={lastDays(some.map(when))} onOpen={(d) => people(dayName(d.date), `${title.toLowerCase()}, that day`, (u, rec) => pick(u, rec) && !!when(u) && utcDay(when(u)!) === d.date, when, unit, note)} />
            </Section>
          )}
          <Section title={some.length === 1 ? '1 person' : `${n(some.length)} people`}>
            <Rows rows={some.map((u) => personRow(u, note?.(u)))} empty="Nobody yet." />
          </Section>
        </>
      );
    });

  const person = (given: AdminUser) =>
    show({ kicker: 'Person', title: given.name, link: { label: 'Open full page', href: `/admin/users/${given.uid}` } }, (r) => {
      const u = byId(r, given.uid);
      if (!u) return <p className="py-6 text-sm">This account no longer exists.</p>;
      const mine = <T extends { uid: string }>(items: T[]) => items.filter((i) => i.uid === u.uid);
      const done = mine(r.lessons).filter((l) => l.completed);
      const quizzes = mine(r.quizzes);
      const marks = mine(r.marks);
      const sent = r.feedback.filter((f) => f.userId === u.uid);
      return (
        <>
          <Section title={u.email ?? 'No email on this account'}>
            <Facts facts={[
              { label: 'Lessons finished', value: n(done.length), onOpen: () => lessonList(u.name, done) },
              { label: 'Quizzes', value: n(quizzes.length), sub: quizzes.length ? `${averageScore(quizzes)}% average` : undefined, onOpen: () => quizList(u.name, 'Quizzes', quizzes) },
              { label: 'Level', value: n(u.level), sub: `${n(u.xp)} XP`, onOpen: () => level(u) },
              { label: 'Whiteboards', value: n(u.boards.length), onOpen: () => boardList(u.name, u.boards) },
              { label: 'Highlights and notes', value: n(marks.length), onOpen: () => markList(u.name, 'Highlights and notes', marks) },
              { label: 'Learning plans', value: n(mine(r.plans).length), onOpen: () => planList(u.name, mine(r.plans)) },
              { label: 'Devices', value: n(u.devices.length), onOpen: () => deviceList(u) },
              { label: 'Feedback', value: n(sent.length), onOpen: () => feedbackList('Feedback', sent, u.name) },
            ]} />
          </Section>
          <Section title="Account">
            <Rows rows={[
              { key: 'joined', label: 'Joined', value: dateOf(u.createdAt), onOpen: u.createdAt ? () => joinedOn(utcDay(u.createdAt!)) : undefined },
              { key: 'seen', label: 'Last here', value: dateOf(u.lastSeen) },
              { key: 'kind', label: 'Account', value: u.isAdmin ? 'Admin' : u.isAnonymous ? 'Guest' : 'Member' },
              { key: 'streak', label: 'Days in a row', value: n(u.streak), sub: `longest ${n(u.longestStreak)}`, onOpen: () => streaks() },
              { key: 'uid', label: 'User id', sub: u.uid },
            ]} />
          </Section>
        </>
      );
    });
  const personById = (r: AdminRecords, uid: string | null | undefined) => { const u = byId(r, uid); return u && (() => person(u)); };

  const users = () => people('Users', 'everyone with an account, guests included', () => true);
  const joinedOn = (day: string) => people(dayName(day), 'joined that day', (u) => !!u.createdAt && utcDay(u.createdAt) === day);
  const active = () => people('Active this week', 'here in the last 7 days', isActive, (u) => u.lastSeen, 'people, by the last day they were here');
  const admins = () => people('Admins', 'can open this admin', (u) => u.isAdmin);
  const guests = () => people('Guests', 'use the app without signing in', (u) => u.isAnonymous);
  const members = () => people('Members', 'signed in with an account', (u) => !u.isAnonymous);
  const streaks = () => people('On a streak', 'learned on two or more days in a row', (u) => u.streak > 1, (u) => u.lastSeen, 'people, by the last day they were here', (u) => times(u.streak, 'day'));

  const level = (u: AdminUser) =>
    open({
      kicker: u.name, title: `Level ${n(u.level)}`, value: `${n(u.xp)} XP`, sub: 'earned by learning',
      body: (
        <>
          <Facts facts={[
            { label: 'Days in a row', value: n(u.streak), sub: `longest ${n(u.longestStreak)}`, onOpen: streaks },
            { label: 'Time spent', value: `${n(Math.round(u.minutes / 60))} h`, sub: times(Math.round(u.minutes), 'minute') },
            { label: 'Achievements', value: n(u.achievements.length), sub: `of ${n(ACHIEVEMENTS.length)}`, onOpen: () => achievements(u) },
          ]} />
          <Section title="Latest achievements"><Rows rows={achievementRows(u).slice(0, 5)} empty="None yet." /></Section>
        </>
      ),
    });
  const achievementRows = (u: AdminUser): Row[] =>
    [...u.achievements].sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).map((a) => {
      const known = ACHIEVEMENTS.find((x) => x.id === a.id);
      return { key: a.id, label: known?.title ?? words(a.id), sub: known?.description, value: known?.reward?.xp ? `+${known.reward.xp} XP` : undefined, note: a.at ? dateOf(a.at) : undefined, onOpen: () => achievement(a.id) };
    });
  const achievements = (u: AdminUser) => {
    const locked = ACHIEVEMENTS.filter((a) => !u.achievements.some((x) => x.id === a.id));
    open({
      kicker: u.name, title: 'Achievements', value: n(u.achievements.length), sub: `of ${n(ACHIEVEMENTS.length)}`,
      body: (
        <>
          <Section title="Unlocked"><Rows rows={achievementRows(u)} empty="None yet." /></Section>
          <Section title="Still locked"><Rows limit={10} rows={locked.map((a) => ({ key: a.id, label: a.title, sub: a.description, value: a.reward?.xp ? `+${a.reward.xp} XP` : undefined, onOpen: () => achievement(a.id) }))} empty="Nothing left." /></Section>
        </>
      ),
    });
  };
  const achievement = (id: string) => {
    const known = ACHIEVEMENTS.find((a) => a.id === id);
    show({ kicker: 'Achievement', title: known?.title ?? words(id), sub: known?.description }, (r) => {
      const who = r.users.flatMap((u) => u.achievements.filter((a) => a.id === id).map((a) => ({ u, at: a.at })));
      return <Section title={times(who.length, 'person').replace('persons', 'people')}><Rows rows={who.map(({ u, at }) => personRow(u, at ? dateOf(at) : undefined))} empty="Nobody has it yet." /></Section>;
    });
  };

  // ── Lessons ──
  const lessonRow = (l: AdminLesson, sub = sectionName(l.section)): Row => ({ key: `${l.uid}${l.section}${l.slug}`, label: lessonName(l.slug), sub, value: l.at ? dateOf(l.at) : undefined, onOpen: () => lesson(l.slug) });
  /** Given lessons, by day, section and lesson. */
  const lessonParts = (r: AdminRecords, title: string, some: AdminLesson[]) => {
    const sections = groups(some, (l) => l.section);
    const each = groups(some, (l) => l.slug);
    const one = new Set(some.map((l) => l.uid)).size === 1;
    return (
      <>
        {some.length > 1 && (
          <Section title="Last 30 days">
            <DayBars unit="lessons finished" days={lastDays(some.map((l) => l.at))} onOpen={(d) => lessonList(title, some.filter((l) => l.at && utcDay(l.at) === d.date), dayName(d.date))} />
          </Section>
        )}
        {sections.length > 1 && <Section title="By section"><Rows rows={sections.map(([key, part]) => ({ key, label: sectionName(key), value: n(part.length), part: part.length / sections[0][1].length, onOpen: () => lessonList(title, part, sectionName(key)) }))} /></Section>}
        {!one && some.length > 0 && <Section title="By lesson"><Rows limit={10} rows={each.map(([slug, part]) => ({ key: slug, label: lessonName(slug), value: n(part.length), part: part.length / each[0][1].length, onOpen: () => lesson(slug) }))} /></Section>}
        {!one && some.length > 0 && <Section title="By person"><Rows limit={10} rows={byPerson(r, some, (u, part) => lessonList(u?.name ?? 'Deleted account', part))} /></Section>}
        <Section title="Newest"><Rows limit={20} rows={some.map((l) => lessonRow(l, one ? undefined : byId(r, l.uid)?.name ?? 'Deleted account'))} empty="No lesson finished yet." /></Section>
      </>
    );
  };
  const lessonList = (kicker: string, some: AdminLesson[], title = 'Lessons finished') =>
    show({ kicker, title, value: n(some.length), sub: 'lessons finished' }, (r) => lessonParts(r, title, some));
  const lessons = () =>
    show({ kicker: 'Learning', title: 'Lessons finished', sub: 'counted once for each lesson a person finishes' }, (r) => {
      const done = r.lessons.filter((l) => l.completed);
      const learners = new Set(done.map((l) => l.uid));
      return (
        <>
          <Facts facts={[
            { label: 'Finished', value: n(done.length) },
            { label: 'People', value: n(learners.size), sub: `${share(learners.size, r.users.length)} of users`, onOpen: () => learned() },
            { label: 'Opened, not finished', value: n(r.lessons.length - done.length), onOpen: () => openLessons() },
          ]} />
          {lessonParts(r, 'Lessons finished', done)}
        </>
      );
    });
  const learned = () => people('Finished a lesson', 'at least one lesson finished', (u, r) => r.lessons.some((l) => l.completed && l.uid === u.uid));
  const openLessons = () =>
    show({ kicker: 'Learning', title: 'Opened, not finished', sub: 'progress was saved, but the lesson was not finished' }, (r) => (
      <Rows rows={r.lessons.filter((l) => !l.completed).map((l) => lessonRow(l, byId(r, l.uid)?.name ?? 'Deleted account'))} empty="None." />
    ));
  const lesson = (slug: string) => {
    const node = lessonOf(slug);
    show({ kicker: 'Lesson', title: lessonName(slug), sub: node ? `${sectionName(node.section)}, ${node.level}, ${node.duration}` : 'no longer in the library', link: node && { label: 'Open the lesson', href: node.path } }, (r) => {
      const saved = r.lessons.filter((l) => l.slug === slug);
      const done = saved.filter((l) => l.completed);
      const tried = r.quizzes.filter((q) => q.topicId === slug);
      const marks = node ? r.marks.filter((m) => m.page === node.path) : [];
      return (
        <>
          <Facts facts={[
            { label: 'Finished it', value: n(done.length), sub: `${share(done.length, r.users.length)} of users` },
            { label: 'Quiz tried by', value: n(tried.length), sub: tried.length ? `${averageScore(tried)}% average` : undefined, onOpen: tried.length ? () => quiz(slug) : undefined },
            { label: 'Highlights and notes', value: n(marks.length), onOpen: marks.length ? () => markList(lessonName(slug), 'Highlights and notes', marks) : undefined },
          ]} />
          <Section title="Who finished it"><Rows rows={done.map((l) => anyRow(r, l.uid, l.at ? dateOf(l.at) : undefined))} empty="Nobody yet." /></Section>
          {saved.length > done.length && <Section title="Opened, not finished"><Rows rows={saved.filter((l) => !l.completed).map((l) => anyRow(r, l.uid))} /></Section>}
        </>
      );
    });
  };

  // ── Quizzes ──
  const quizParts = (r: AdminRecords, title: string, some: AdminQuiz[]) => {
    const ranked = groups(some, (q) => q.topicId);
    const cats = groups(some, (q) => q.category);
    const one = new Set(some.map((q) => q.uid)).size === 1;
    const bands: [string, (q: AdminQuiz) => boolean][] = [['80% and up', (q) => q.best >= 80], ['60 to 79%', (q) => q.best >= 60 && q.best < 80], ['Under 60%', (q) => q.best < 60]];
    return (
      <>
        {some.length > 1 && (
          <Section title="Last 30 days" sub="By the last day each quiz was tried">
            <DayBars unit="quizzes" days={lastDays(some.map((q) => q.at))} onOpen={(d) => quizList(title, dayName(d.date), some.filter((q) => q.at && utcDay(q.at) === d.date))} />
          </Section>
        )}
        {some.length > 1 && (
          <Section title="Best scores">
            <Rows rows={bands.map(([label, pick]) => { const part = some.filter(pick); return { key: label, label, value: n(part.length), note: share(part.length, some.length), part: part.length / some.length, onOpen: part.length ? () => quizList(title, label, part) : undefined }; })} />
          </Section>
        )}
        {cats.length > 1 && <Section title="By section"><Rows rows={cats.map(([key, part]) => ({ key, label: sectionName(key), sub: `${averageScore(part)}% average`, value: n(part.length), part: part.length / cats[0][1].length, onOpen: () => quizList(title, sectionName(key), part) }))} /></Section>}
        {!one && ranked.length > 1 && <Section title="By quiz"><Rows limit={10} rows={ranked.map(([id, part]) => ({ key: id, label: lessonName(id), sub: `${averageScore(part)}% average`, value: n(part.length), part: part.length / ranked[0][1].length, onOpen: () => quiz(id) }))} /></Section>}
        <Section title="Newest"><Rows limit={20} rows={some.map((q) => quizRow(r, q, one))} empty="No quiz taken yet." /></Section>
      </>
    );
  };
  const quizRow = (r: AdminRecords, q: AdminQuiz, one = false): Row => ({
    key: `${q.uid}${q.topicId}`, label: lessonName(q.topicId), sub: `${one ? '' : `${byId(r, q.uid)?.name ?? 'Deleted account'}, `}${times(q.attempts, 'attempt')}`,
    value: `${q.best}%`, note: q.at ? dateOf(q.at) : undefined, onOpen: () => result(q),
  });
  const result = (q: AdminQuiz) =>
    show({ kicker: 'Quiz result', title: lessonName(q.topicId), value: `${q.best}%`, sub: 'best score' }, (r) => (
      <Rows rows={[
        { ...anyRow(r, q.uid), key: 'who', sub: 'Took it' },
        { key: 'attempts', label: 'Attempts', value: n(q.attempts) },
        { key: 'last', label: 'Last tried', value: dateOf(q.at) },
        { key: 'quiz', label: 'Everyone on this quiz', value: n(r.quizzes.filter((x) => x.topicId === q.topicId).length), onOpen: () => quiz(q.topicId) },
      ]} />
    ));
  const quizList = (kicker: string, title: string, some: AdminQuiz[]) =>
    show({ kicker, title, value: n(some.length), sub: `quizzes taken, ${averageScore(some)}% average best score` }, (r) => quizParts(r, title, some));
  const quizzes = (title = 'Quizzes', only: (q: AdminQuiz) => boolean = () => true) =>
    show({ kicker: 'Learning', title, sub: 'one for each person and quiz; tries again count as attempts' }, (r) => {
      const some = r.quizzes.filter(only);
      const who = new Set(some.map((q) => q.uid));
      return (
        <>
          <Facts facts={[
            { label: 'Attempts', value: n(attemptsIn(some)), sub: `on ${times(new Set(some.map((q) => q.topicId)).size, 'quiz').replace('quizs', 'quizzes')}`, onOpen: () => attempts(title, only) },
            { label: 'Average score', value: `${averageScore(some)}%`, sub: 'of best scores' },
            { label: 'People', value: n(who.size), sub: `${share(who.size, r.users.length)} of users`, onOpen: () => people('Took a quiz', title.toLowerCase(), (u) => who.has(u.uid)) },
          ]} />
          {quizParts(r, title, some)}
        </>
      );
    });
  const quizTakers = () => people('Took a quiz', 'at least one quiz', (u, r) => r.quizzes.some((q) => q.uid === u.uid));
  const attempts = (title: string, only: (q: AdminQuiz) => boolean = () => true) =>
    show({ kicker: title, title: 'Attempts', sub: 'every try, also on a quiz already passed' }, (r) => {
      const some = r.quizzes.filter(only);
      const ranked = groups(some, (q) => q.topicId).map(([id, part]) => ({ id, value: attemptsIn(part) })).sort((a, b) => b.value - a.value);
      return (
        <>
          <Section title="By quiz"><Rows limit={15} rows={ranked.map((q) => ({ key: q.id, label: lessonName(q.id), value: n(q.value), part: q.value / ranked[0].value, onOpen: () => quiz(q.id) }))} empty="No attempts yet." /></Section>
          {some.length > 0 && <Section title="By person"><Rows limit={15} rows={byPerson(r, some, (u, part) => quizList(u?.name ?? 'Deleted account', 'Quizzes', part), attemptsIn)} /></Section>}
        </>
      );
    });
  const quiz = (id: string) =>
    show({ kicker: 'Quiz', title: lessonName(id) }, (r) => {
      const some = r.quizzes.filter((q) => q.topicId === id).sort((a, b) => b.best - a.best);
      return (
        <>
          <Facts facts={[
            { label: 'Average score', value: `${averageScore(some)}%` },
            { label: 'People', value: n(some.length) },
            { label: 'Attempts', value: n(attemptsIn(some)) },
            { label: 'Finished the lesson', value: n(r.lessons.filter((l) => l.completed && l.slug === id).length), onOpen: () => lesson(id) },
          ]} />
          <Section title="Best score of each person"><Rows rows={some.map((q) => ({ ...anyRow(r, q.uid, `${q.best}%`), sub: times(q.attempts, 'attempt'), part: q.best / 100, onOpen: () => result(q) }))} empty="Nobody yet." /></Section>
        </>
      );
    });

  // ── Highlights, notes and plans ──
  const pageName = (path: string) => { const last = path.split('/').filter(Boolean).pop(); return last ? lessonName(last) : 'Home page'; };
  const markList = (kicker: string, title: string, some: AdminMark[]) =>
    show({ kicker, title, value: n(some.length), sub: 'where they were made, not what they say' }, (r) => {
      const pages = groups(some, (m) => m.page);
      const kinds = groups(some, (m) => m.kind);
      const one = new Set(some.map((m) => m.uid)).size <= 1;
      return (
        <>
          {some.length > 1 && <Section title="Last 30 days"><DayBars unit={title.toLowerCase()} days={lastDays(some.map((m) => m.at))} onOpen={(d) => markList(title, dayName(d.date), some.filter((m) => m.at && utcDay(m.at) === d.date))} /></Section>}
          {kinds.length > 1 && <Section title="By kind"><Rows rows={kinds.map(([kind, part]) => ({ key: kind, label: `${words(kind)}s`, value: n(part.length), part: part.length / kinds[0][1].length, onOpen: () => markList(title, `${words(kind)}s`, part) }))} /></Section>}
          <Section title="By page"><Rows limit={12} empty="None yet." rows={pages.map(([page, part]) => ({ key: page, label: pageName(page), sub: page, value: n(part.length), part: part.length / pages[0][1].length, onOpen: () => markPage(page) }))} /></Section>
          {!one && <Section title="By person"><Rows limit={12} rows={byPerson(r, some, (u, part) => markList(u?.name ?? 'Deleted account', title, part))} /></Section>}
        </>
      );
    });
  const markPage = (page: string) =>
    show({ kicker: 'Page', title: pageName(page), link: { label: 'Open the page', href: page } }, (r) => {
      const some = r.marks.filter((m) => m.page === page);
      return <Section title="Who marked it"><Rows rows={byPerson(r, some, (u, part) => (u ? person(u) : markList('Deleted account', 'Highlights and notes', part)))} empty="Nobody." /></Section>;
    });
  const marks = (kind: AdminMark['kind']) => {
    const title = kind === 'note' ? 'Notes' : 'Highlights';
    show({ kicker: 'Learning', title, sub: 'made by people while reading' }, (r) => {
      const some = r.marks.filter((m) => m.kind === kind);
      const pages = groups(some, (m) => m.page);
      return (
        <>
          <Facts facts={[{ label: title, value: n(some.length) }, { label: 'Pages', value: n(pages.length) }, { label: 'People', value: n(new Set(some.map((m) => m.uid)).size) }]} />
          <Section title="Last 30 days"><DayBars unit={title.toLowerCase()} days={lastDays(some.map((m) => m.at))} onOpen={(d) => markList(title, dayName(d.date), some.filter((m) => m.at && utcDay(m.at) === d.date))} /></Section>
          <Section title="By page"><Rows limit={12} empty="None yet." rows={pages.map(([page, part]) => ({ key: page, label: pageName(page), sub: page, value: n(part.length), part: part.length / pages[0][1].length, onOpen: () => markPage(page) }))} /></Section>
          {some.length > 0 && <Section title="By person"><Rows limit={12} rows={byPerson(r, some, (u, part) => markList(u?.name ?? 'Deleted account', title, part))} /></Section>}
        </>
      );
    });
  };
  const planList = (kicker: string, some: AdminPlan[], title = 'Learning plans') =>
    show({ kicker, title, value: n(some.length) }, (r) => {
      const states = groups(some, (p) => p.status);
      return (
        <>
          {states.length > 1 && <Section title="By status"><Rows rows={states.map(([key, part]) => ({ key, label: words(key), value: n(part.length), part: part.length / states[0][1].length, onOpen: () => planList(title, part, words(key)) }))} /></Section>}
          <Section title="Newest"><Rows limit={20} rows={some.map((p) => ({ key: p.id, label: p.title, sub: `${byId(r, p.uid)?.name ?? 'Deleted account'}, ${times(p.topics.length, 'lesson')}`, value: words(p.status), onOpen: () => plan(p) }))} empty="No plan yet." /></Section>
        </>
      );
    });
  const plans = () => show({ kicker: 'Learning', title: 'Learning plans', sub: 'made by people for themselves' }, (r) => (
    <Rows rows={[
      { key: 'all', label: 'All plans', value: n(r.plans.length), onOpen: () => planList('Learning', r.plans) },
      ...groups(r.plans, (p) => p.status).map(([key, part]): Row => ({ key, label: words(key), value: n(part.length), part: part.length / r.plans.length, onOpen: () => planList('Learning plans', part, words(key)) })),
    ]} />
  ));
  const plan = (p: AdminPlan) =>
    show({ kicker: 'Learning plan', title: p.title, sub: `made ${dateOf(p.createdAt)}`, link: p.slug ? { label: 'Open the plan', href: `/learn/plan/${p.slug}` } : undefined }, (r) => {
      const done = new Set(r.lessons.filter((l) => l.completed && l.uid === p.uid).map((l) => l.slug));
      const finished = p.topics.filter((t) => done.has(t)).length;
      return (
        <>
          <Facts facts={[{ label: 'Finished', value: `${n(finished)} of ${n(p.topics.length)}`, sub: share(finished, p.topics.length) }, { label: 'Status', value: words(p.status), onOpen: () => planList('Learning plans', r.plans.filter((x) => x.status === p.status), words(p.status)) }]} />
          <Section title="Whose it is"><Rows rows={[anyRow(r, p.uid)]} /></Section>
          <Section title="Lessons in it"><Rows rows={p.topics.map((t, i) => ({ key: `${t}${i}`, label: lessonName(t), value: done.has(t) ? 'Finished' : 'Not yet', onOpen: () => lesson(t) }))} empty="No lessons in it." /></Section>
        </>
      );
    });

  // ── Whiteboards and devices ──
  const boardRow = (r: AdminRecords, b: AdminBoard): Row => ({ key: `${b.uid}${b.id}`, label: b.title, sub: byId(r, b.uid)?.name, value: dateOf(b.updatedAt), onOpen: () => board(b) });
  const board = (b: AdminBoard) =>
    show({ kicker: 'Whiteboard', title: b.title, sub: b.description, link: { label: 'Look at it, read only', href: `/admin/whiteboard/${b.id}` } }, (r) => (
      <Rows rows={[
        { ...anyRow(r, b.uid), key: 'who', sub: 'Made it' },
        { key: 'made', label: 'Made', value: dateOf(b.createdAt) },
        { key: 'changed', label: 'Last changed', value: dateOf(b.updatedAt) },
        { key: 'more', label: 'All of their whiteboards', value: n(byId(r, b.uid)?.boards.length ?? 1), onOpen: () => { const u = byId(r, b.uid); if (u) boardList(u.name, u.boards); } },
      ]} />
    ));
  const boardList = (kicker: string, some: AdminBoard[], title = 'Whiteboards') =>
    show({ kicker, title, value: n(some.length) }, (r) => <Rows rows={some.map((b) => boardRow(r, b))} empty="No whiteboards yet." />);
  const boards = () =>
    show({ kicker: 'Whiteboards', title: 'Whiteboards', sub: 'saved by people' }, (r) => {
      const all = r.users.flatMap((u) => u.boards).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      return (
        <>
          <Section title="Made in the last 30 days"><DayBars unit="whiteboards" days={lastDays(all.map((b) => b.createdAt))} onOpen={(d) => boardList('Whiteboards', all.filter((b) => b.createdAt && utcDay(b.createdAt) === d.date), dayName(d.date))} /></Section>
          <Section title="By person"><Rows limit={12} rows={byPerson(r, all, (u, part) => boardList(u?.name ?? 'Deleted account', part))} empty="Nobody yet." /></Section>
          <Section title="Last changed"><Rows limit={20} rows={all.map((b) => boardRow(r, b))} empty="None yet." /></Section>
        </>
      );
    });
  const boardMakers = () => people('Made a whiteboard', 'have at least one saved', (u) => u.boards.length > 0, (u) => u.createdAt, 'signups', (u) => n(u.boards.length));

  type Owned = { u: AdminUser; d: AdminDevice };
  const deviceFacts = (u: AdminUser, d: AdminDevice) =>
    open({
      kicker: 'Device', title: `${d.browser} on ${d.os}`, value: n(d.logins), sub: d.logins === 1 ? 'sign-in' : 'sign-ins',
      body: <Rows rows={[
        { ...personRow(u), key: 'who', sub: 'Uses it' },
        { key: 'device', label: d.device, value: d.isMobile ? 'Phone or tablet' : 'Computer', onOpen: () => deviceGroup(d.isMobile ? 'Phone or tablet' : 'Computer', (x) => x.isMobile === d.isMobile) },
        { key: 'place', label: d.place, sub: 'Where it was last used', onOpen: () => deviceGroup(d.place, (x) => x.place === d.place) },
        { key: 'first', label: 'First seen', value: dateOf(d.firstSeen) },
        { key: 'last', label: 'Last seen', value: dateOf(d.lastSeen) },
      ]} />,
    });
  const deviceRow = ({ u, d }: Owned, own = false): Row => ({ key: `${u.uid}${d.key}`, label: own ? `${d.browser} on ${d.os}` : u.name, sub: own ? d.place : `${d.browser} on ${d.os}, ${d.place}`, value: dateOf(d.lastSeen), onOpen: () => deviceFacts(u, d) });
  const deviceList = (u: AdminUser) =>
    open({ kicker: u.name, title: 'Devices', value: n(u.devices.length), body: <Rows rows={u.devices.map((d) => deviceRow({ u, d }, true))} empty="No device recorded." /> });
  const deviceGroup = (title: string, pick: (d: AdminDevice) => boolean) =>
    show({ kicker: 'Devices', title }, (r) => {
      const some = r.users.flatMap((u) => u.devices.filter(pick).map((d) => ({ u, d })));
      return <Section title={times(some.length, 'device')}><Rows rows={some.map((x) => deviceRow(x))} empty="None." /></Section>;
    });
  const devices = () =>
    show({ kicker: 'Devices', title: 'Devices', sub: 'browsers that people signed in on' }, (r) => {
      const all = r.users.flatMap((u) => u.devices.map((d) => ({ u, d })));
      const split = (title: string, key: (d: AdminDevice) => string) => {
        const ranked = groups(all, (x) => key(x.d));
        return <Section title={title}><Rows limit={6} rows={ranked.map(([k, part]) => ({ key: k, label: k, value: n(part.length), note: share(part.length, all.length), part: part.length / ranked[0][1].length, onOpen: () => deviceGroup(k, (d) => key(d) === k) }))} empty="None yet." /></Section>;
      };
      return (
        <>
          {split('Phone or computer', (d) => (d.isMobile ? 'Phone or tablet' : 'Computer'))}
          {split('Browser', (d) => d.browser)}
          {split('System', (d) => d.os)}
          {split('Where', (d) => d.place)}
          <Section title="More than one device"><Rows limit={10} rows={r.users.filter((u) => u.devices.length > 1).sort((a, b) => b.devices.length - a.devices.length).map((u) => ({ ...personRow(u, n(u.devices.length)), onOpen: () => deviceList(u) }))} empty="Nobody." /></Section>
        </>
      );
    });

  // ── Feedback and notifications ──
  const feedbackRow = (f: AdminFeedback): Row => ({ key: f.id, label: f.feedback.slice(0, 90), sub: `${f.userName || f.userEmail || 'Guest'}, ${dateOf(f.at)}`, value: f.resolved ? 'Resolved' : 'Open', onOpen: () => feedbackItem(f) });
  const feedbackItem = (f: AdminFeedback) =>
    show({ kicker: kindName(f.category), title: f.userName || f.userEmail || 'Guest', sub: dateOf(f.at), link: { label: 'Answer it on the feedback page', href: '/admin/feedback' } }, (r) => (
      <>
        <p className="whitespace-pre-wrap break-words">{f.feedback}</p>
        <Rows rows={[
          { key: 'status', label: 'Status', value: f.resolved ? 'Resolved' : 'Open', sub: f.adminNotes },
          { ...anyRow(r, f.userId), key: 'who', sub: 'Sent it' },
          ...(f.url ? [{ key: 'page', label: f.metadata?.pageTitle || 'The page', sub: f.url, href: f.url }] : []),
        ]} />
      </>
    ));
  const feedbackList = (title: string, some: AdminFeedback[], kicker = 'Feedback') =>
    open({ kicker, title, value: n(some.length), body: <Rows limit={20} rows={some.map(feedbackRow)} empty="None." /> });
  const feedback = (title = 'Feedback', only: (f: AdminFeedback) => boolean = () => true) =>
    show({ kicker: 'Feedback', title, link: { label: 'Open the feedback page', href: '/admin/feedback' } }, (r) => {
      const some = r.feedback.filter(only);
      const split = (key: (f: AdminFeedback) => string) => groups(some, key).map(([k, part], _, ranked): Row => ({ key: k, label: k, value: n(part.length), part: part.length / ranked[0][1].length, onOpen: () => feedbackList(k, part, title) }));
      return (
        <>
          {some.length > 1 && <Section title="Last 30 days"><DayBars unit="messages" days={lastDays(some.map((f) => f.at))} onOpen={(d) => feedbackList(dayName(d.date), some.filter((f) => f.at && utcDay(f.at) === d.date), title)} /></Section>}
          <Section title="By kind"><Rows rows={split((f) => kindName(f.category))} empty="None." /></Section>
          <Section title="By status"><Rows rows={split((f) => (f.resolved ? 'Resolved' : 'Open'))} empty="None." /></Section>
          <Section title="Newest"><Rows limit={20} rows={some.map(feedbackRow)} empty="None." /></Section>
        </>
      );
    });

  const noticeRow = (x: AdminNotice): Row => ({ key: x.id, label: x.title, sub: `${words(x.type)}, ${dateOf(x.at)}`, value: x.read ? 'Read' : 'Unread', onOpen: () => notice(x) });
  const notice = (x: AdminNotice) =>
    show({ kicker: words(x.type), title: x.title, sub: dateOf(x.at) }, (r) => {
      const who = personById(r, x.data?.userId);
      const about = r.feedback.find((f) => f.id === x.data?.feedbackId);
      return (
        <>
          <p className="whitespace-pre-wrap break-words">{x.message}</p>
          <Rows rows={[
            ...(who ? [{ key: 'who', label: byId(r, x.data?.userId)!.name, sub: 'The person it is about', onOpen: who }] : []),
            ...(about ? [{ key: 'feedback', label: about.feedback.slice(0, 90), sub: 'The feedback it is about', onOpen: () => feedbackItem(about) }] : []),
            ...(x.data?.lessonSlug ? [{ key: 'lesson', label: lessonName(x.data.lessonSlug), sub: 'The lesson it is about', onOpen: () => lesson(x.data!.lessonSlug!) }] : []),
            { key: 'status', label: 'Status', value: x.read ? 'Read' : 'Unread' },
            { key: 'priority', label: 'Priority', value: words(x.priority), onOpen: () => notices(`${words(x.priority)} priority`, (y) => y.priority === x.priority) },
            ...(x.actions ?? []).map((a, i) => ({ key: `action${i}`, label: a.label, href: a.url })),
          ]} />
        </>
      );
    });
  const notices = (title = 'Notifications', only: (x: AdminNotice) => boolean = () => true) =>
    show({ kicker: 'Notifications', title, link: { label: 'Open the notifications page', href: '/admin/notifications' } }, (r) => {
      const some = r.notices.filter(only);
      const split = (key: (x: AdminNotice) => string) => groups(some, key).map(([k, part], _, ranked): Row => ({ key: k, label: words(k), value: n(part.length), part: part.length / ranked[0][1].length, onOpen: () => notices(words(k), (x) => only(x) && key(x) === k) }));
      return (
        <>
          <Section title="By kind"><Rows rows={split((x) => x.type)} empty="None." /></Section>
          <Section title="By priority"><Rows rows={split((x) => x.priority)} empty="None." /></Section>
          <Section title="Newest"><Rows limit={20} rows={some.map(noticeRow)} empty="None." /></Section>
        </>
      );
    });

  /** How much of the library is used, by section. */
  const section = (key: string) =>
    show({ kicker: 'Section', title: sectionName(key), link: { label: 'Open the section', href: `/${key}` } }, (r) => {
      const done = r.lessons.filter((l) => l.completed && l.section === key);
      const taken = r.quizzes.filter((q) => q.category === key);
      return (
        <>
          <Facts facts={[
            { label: 'Lessons finished', value: n(done.length), onOpen: () => lessonList(sectionName(key), done) },
            { label: 'Quizzes', value: n(taken.length), sub: `${averageScore(taken)}% average`, onOpen: () => quizList(sectionName(key), 'Quizzes', taken) },
          ]} />
          {lessonParts(r, sectionName(key), done)}
        </>
      );
    });

  return {
    users, joinedOn, active, admins, guests, members, streaks, learned, person, level, achievements, deviceList,
    lessons, lesson, lessonList, openLessons, section, quizzes, quizTakers, quiz, quizList, attempts, result,
    marks, markList, plans, planList, plan, boards, board, boardList, boardMakers, devices, deviceFacts,
    feedback, feedbackItem, feedbackList, notices, notice, personRow, quizRow, feedbackRow,
  };
}

export function useAdminDrill() {
  const { open } = useDetails();
  return useMemo(() => makeAdminDrill(open), [open]);
}
