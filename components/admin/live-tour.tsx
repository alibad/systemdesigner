'use client';

import { useEffect } from 'react';
import { PLAYER, TOUR_ID } from '@/lib/walkthroughs/manifest';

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
    let active = new URLSearchParams(window.location.search).get('walkthrough') === TOUR_ID;
    try {
      active ||= window.sessionStorage.getItem('hq:active') === TOUR_ID;
    } catch {
      /* storage can be blocked; the address alone is enough to start */
    }
    if (!active || document.getElementById('hq-tour-script')) return;
    const script = document.createElement('script');
    script.id = 'hq-tour-script';
    script.src = PLAYER;
    script.onerror = () => script.remove();
    document.head.appendChild(script);
  }, []);
  return null;
}
