'use client';

import { useEffect, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award, Bell, BookOpen, Clapperboard, Download, FilePenLine, FileText, Footprints, Globe2, LayoutDashboard, Loader2,
  MessageSquare, Moon, Sun, UserRound, Users,
} from 'lucide-react';
import { AdminMenu, DetailProvider, useDetails, type Found, type MenuArea } from '@/components/admin-kit/admin-kit';
import { useThemePreference } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/hooks/useAuth';
import { AdminRecordsProvider, lessonName, sectionName, useAdminDrill, useAdminRecords } from './admin-drill';
import './admin.css';

const areas = (openFeedback: number | null, unread: number | null): MenuArea[] => [{
  key: 'admin',
  label: 'Admin',
  icon: <LayoutDashboard />,
  groups: [
    { items: [{ key: '/admin', icon: <LayoutDashboard />, label: 'Overview', hint: 'The main numbers and what just happened' }] },
    {
      label: 'People',
      items: [
        { key: '/admin/usage', icon: <Footprints />, label: 'Real people', hint: 'From first visit to active member', keywords: 'usage funnel visitors engaged sources' },
        { key: '/admin/users', icon: <Users />, label: 'Users', hint: 'Every account', keywords: 'people email devices levels' },
        { key: '/admin/feedback', icon: <MessageSquare />, label: 'Feedback', hint: 'What people reported and asked for', keywords: 'bugs features ideas', count: openFeedback, alert: true },
        { key: '/admin/notifications', icon: <Bell />, label: 'Notifications', hint: 'What the app told you', keywords: 'alerts unread', count: unread },
      ],
    },
    {
      label: 'Learning',
      items: [
        { key: '/admin/content', icon: <BookOpen />, label: 'Lessons', hint: 'What people finish, highlight and note', keywords: 'content analytics plans' },
        { key: '/admin/quiz-analytics', icon: <Award />, label: 'Quizzes', hint: 'Attempts and scores', keywords: 'analytics results' },
        { key: '/admin/whiteboards', icon: <FileText />, label: 'Whiteboards', hint: 'What people draw', keywords: 'diagrams' },
      ],
    },
    {
      label: 'Product',
      items: [
        { key: '/admin/content/editor', icon: <FilePenLine />, label: 'Content studio', hint: 'Write and edit lessons', keywords: 'editor drafts publish' },
        { key: '/admin/walkthroughs', icon: <Clapperboard />, label: 'Walkthroughs', hint: 'Tours, films and feature guides', keywords: 'videos tours' },
        { key: '/admin/export', icon: <Download />, label: 'Export', hint: 'Download the records', keywords: 'csv json data' },
      ],
    },
    { items: [{ key: 'app', icon: <Globe2 />, label: 'Open System Designer', hint: 'Back to the app', href: '/' }] },
  ],
}];
const PAGES = areas(null, null)[0].groups.flatMap((g) => g.items.map((i) => i.key)).sort((a, b) => b.length - a.length);

/** The admin's menu, search and details panel around a page, for admins only. */
export default function AdminFrame({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const refused = !loading && !(user && isAdmin);
  useEffect(() => {
    if (refused) router.replace('/');
  }, [refused, router]);

  if (loading) {
    return (
      <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-500" />
      </div>
    );
  }
  if (refused) {
    return (
      <main id="main-content" className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Admins only</h1>
        <Link href="/" className="underline">Go to System Designer</Link>
      </main>
    );
  }
  return (
    <AdminRecordsProvider>
      <DetailProvider>
        <Menu email={user?.email} />
        <main id="main-content" tabIndex={-1} className="adm-main min-h-screen outline-none">
          <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-12 lg:px-8">{children}</div>
        </main>
      </DetailProvider>
    </AdminRecordsProvider>
  );
}

function Menu({ email }: { email?: string | null }) {
  const pathname = usePathname() ?? '/admin';
  const router = useRouter();
  const { leave } = useDetails();
  const { load, loaded } = useAdminRecords();
  const drill = useAdminDrill();
  const { isDark, toggleTheme } = useThemePreference();
  const Theme = isDark ? Moon : Sun;

  const find = (query: string): Found[] => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    if (!loaded) queueMicrotask(() => void load().catch(() => {}));
    const people = (loaded?.users ?? [])
      .filter((u) => `${u.name} ${u.email ?? ''} ${u.uid}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((u) => ({ key: u.uid, label: u.name, hint: `Person, ${u.email ?? 'no email'}`, icon: <UserRound />, run: () => drill.person(u) }));
    const seen = new Map((loaded?.lessons ?? []).map((l) => [l.slug, l.section]));
    const lessons = [...seen]
      .filter(([slug]) => lessonName(slug).toLowerCase().includes(q))
      .slice(0, 6)
      .map(([slug, section]) => ({ key: `lesson-${slug}`, label: lessonName(slug), hint: `Lesson, ${sectionName(section)}`, icon: <BookOpen />, run: () => drill.lesson(slug) }));
    return [...people, ...lessons];
  };

  return (
    <AdminMenu
      areas={areas(loaded && loaded.feedback.filter((f) => !f.resolved).length, loaded && loaded.notices.filter((x) => !x.read).length)}
      active={PAGES.find((key) => key !== '/admin' && pathname.startsWith(key)) ?? '/admin'}
      onSelect={(key) => leave(() => router.push(key as any))}
      phone={['/admin', '/admin/usage', '/admin/users', '/admin/feedback']}
      find={find}
      storageKey="sd-admin-menu-folded"
      brand={<><Image src="/icons/icon-192x192.png" alt="" width={28} height={28} unoptimized className="h-7 w-7 rounded-lg" /><span>System Designer</span></>}
      footer={
        <span className="flex items-center justify-between gap-2">
          <span className="truncate">{email}</span>
          <button type="button" onClick={toggleTheme} aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <Theme className="h-4 w-4" aria-hidden />
          </button>
        </span>
      }
    />
  );
}
