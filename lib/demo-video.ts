/**
 * The narrated product tour on the home page.
 *
 * The film is hosted on YouTube (Human Quest channel) and embedded through
 * youtube-nocookie behind a click-to-play poster, so nothing from YouTube loads
 * until a visitor asks for it. Only the silent hero loop is served from this
 * site. Layout, video specs and structured data follow the Human Quest demo
 * page kit that the other product sites share.
 *
 * `youtubeId` and `uploadDate` stay null until the video is public; until then
 * the player shows its poster only and no VideoObject is emitted. Every timing
 * below is measured from the rendered file.
 */
const SITE_URL = 'https://www.systemdesigner.net';

export interface DemoChapter {
  title: string;
  blurb: string;
  /** Seconds into the film, used as YouTube `start` / `end`. */
  start: number;
  end: number;
  still: string;
}

export const DEMO_VIDEO = {
  youtubeId: null as string | null,
  uploadDate: null as string | null,
  title: 'System Designer in 90 seconds',
  description:
    'Learn system design a little every day: short lessons with hands-on practice, real code with tests, interactive capacity tools and a timed Interview Gym.',
  durationSeconds: 81,
  poster: '/demo/poster-1280x720.jpg',
  loop: {
    webm: '/demo/hero-loop.webm',
    mp4: '/demo/hero-loop.mp4',
    poster: '/demo/hero-poster.jpg',
  },
  chapters: [
    {
      title: 'The daily path',
      blurb: 'One short session at a time, each building on the last.',
      start: 9,
      end: 21,
      still: '/demo/clip-1.jpg',
    },
    {
      title: 'Practice and code',
      blurb: 'Order the steps, pick the trade-off, then write code until the tests pass.',
      start: 20,
      end: 43,
      still: '/demo/clip-2.jpg',
    },
    {
      title: 'Interview Gym',
      blurb: 'A timed prompt, a notepad and a scoring rubric when the interview is close.',
      start: 61,
      end: 72,
      still: '/demo/clip-3.jpg',
    },
  ] satisfies DemoChapter[],
  transcript: [
    'System design is easier to learn a little every day than to cram the night before an interview. This is System Designer.',
    'The daily path gives you one short session at a time. Day one is how a web request works, and every day builds on the last, for 326 study days.',
    'Each lesson explains the idea in plain words, then makes you use it. Put the steps in order, pick the trade-off, or work out the numbers.',
    'Some days you write code. You build a small capacity planner right in the browser, and the tests tell you when it works.',
    'It works the same on your phone, so a session fits into a coffee break.',
    'When you want to go deeper, 26 interactive tools let you size a service, then break your own plan with a launch spike.',
    'And when the interview is close, the Interview Gym gives you a timed prompt, a notepad and a scoring rubric.',
    'A little practice. A better engineer. Start day one at systemdesigner.net.',
  ],
};

/** schema.org VideoObject for the tour, or null while the video is not public. */
export function demoVideoJsonLd() {
  const { youtubeId, uploadDate } = DEMO_VIDEO;
  if (!youtubeId || !uploadDate) return null;
  const watch = `https://www.youtube.com/watch?v=${youtubeId}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${SITE_URL}/#demo-video`,
    name: DEMO_VIDEO.title,
    description: DEMO_VIDEO.description,
    thumbnailUrl: [`${SITE_URL}${DEMO_VIDEO.poster}`],
    uploadDate,
    duration: `PT${Math.floor(DEMO_VIDEO.durationSeconds / 60)}M${DEMO_VIDEO.durationSeconds % 60}S`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
    contentUrl: watch,
    inLanguage: 'en',
    isFamilyFriendly: true,
    transcript: DEMO_VIDEO.transcript.join(' '),
    publisher: { '@type': 'Organization', name: 'Human Quest', url: 'https://www.humanquest.net/' },
    hasPart: DEMO_VIDEO.chapters.map((chapter) => ({
      '@type': 'Clip',
      name: chapter.title,
      startOffset: chapter.start,
      endOffset: chapter.end,
      url: `${watch}&t=${chapter.start}s`,
    })),
  };
}
