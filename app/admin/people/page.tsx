'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminPageLayout from '@/components/admin/AdminPageLayout';
import { RealPeopleFunnel } from '@/lib/real-people/funnel-view';
import { useAuth } from '@/hooks/useAuth';

export default function AdminPeoplePage() {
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
    <AdminPageLayout title="Real people" description="New people by how far they got. Hangar shows the same numbers.">
      <RealPeopleFunnel getToken={() => user.getIdToken()} accent="#059669" />
    </AdminPageLayout>
  );
}
