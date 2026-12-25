'use client';

import Link from 'next/link';
import { Eye } from 'lucide-react';
import { DayBars, Rows } from '@/components/admin-kit/admin-kit';
import { dateOf, groups, lastDays, n, share, useAdminDrill, WithRecords } from '@/components/admin/admin-drill';
import { PageTitle, Panel, Stat, Stats } from '@/components/admin/Stat';

export default function AdminWhiteboardsPage() {
  const drill = useAdminDrill();
  return (
    <>
      <PageTitle title="Whiteboards" sub="Every whiteboard people saved. Opening one shows it read only." />
      <WithRecords>
        {({ users }) => {
          const makers = users.filter((u) => u.boards.length);
          const boards = users.flatMap((u) => u.boards.map((b) => ({ b, u }))).sort((x, y) => (y.b.updatedAt ?? 0) - (x.b.updatedAt ?? 0));
          const recent = boards.filter(({ b }) => (b.updatedAt ?? 0) > Date.now() - 7 * 86_400_000).map(({ b }) => b);
          const top = groups(boards, ({ u }) => u.uid);
          return (
            <>
              <Stats>
                <Stat label="Whiteboards" value={n(boards.length)} onOpen={drill.boards} />
                <Stat label="People with one" value={n(makers.length)} sub={`${share(makers.length, users.length)} of users`} onOpen={drill.boardMakers} />
                <Stat label="Changed this week" value={n(recent.length)} onOpen={() => drill.boardList('Whiteboards', recent, 'Changed this week')} />
              </Stats>
              <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel title="Made, last 30 days">
                  <DayBars unit="whiteboards" days={lastDays(boards.map(({ b }) => b.createdAt))} onOpen={(d) => drill.boardList('Made that day', boards.map(({ b }) => b).filter((b) => b.createdAt && new Date(b.createdAt).toISOString().startsWith(d.date)))} />
                </Panel>
                <Panel title="Who makes them">
                  <Rows limit={6} empty="Nobody yet." rows={top.map(([uid, some]) => ({ key: uid, label: some[0].u.name, value: n(some.length), part: some.length / top[0][1].length, onOpen: () => drill.boardList(some[0].u.name, some[0].u.boards) }))} />
                </Panel>
              </div>
              <Panel title="All whiteboards">
                {boards.length ? (
                  <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {boards.map(({ b, u }) => (
                      <li key={`${u.uid}${b.id}`} className="flex items-center gap-4 py-3">
                        <button type="button" onClick={() => drill.board(b)} className="min-w-0 flex-1 rounded text-left underline-offset-4 hover:underline">
                          <span className="block break-words font-medium">{b.title}</span>
                          <span className="block text-xs text-neutral-600 dark:text-neutral-400">{u.name}, changed {dateOf(b.updatedAt)}</span>
                        </button>
                        <Link href={`/admin/whiteboard/${b.id}` as any} className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-medium" title="Look at it, read only">
                          <Eye className="h-4 w-4" aria-hidden /> View
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-neutral-600 dark:text-neutral-400">No whiteboards yet.</p>
                )}
              </Panel>
            </>
          );
        }}
      </WithRecords>
    </>
  );
}
