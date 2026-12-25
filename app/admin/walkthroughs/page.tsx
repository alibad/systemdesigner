'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PageTitle } from '@/components/admin/Stat';
import { FeatureGuides } from '@/components/admin/feature-guides';
import { WalkthroughLibrary } from '@/components/admin/walkthrough-library';
import { useAuth } from '@/hooks/useAuth';
import { freshToken } from '@/lib/walkthroughs/renew';

export default function AdminWalkthroughsPage() {
  const router = useRouter();
  const { user, isAdmin, loading } = useAuth();
  const allowed = Boolean(user && isAdmin);

  useEffect(() => {
    if (!loading && !allowed) router.push('/');
  }, [loading, allowed, router]);

  if (!user || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-500" />
      </div>
    );
  }

  return (
    <>
      <PageTitle title="Walkthroughs" sub="Tours, films and feature guides." />
      <WalkthroughLibrary getToken={() => freshToken(user)} />
      <FeatureGuides />
    </>
  );
}
