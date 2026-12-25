'use client';

import { useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { trackEvent } from '@/lib/firebase';
import { helpfulEvent, type HelpfulSurface } from '@/lib/learning-analytics';

/** One tap at the end of a lesson: did it help? Each browser answers once per lesson. */
export default function HelpfulPrompt({ contentId, surface }: { contentId: string; surface: HelpfulSurface }) {
  const key = `sd:helpful:${surface}:${contentId}`;
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    try {
      setAnswered(localStorage.getItem(key) !== null);
    } catch {
      setAnswered(false);
    }
  }, [key]);

  const answer = (helpful: boolean) => {
    setAnswered(true);
    try {
      localStorage.setItem(key, helpful ? 'yes' : 'no');
    } catch {
      // Without storage the question may be asked again on another visit.
    }
    const event = helpfulEvent({ contentId, surface, helpful });
    void trackEvent(event.name, event.params);
  };

  const button =
    'inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 px-4 text-sm font-semibold hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-neutral-700 dark:hover:border-emerald-400 dark:hover:text-emerald-300';

  return (
    <div className="flex min-h-11 flex-wrap items-center justify-center gap-3 print:hidden" aria-live="polite">
      {answered ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">Thanks for telling us.</p>
      ) : (
        <>
          <p className="text-sm font-semibold">Did this help?</p>
          <button type="button" className={button} onClick={() => answer(true)}>
            <ThumbsUp className="h-4 w-4" aria-hidden /> Yes
          </button>
          <button type="button" className={button} onClick={() => answer(false)}>
            <ThumbsDown className="h-4 w-4" aria-hidden /> Not really
          </button>
        </>
      )}
    </div>
  );
}
