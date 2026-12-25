'use client';

import { useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import { personSignedIn, startPeople } from '@/lib/real-people/people-client';
import { SITE_URL } from '@/lib/site-config';

/** Counts real people for /admin/people. Does nothing anywhere but the live site. */
export default function TrackPeople() {
  useEffect(() => {
    const stop = startPeople({ siteUrl: SITE_URL });
    if (!isFirebaseConfigured) return stop;
    // Signing up links the anonymous account, which changes its token but not who is signed in.
    const unsubscribe = onIdTokenChanged(auth, (user) => {
      if (user && !user.isAnonymous) personSignedIn(user.uid, () => user.getIdToken());
    });
    return () => {
      unsubscribe();
      stop();
    };
  }, []);

  return null;
}
