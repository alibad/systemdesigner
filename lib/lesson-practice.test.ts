import { describe, expect, it } from 'vitest';
import { CONTENT_REGISTRY } from './content-registry';
import { practiceForLesson, practiceFromHash, practiceHref } from './lesson-practice';

describe('lesson practice links', () => {
  const linked = CONTENT_REGISTRY.flatMap((node) => practiceForLesson(node.path) ?? []);

  it('gives every guided lesson a link that opens its own session', () => {
    expect(linked.length).toBe(202);
    for (const step of linked) {
      const href = practiceHref(step.id);
      expect(practiceFromHash(href.slice(href.indexOf('#')))?.id).toBe(step.id);
      expect(step.kind).not.toBe('coding');
      expect(step.isCheckpoint).toBeFalsy();
    }
  });

  it('ignores unknown, malformed and unrelated fragments', () => {
    for (const hash of ['', '#main-content', '#practice=', '#practice=nope', '#practice=%E0%A4%A'])
      expect(practiceFromHash(hash)).toBeUndefined();
  });
});
