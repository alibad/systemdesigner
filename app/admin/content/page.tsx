'use client';

import { DayBars, Rows } from '@/components/admin-kit/admin-kit';
import { groups, lastDays, lessonName, n, sectionName, share, useAdminDrill, WithRecords } from '@/components/admin/admin-drill';
import { PageTitle, Panel, Stat, Stats } from '@/components/admin/Stat';

export default function AdminContentPage() {
  const drill = useAdminDrill();
  return (
    <>
      <PageTitle title="Lessons" sub="What people finish, mark and plan." />
      <WithRecords>
        {(r) => {
          const done = r.lessons.filter((l) => l.completed);
          const learners = new Set(done.map((l) => l.uid)).size;
          const highlights = r.marks.filter((m) => m.kind === 'highlight').length;
          const top = groups(done, (l) => l.slug);
          const sections = groups(done, (l) => l.section);
          const left = groups(r.lessons.filter((l) => !l.completed), (l) => l.slug);
          return (
            <>
              <Stats>
                <Stat label="Lessons finished" value={n(done.length)} sub={`${share(done.length, r.lessons.length)} of those opened`} onOpen={drill.lessons} />
                <Stat label="Learners" value={n(learners)} sub={`${share(learners, r.users.length)} of users`} onOpen={drill.learned} />
                <Stat label="Highlights" value={n(highlights)} onOpen={() => drill.marks('highlight')} />
                <Stat label="Notes" value={n(r.marks.length - highlights)} onOpen={() => drill.marks('note')} />
                <Stat label="Learning plans" value={n(r.plans.length)} sub={`${n(r.plans.filter((p) => p.status === 'active').length)} active`} onOpen={drill.plans} />
                <Stat label="Opened, not finished" value={n(r.lessons.length - done.length)} onOpen={drill.openLessons} />
              </Stats>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel title="Finished, last 30 days">
                  <DayBars unit="lessons finished" days={lastDays(done.map((l) => l.at))} onOpen={(d) => drill.lessonList('That day', done.filter((l) => l.at && new Date(l.at).toISOString().startsWith(d.date)))} />
                </Panel>
                <Panel title="By section">
                  <Rows empty="No lesson finished yet." rows={sections.map(([key, some]) => ({ key, label: sectionName(key), value: n(some.length), part: some.length / sections[0][1].length, onOpen: () => drill.section(key) }))} />
                </Panel>
                <Panel title="Most finished">
                  <Rows limit={10} empty="No lesson finished yet." rows={top.map(([slug, some]) => ({ key: slug, label: lessonName(slug), sub: sectionName(some[0].section), value: n(some.length), part: some.length / top[0][1].length, onOpen: () => drill.lesson(slug) }))} />
                </Panel>
                <Panel title="Most left unfinished">
                  <Rows limit={10} empty="None." rows={left.map(([slug, some]) => ({ key: slug, label: lessonName(slug), sub: sectionName(some[0].section), value: n(some.length), part: some.length / left[0][1].length, onOpen: () => drill.lesson(slug) }))} />
                </Panel>
              </div>
            </>
          );
        }}
      </WithRecords>
    </>
  );
}
