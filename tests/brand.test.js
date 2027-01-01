import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('assinatura institucional local e excluída da impressão', () => {
  const image = readFileSync(new URL('../public/jcsolutions-logo-transparent.png', import.meta.url));
  assert.equal(createHash('sha256').update(image).digest('hex'), 'd841f29a8fb933d9680c383f487c6e862822953ce55f735467e34071ef142ae4');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<footer class="institutional-signature">\s*<img src="\/jcsolutions-logo-transparent\.png"[^>]+alt="JCSOLUTIONS"/);
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media print\s*\{\s*\.institutional-signature\s*\{\s*display: none !important;/);
});
