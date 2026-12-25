'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { isFirebaseConfigured } from '@/lib/site-config';
import { onFeature } from '@/lib/usage/client';
import { ENGAGED_SECONDS, IDLE_AFTER_SECONDS, utcDay } from '@/lib/usage/real-people';
import { sourceOf, type Feature } from '@/lib/usage/visitor';

const ID_KEY = 'usage:id';
const VISIT_KEY = 'usage:visit';
const INPUTS = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;

/**
 * Counts real people for /admin/usage and Hangar. It sends nothing until someone clicks, types or
 * scrolls, then each step once a day: a random browser id, the kind of site they came from, and
 * which features they used. No page addresses, answers or drafts are sent.
 */
export function UsageTracker() {
  const pathname = usePathname();
  const onPage = useRef<(path: string) => void>(() => {});

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !isFirebaseConfigured || navigator.webdriver) return;
    let id: string;
    let visit: { path: string; seconds: number; source: ReturnType<typeof sourceOf> };
    try {
      const saved = sessionStorage.getItem(VISIT_KEY);
      visit = saved
        ? JSON.parse(saved)
        : { path: '', seconds: 0, source: sourceOf(document.referrer, location.hostname) };
      id = localStorage.getItem(ID_KEY) ?? crypto.randomUUID();
      localStorage.setItem(ID_KEY, id);
    } catch {
      return; // Storage is blocked, so this browser can't be told apart from a new one.
    }

    let touched = false;
    let lastInput = 0;
    let user: User | null = null;
    let engaged = false;
    let sending = false;
    // Features leave the list once sent, so the server can tell what was done after signing up.
    let features = new Set<Feature>();
    const sent = new Set<string>();
    const state = () => [
      `day:${utcDay(Date.now())}`,
      ...(engaged ? ['engaged'] : []),
      ...(user ? [`user:${user.uid}`] : []),
    ];

    const send = async () => {
      if (!touched || sending) return;
      const now = state();
      if (!features.size && now.every((step) => sent.has(step))) return;
      const batch = features;
      features = new Set();
      const account = user;
      let settled = false;
      sending = true;
      try {
        const res = await fetch('/api/usage', {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            ...(account ? { Authorization: `Bearer ${await account.getIdToken()}` } : {}),
          },
          body: JSON.stringify({ id, source: visit.source, engaged, features: [...batch] }),
        });
        // A refusal won't change by asking again; a server error is retried on the next tick.
        settled = res.status < 500;
      } catch {
        /* offline: the next tick tries again */
      } finally {
        sending = false;
        if (settled) now.forEach((step) => sent.add(step));
        else batch.forEach((feature) => features.add(feature));
      }
      if (settled) void send(); // anything that happened meanwhile
    };

    const keep = () => {
      try {
        sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit));
      } catch {
        /* the count restarts on the next page load */
      }
    };
    onPage.current = (path) => {
      if (visit.path && visit.path !== path) engaged = true;
      visit.path = path;
      keep();
      void send();
    };
    const onInput = (event: Event) => {
      if (!event.isTrusted) return;
      lastInput = Date.now();
      if (!touched) {
        touched = true;
        void send();
      }
    };
    const stopFeatures = onFeature((feature) => {
      features.add(feature);
      void send();
    });
    const stopAuth = onAuthStateChanged(auth, (next) => {
      user = next && !next.isAnonymous ? next : null;
      void send();
    });
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastInput < IDLE_AFTER_SECONDS * 1000) {
        visit.seconds += 5;
        if (visit.seconds >= ENGAGED_SECONDS) engaged = true;
        keep();
        void send();
      }
    }, 5000);
    INPUTS.forEach((name) => window.addEventListener(name, onInput, { passive: true }));
    engaged = visit.seconds >= ENGAGED_SECONDS;
    onPage.current(location.pathname);

    return () => {
      onPage.current = () => {};
      stopFeatures();
      stopAuth();
      clearInterval(timer);
      INPUTS.forEach((name) => window.removeEventListener(name, onInput));
    };
  }, []);

  useEffect(() => {
    if (pathname) onPage.current(pathname);
  }, [pathname]);

  return null;
}
