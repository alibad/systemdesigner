import { describe, expect, it } from 'vitest';
import robots from '../app/robots';
import sitemap from '../app/sitemap';
import { LESSON_TEMPLATE_UPDATED } from '@/lib/content-seo';
import { CORE_LESSON_IDS } from '@/lib/core-lessons';
import { CONTENT_REGISTRY, getContentById } from '@/lib/content-registry';
import { SITE_URL } from '@/lib/site-config';

describe('sitemap', () => {
  const entries = sitemap();
  const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

  it('lists each URL once, with every active lesson and the standalone pages', () => {
    expect(byUrl.size).toBe(entries.length);
    for (const node of CONTENT_REGISTRY.filter((item) => item.status === 'active')) {
      expect(byUrl.has(`${SITE_URL}${node.path}`), node.path).toBe(true);
    }
    for (const path of ['/learn', '/quiz', '/gym', '/patterns', '/workshop']) {
      expect(byUrl.has(`${SITE_URL}${path}`), path).toBe(true);
    }
  });

  it('dates lessons by the later of their content and the lesson template', () => {
    for (const node of CONTENT_REGISTRY.filter((item) => item.status === 'active')) {
      const expected = Math.max(node.seo.lastModified.getTime(), LESSON_TEMPLATE_UPDATED.getTime());
      expect((byUrl.get(`${SITE_URL}${node.path}`)?.lastModified as Date).getTime()).toBe(expected);
    }
  });
});

describe('robots', () => {
  it('keeps crawlers off link prefetches but lets them load lesson data', () => {
    const rules = [robots().rules].flat()[0];
    expect(rules.disallow).toEqual(expect.arrayContaining(['/*?_rsc=', '/*&_rsc=']));
    expect(rules.allow).toEqual(expect.arrayContaining(['/', '/api/content/', '/api/quiz-bank/']));
  });
});

describe('core lessons on the home page', () => {
  it('all exist and are active', () => {
    for (const id of CORE_LESSON_IDS) expect(getContentById(id)?.status, id).toBe('active');
  });
});
