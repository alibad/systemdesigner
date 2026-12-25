'use client';

import { useEffect } from 'react';
import { API, PLAYER, TOUR_ID } from '@/lib/walkthroughs/manifest';
import { currentUser, freshToken, keepRenewing } from '@/lib/walkthroughs/renew';

/** True in a tab where a tour was opened and has not been closed. */
function tourIsOpen(): boolean {
  if (new URLSearchParams(window.location.search).get('walkthrough') === TOUR_ID) return true;
  try {
    return window.sessionStorage.getItem('hq:active') === TOUR_ID;
  } catch {
    return false; // storage can be blocked; the address alone is enough to start
  }
}

/** Renews this browser's access to the tour's files. False unless an admin is signed in here. */
async function renewAccess(): Promise<boolean> {
  try {
    const { auth } = await import('@/lib/firebase');
    const user = await currentUser(auth);
    if (!user) return false;
    const token = await freshToken(user);
    const res = await fetch(API, { headers: { Authorization: `Bearer ${token}` } });
    return res.ok;
  } catch {
    return false; // offline for a moment; the next renewal tries again
  }
}

/**
 * Plays the live tour on the app itself, when an admin opened one from
 * /admin/walkthroughs. The player is read through the admin-only file address,
 * so for anyone else the request is refused and the page stays as it is.
 *
 * On a developer's own machine Hangar brings its own player instead.
 */
export function LiveTour() {
  useEffect(() => {
    if (['127.0.0.1', 'localhost'].includes(window.location.hostname)) return;
    if (!tourIsOpen()) return;

    let left = false;
    let stop = () => {};
    // The admin page renews access while it is open. A tour can outlive that page,
    // so once the player has loaded, the tour's own tab renews it too.
    const keep = () => {
      if (left) return;
      void renewAccess();
      stop = keepRenewing(() => {
        if (tourIsOpen()) void renewAccess();
      });
    };
    const load = (again: boolean) => {
      const script = document.createElement('script');
      script.id = 'hq-tour-script';
      script.src = PLAYER;
      script.onload = keep;
      script.onerror = async () => {
        script.remove();
        // Access may have run out while the computer slept.
        if (again && (await renewAccess()) && !left) load(false);
      };
      document.head.appendChild(script);
    };
    if (document.getElementById('hq-tour-script')) keep();
    else load(true);
    return () => {
      left = true;
      stop();
    };
  }, []);
  return null;
}
