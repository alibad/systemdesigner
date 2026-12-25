'use client';

import { Rows, type Row } from '@/components/admin-kit/admin-kit';
import { groups, lessonName, n, sectionName, share, useAdminDrill, WithRecords } from '@/components/admin/admin-drill';
import { PageTitle, Panel, Stat, Stats } from '@/components/admin/Stat';
import { attemptsIn, averageScore } from '@/lib/admin-records';

export default function QuizAnalyticsPage() {
  const drill = useAdminDrill();
  return (
    <>
      <PageTitle title="Quizzes" sub="A score is each person's best on that quiz." />
      <WithRecords>
        {(r) => {
          const all = r.quizzes;
          const people = new Set(all.map((q) => q.uid)).size;
          const sections = groups(all, (q) => q.category);
          const ranked = groups(all, (q) => q.topicId).map(([id, some]) => ({ id, some, score: averageScore(some) }));
          const low = all.filter((q) => q.best < 60);
          const row = ({ id, some, score }: (typeof ranked)[number]): Row => ({ key: id, label: lessonName(id), sub: `${n(some.length)} ${some.length === 1 ? 'person' : 'people'}`, value: `${score}%`, part: score / 100, onOpen: () => drill.quiz(id) });
          return (
            <>
              <Stats>
                <Stat label="Attempts" value={n(attemptsIn(all))} sub={`on ${n(ranked.length)} quizzes`} onOpen={() => drill.attempts('Quizzes')} />
                <Stat label="Average score" value={`${averageScore(all)}%`} sub="of best scores" onOpen={() => drill.quizzes()} />
                <Stat label="People" value={n(people)} sub={`${share(people, r.users.length)} of users`} onOpen={drill.quizTakers} />
                <Stat label="Under 60%" value={n(low.length)} sub={`${share(low.length, all.length)} of results`} onOpen={() => drill.quizList('Quizzes', 'Under 60%', low)} />
              </Stats>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel title="By section">
                  <Rows empty="No quiz taken yet." rows={sections.map(([key, some]) => ({ key, label: sectionName(key), sub: `${averageScore(some)}% average`, value: n(some.length), part: some.length / sections[0][1].length, onOpen: () => drill.quizList('Quizzes', sectionName(key), some) }))} />
                </Panel>
                <Panel title="Newest results"><Rows limit={8} rows={all.map((q) => drill.quizRow(r, q))} empty="No quiz taken yet." /></Panel>
                <Panel title="Highest scores"><Rows limit={8} rows={[...ranked].sort((a, b) => b.score - a.score || b.some.length - a.some.length).map(row)} empty="No quiz taken yet." /></Panel>
                <Panel title="Lowest scores"><Rows limit={8} rows={[...ranked].sort((a, b) => a.score - b.score || b.some.length - a.some.length).map(row)} empty="No quiz taken yet." /></Panel>
              </div>
            </>
          );
        }}
      </WithRecords>
    </>
  );
}
