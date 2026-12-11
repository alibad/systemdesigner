'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

/**
 * Silent hero loop of real footage. The poster paints first and is all that
 * shows under reduced motion or Save-Data; otherwise the loop plays only while
 * on screen. Decorative, so hidden from assistive tech: the narrated tour below
 * carries the content.
 */
export default function HeroLoop({
  webm,
  mp4,
  poster,
  className = '',
}: {
  webm: string;
  mp4: string;
  poster: string;
  className?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (!reduce && !saveData) setMotion(true);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!motion || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [motion]);

  return (
    <div aria-hidden className={`relative aspect-video overflow-hidden bg-neutral-100 dark:bg-neutral-800 ${className}`}>
      <Image src={poster} alt="" fill priority sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
      {motion && (
        <video ref={video} muted loop playsInline preload="auto" poster={poster} className="absolute inset-0 h-full w-full object-cover">
          <source src={webm} type="video/webm" />
          <source src={mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
