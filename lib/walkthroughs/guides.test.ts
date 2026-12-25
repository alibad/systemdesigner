import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GUIDES, guideClip, stepImage } from './guides';

const shipped = (address: string) => existsSync(join(process.cwd(), 'public', address));

describe('feature guides', () => {
  it.each(GUIDES.map((guide) => [guide.id, guide] as const))(
    '%s ships a clip and a desktop and phone picture of every step',
    (_id, guide) => {
      expect(shipped(guideClip(guide))).toBe(true);
      guide.steps.forEach((_, index) => {
        expect(shipped(stepImage(guide, 'desktop', index))).toBe(true);
        expect(shipped(stepImage(guide, 'mobile', index))).toBe(true);
      });
    },
  );
});
