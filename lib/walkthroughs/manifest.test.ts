import { describe, expect, it } from 'vitest';
import { FILES, liveHref, storedPath, toWalkthroughs, type StoredManifest } from './manifest';

const words = (en: string) => ({ en, ar: en });
const manifest: StoredManifest = {
  id: 'system',
  motion: true,
  inApp: '/learn',
  publishedAt: '2026-12-24T14:00:00.000Z',
  tours: [
    {
      tour: 0,
      role: words('Overview'),
      title: words('Explore'),
      chapters: [words('One')],
      poster: 'poster-3.jpg',
      films: { en: { file: 'tour-0-en.mp4', captions: 'tour-0-en.vtt', seconds: 24, starts: [0] } },
    },
  ],
  files: { 'poster-3.jpg': 'aa', 'tour-0-en.mp4': 'bb' },
};

describe('walkthroughs', () => {
  it('reads every file through the admin address, named by its content', () => {
    const { tours } = toWalkthroughs(manifest);
    expect(tours[0].poster).toBe(`${FILES}/poster-3.jpg?v=aa`);
    expect(tours[0].films.en?.src).toBe(`${FILES}/tour-0-en.mp4?v=bb`);
    expect(tours[0].films.en?.captions).toBe(`${FILES}/tour-0-en.vtt`);
    expect(tours[0].films.ar).toBeUndefined();
  });

  it('opens the app with the picked tour playing', () => {
    expect(liveHref('/start', 2, 'ar')).toBe('/start?walkthrough=system&tour=2&lang=ar&play=live');
  });

  it.each([
    [['system', 'tour.js'], 'system/tour.js'],
    [['system'], null],
    [['stack', 'tour-0-en.mp4'], null],
    [['system', '..', 'stack'], null],
    [['system', '../stack/manifest.json'], null],
    [['system', '.env'], null],
  ])("reads only this app's own folder: %j", (segments, path) => {
    expect(storedPath(segments)).toBe(path);
  });
});
