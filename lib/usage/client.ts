import type { Feature } from './visitor';

/** What the page did before the tracker was ready to send it. */
const waiting = new Set<Feature>();
let listener: ((feature: Feature) => void) | null = null;

/** Notes that this browser did something. Sent only after a real click, key or scroll. */
export function recordFeature(feature: Feature) {
  if (listener) listener(feature);
  else waiting.add(feature);
}

export function onFeature(next: (feature: Feature) => void) {
  listener = next;
  waiting.forEach(next);
  waiting.clear();
  return () => {
    if (listener === next) listener = null;
  };
}
