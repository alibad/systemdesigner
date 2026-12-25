'use client';

import { useMemo } from 'react';
import { DayBars, Facts, Rows, Section, useDetails } from '@/components/admin-kit/admin-kit';
import { PageTitle } from '@/components/admin/Stat';
import { useAuth } from '@/hooks/useAuth';
import { RealPeopleFunnel } from '@/lib/usage/funnel-view';

export default function AdminUsagePage() {
  const { user } = useAuth();
  const { open } = useDetails();
  const ui = useMemo(() => ({ open, Section, Rows, Facts, DayBars }), [open]);
  return (
    <>
      <PageTitle title="Real people" sub="New people by how far they got. Hangar shows this same report, without the row for each person." />
      {user && <RealPeopleFunnel getToken={() => user.getIdToken()} accent="var(--adm-accent)" ui={ui} />}
    </>
  );
}
