import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverAttrs, coverUrl } from '../src/lib/cover.ts';

const original = 'https://ghost.example.com/content/images/2026/03/cover.png';

test('Ghost covers use resized WebP copies', () => {
  const small = 'https://ghost.example.com/content/images/size/w600/format/webp/2026/03/cover.png';
  assert.equal(coverUrl(original, 600), small);
  const attrs = coverAttrs(original, '100vw');
  assert.equal(attrs.src, small);
  assert.match(attrs.srcset, /w600\/format\/webp\/.* 600w, .*w1200\/format\/webp\/.* 1200w$/);
});

test('other images are left alone', () => {
  for (const url of [
    'https://images.unsplash.com/photo-1?w=2000',
    'https://ghost.example.com/content/images/2026/03/logo.svg',
    'https://ghost.example.com/content/images/size/w1000/2026/03/cover.png',
  ]) {
    assert.deepEqual(coverAttrs(url, '100vw'), { src: url });
  }
});
