'use client';

import { DayBars, Rows, type Row } from '@/components/admin-kit/admin-kit';
import { groups, isActive, lastDays, lessonName, n, share, useAdminDrill, WithRecords } from '@/components/admin/admin-drill';
import { PageTitle, Panel, Stat, Stats } from '@/components/admin/Stat';
import { attemptsIn, averageScore } from '@/lib/admin-records';

export default function AdminDashboard() {
  const drill = useAdminDrill();
  return (
    <>
      <PageTitle title="Overview" sub="Click any number to see who and what is behind it." />
      <WithRecords>
        {(r) => {
          const active = r.users.filter(isActive);
          const done = r.lessons.filter((l) => l.completed);
          const open = r.feedback.filter((f) => !f.resolved);
          const unread = r.notices.filter((x) => !x.read);
          const boards = r.users.flatMap((u) => u.boards);
          const devices = r.users.flatMap((u) => u.devices);
          const top = groups(done, (l) => l.slug).slice(0, 6);
          return (
            <>
              <Stats>
                <Stat label="Users" value={n(r.users.length)} sub={`${n(r.users.filter((u) => u.isAnonymous).length)} are guests`} onOpen={drill.users} />
                <Stat label="Active this week" value={n(active.length)} sub={`${share(active.length, r.users.length)} of users`} onOpen={drill.active} />
                <Stat label="Lessons finished" value={n(done.length)} sub={`by ${n(new Set(done.map((l) => l.uid)).size)} people`} onOpen={drill.lessons} />
                <Stat label="Quiz attempts" value={n(attemptsIn(r.quizzes))} sub={`${averageScore(r.quizzes)}% average score`} onOpen={() => drill.quizzes()} />
                <Stat label="Open feedback" value={n(open.length)} sub={`${n(r.feedback.length)} in all`} onOpen={() => drill.feedback('Open feedback', (f) => !f.resolved)} />
                <Stat label="Whiteboards" value={n(boards.length)} sub={`by ${n(new Set(boards.map((b) => b.uid)).size)} people`} onOpen={drill.boards} />
                <Stat label="Devices" value={n(devices.length)} sub={`${n(devices.filter((d) => d.isMobile).length)} phones and tablets`} onOpen={drill.devices} />
                <Stat label="Unread notifications" value={n(unread.length)} sub={`${n(r.notices.length)} in all`} onOpen={() => drill.notices('Unread', (x) => !x.read)} />
              </Stats>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel title="Signups, last 30 days">
                  <DayBars unit="signups" days={lastDays(r.users.map((u) => u.createdAt))} onOpen={(d) => drill.joinedOn(d.date)} />
                </Panel>
                <Panel title="Lessons finished, last 30 days">
                  <DayBars unit="lessons finished" days={lastDays(done.map((l) => l.at))} onOpen={(d) => drill.lessonList('That day', done.filter((l) => l.at && new Date(l.at).toISOString().startsWith(d.date)))} />
                </Panel>
                <Panel title="Newest people"><Rows rows={r.users.slice(0, 6).map((u) => drill.personRow(u))} empty="Nobody yet." /></Panel>
                <Panel title="Most finished lessons">
                  <Rows rows={top.map(([slug, some]): Row => ({ key: slug, label: lessonName(slug), value: n(some.length), part: some.length / top[0][1].length, onOpen: () => drill.lesson(slug) }))} empty="No lesson finished yet." />
                </Panel>
                <Panel title="Latest feedback"><Rows rows={r.feedback.slice(0, 5).map(drill.feedbackRow)} empty="No feedback yet." /></Panel>
                <Panel title="Latest quizzes"><Rows rows={r.quizzes.slice(0, 5).map((q) => drill.quizRow(r, q))} empty="No quiz taken yet." /></Panel>
              </div>
            </>
          );
        }}
      </WithRecords>
    </>
  );
}
