'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import AdminFrame from '@/components/admin/AdminFrame';

export default function AdminLayout({ children }: { children: ReactNode }) {
  // The whiteboard viewer fills the screen and brings its own bar.
  if (usePathname()?.startsWith('/admin/whiteboard/')) return <>{children}</>;
  return <AdminFrame>{children}</AdminFrame>;
}
