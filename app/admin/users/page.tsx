'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Search, UserRound } from 'lucide-react';
import { dateOf, isActive, n, share, useAdminDrill, WithRecords } from '@/components/admin/admin-drill';
import { CARD, PageTitle, Stat, Stats } from '@/components/admin/Stat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AdminUser } from '@/lib/admin-records';

const PAGE = 50;
const HEAD = 'px-4 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400';
const LINK = 'rounded text-left underline-offset-4 hover:underline';

function Avatar({ photoURL }: { photoURL?: string }) {
  const [failed, setFailed] = useState(false);
  return photoURL && !failed ? (
    <Image src={photoURL.replace(/=s\d+-c$/, '=s64-c')} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-full" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-700">
      <UserRound className="h-4 w-4 text-neutral-500 dark:text-neutral-300" aria-hidden />
    </span>
  );
}

export default function AdminUsersPage() {
  const drill = useAdminDrill();
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const matches = (u: AdminUser) => `${u.name} ${u.email ?? ''} ${u.uid}`.toLowerCase().includes(search.trim().toLowerCase());

  return (
    <>
      <PageTitle title="Users" sub="Everyone with an account. Click a person or a number to see what is behind it." />
      <WithRecords>
        {({ users }) => {
          const active = users.filter(isActive).length;
          const guests = users.filter((u) => u.isAnonymous).length;
          const found = users.filter(matches);
          return (
            <>
              <Stats>
                <Stat label="Users" value={n(users.length)} onOpen={drill.users} />
                <Stat label="Active this week" value={n(active)} sub={`${share(active, users.length)} of users`} onOpen={drill.active} />
                <Stat label="Guests" value={n(guests)} sub="not signed in" onOpen={drill.guests} />
                <Stat label="Admins" value={n(users.filter((u) => u.isAdmin).length)} onOpen={drill.admins} />
              </Stats>
              <section className={`${CARD} !p-0`}>
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <label className="relative block w-full sm:w-80">
                    <span className="sr-only">Search users</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" aria-hidden />
                    <Input value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} placeholder="Search a name, email or id" className="pl-9" />
                  </label>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400" role="status">{n(found.length)} {found.length === 1 ? 'person' : 'people'}</p>
                </div>
                <table className="w-full text-sm">
                  <thead className="border-y border-neutral-200 dark:border-neutral-800">
                    <tr>
                      <th className={HEAD}>Person</th>
                      <th className={`${HEAD} hidden md:table-cell`}>Level</th>
                      <th className={`${HEAD} hidden lg:table-cell`}>Last device</th>
                      <th className={`${HEAD} hidden md:table-cell`}>Joined</th>
                      <th className={HEAD}>Last here</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {found.slice(0, shown).map((u) => {
                      const device = [...u.devices].sort((a, b) => (b.lastSeen ?? 0) - (a.lastSeen ?? 0))[0];
                      return (
                        <tr key={u.uid} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                          <td className="px-4 py-3">
                            <button type="button" onClick={() => drill.person(u)} className="flex w-full min-w-0 items-center gap-3 rounded text-left">
                              <Avatar photoURL={u.photoURL} />
                              <span className="min-w-0">
                                <span className="block break-words font-medium">
                                  {u.name}
                                  {(u.isAdmin || u.isAnonymous) && <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-normal dark:bg-neutral-800">{u.isAdmin ? 'Admin' : 'Guest'}</span>}
                                </span>
                                <span className="block break-all text-xs text-neutral-600 dark:text-neutral-400">{u.email ?? 'No email'}</span>
                              </span>
                            </button>
                          </td>
                          <td className="hidden px-4 py-3 md:table-cell">
                            <button type="button" className={LINK} onClick={() => drill.level(u)}>{n(u.level)}<span className="block text-xs text-neutral-600 dark:text-neutral-400">{n(u.xp)} XP</span></button>
                          </td>
                          <td className="hidden px-4 py-3 lg:table-cell">
                            {device ? (
                              <button type="button" className={LINK} onClick={() => drill.deviceList(u)}>{device.browser} on {device.os}<span className="block text-xs text-neutral-600 dark:text-neutral-400">{device.place}{u.devices.length > 1 ? `, ${n(u.devices.length)} devices` : ''}</span></button>
                            ) : 'Not recorded'}
                          </td>
                          <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">{dateOf(u.createdAt)}</td>
                          <td className="px-4 py-3 sm:whitespace-nowrap">{dateOf(u.lastSeen)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!found.length && <p className="p-8 text-center text-sm text-neutral-600 dark:text-neutral-400">Nobody matches that search.</p>}
                {found.length > shown && <div className="border-t border-neutral-200 p-4 text-center dark:border-neutral-800"><Button variant="outline" onClick={() => setShown(shown + PAGE)}>Show more</Button></div>}
              </section>
            </>
          );
        }}
      </WithRecords>
    </>
  );
}
