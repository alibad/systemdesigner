#!/usr/bin/env node
/**
 * Records the pictures and clips for the feature guides on /admin/walkthroughs.
 *
 *   node scripts/capture-feature-guides.mjs [base URL] [guide id ...]
 *
 * It walks the steps listed in lib/walkthroughs/guides.ts, signed out, on a
 * desktop and a phone screen. Use a production build (`pnpm build && pnpm start`)
 * or the live site, so no development badge is in the pictures. It needs
 * Playwright and ffmpeg. Then update GUIDES_RECORDED in guides.ts.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const [base = 'http://localhost:3000', ...only] = process.argv.slice(2);
const out = fileURLToPath(new URL('../public/walkthroughs/guides', import.meta.url));

const click = (selector) => async (page) => {
  await page.locator(selector).filter({ visible: true }).first().click();
};
const scrollTo = (selector) => async (page) => {
  const target = page.locator(selector).filter({ visible: true }).first();
  await target.waitFor();
  await target.evaluate((node) =>
    window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' }),
  );
};
const toTop = (page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
/** Picks a scenario, then shows the numbers it changed. */
const scenario = (name) => async (page) => {
  await click(`button:has-text("${name}")`)(page);
  await page.waitForTimeout(900);
  await scrollTo('text=/^serving envelope$/i')(page);
};
const correct = 'button:has-text("To design scalable, reliable, and maintainable systems")';

/** One entry per guide, one action per step after the page opens. */
const GUIDES = {
  'daily-learning-path': {
    path: '/learn',
    steps: [
      null,
      click('button:has-text("How a web request works")'),
      click('button:has-text("Send a request")'),
    ],
  },
  'capacity-planning-lab': {
    path: '/tools/capacity-planning',
    steps: [
      scrollTo('h2:has-text("Operational scenario")'),
      scenario('Launch spike'),
      scenario('Zone loss'),
    ],
  },
  'interview-gym': {
    path: '/gym',
    steps: [
      null,
      async (page) => {
        await click('a[href="/gym/url-shortener"]')(page);
        await page.locator('button:has-text("Start 45-Minute Session")').waitFor();
        await toTop(page);
      },
      async (page) => {
        await click('button:has-text("Start 45-Minute Session")')(page);
        await toTop(page);
      },
    ],
  },
  'knowledge-quizzes': {
    path: '/quiz',
    steps: [
      null,
      click('button:has-text("Fundamentals")'),
      async (page) => {
        await page
          .locator('div:has(> * :text-is("What is System Design?")) button:has-text("Start Quiz")')
          .first()
          .click();
        await page.locator(correct).waitFor();
        await toTop(page);
      },
      click(correct),
    ],
  },
  'lesson-reading': {
    path: '/fundamentals/what-is-system-design',
    steps: [
      null,
      scrollTo('text="A simple read path with deliberate boundaries"'),
      click('button:has-text("Ask AI")'),
    ],
  },
};

const SURFACES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
const temp = mkdtempSync(join(tmpdir(), 'guides-'));

async function open(browser, surface, path, video) {
  const context = await browser.newContext({
    ...SURFACES[surface],
    colorScheme: 'light',
    ...(video && { recordVideo: { dir: temp, size: SURFACES[surface].viewport } }),
  });
  const page = await context.newPage();
  const started = Date.now();
  await page.goto(base + path, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  return { context, page, lead: (Date.now() - started) / 1000 };
}

async function capture(browser, id, surface) {
  const { path, steps } = GUIDES[id];
  const { context, page } = await open(browser, surface, path);
  for (const [index, act] of steps.entries()) {
    await act?.(page);
    await page.waitForTimeout(1500);
    const png = join(temp, `${id}-${surface}-${index}.png`);
    await page.screenshot({ path: png });
    ffmpeg('-i', png, '-quality', '82', join(out, id, `${surface}-${index + 1}.webp`));
  }
  await context.close();
}

/** The same steps as one short silent clip, without the seconds the page took to load. */
async function record(browser, id) {
  const { path, steps } = GUIDES[id];
  const { context, page, lead } = await open(browser, 'desktop', path, true);
  for (const act of steps) {
    await act?.(page);
    await page.waitForTimeout(2600);
  }
  const video = page.video();
  await context.close();
  ffmpeg('-ss', String(Math.max(0, lead - 0.8)), '-i', await video.path(), '-an', '-c:v', 'libx264',
    '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, id, 'clip.mp4'));
}

const browser = await chromium.launch();
let failed = false;
try {
  for (const id of only.length ? only : Object.keys(GUIDES)) {
    mkdirSync(join(out, id), { recursive: true });
    const jobs = await Promise.allSettled([
      capture(browser, id, 'desktop'),
      capture(browser, id, 'mobile'),
      record(browser, id),
    ]);
    const errors = jobs.filter((job) => job.status === 'rejected');
    errors.forEach((job) => console.error(id, job.reason.message));
    failed ||= errors.length > 0;
    console.log(errors.length ? '✗' : '✓', id);
  }
} finally {
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
