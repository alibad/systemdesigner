'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';

/**
 * Click-to-play YouTube from youtube-nocookie. Until play is pressed this is a
 * local poster and a button: no iframe, no third-party request. `start`/`end`
 * turn the same video into a chapter clip. Without a video id the poster stands
 * alone.
 */
export default function YouTubeFacade({
  videoId,
  title,
  poster,
  start,
  end,
  className = '',
}: {
  videoId: string | null;
  title: string;
  poster: string;
  start?: number;
  end?: number;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const frame = `relative aspect-video overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-950 ${className}`;

  if (playing && videoId) {
    const params = new URLSearchParams({ autoplay: '1', rel: '0', cc_load_policy: '1', playsinline: '1' });
    if (start) params.set('start', String(start));
    if (end) params.set('end', String(end));
    return (
      <div className={frame}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
  }

  const art = <Image src={poster} alt="" fill sizes="(min-width: 1024px) 900px, 100vw" className="object-cover" />;
  if (!videoId) return <div className={frame}>{art}</div>;

  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`} className={`${frame} group block w-full`}>
      {art}
      <span className="absolute inset-0 bg-neutral-950/10 transition-colors group-hover:bg-neutral-950/0" />
      <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-b-4 border-emerald-800 bg-emerald-600 text-white shadow-lg transition-transform group-hover:scale-105">
        <Play className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden />
      </span>
    </button>
  );
}
