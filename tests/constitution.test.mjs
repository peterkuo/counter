// The approved scope lives in KNOWLEDGE.md. Review a change against the
// previous independent copy before replacing this fingerprint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
  .replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

test('keep-counter | 單手連按與防誤清', () => {
  const plan = JSON.parse(read('tools/test-profile.json'));
  const source = plan.sources.find(s => s.id === 'keep-counter');
  assert.equal(source?.kind, 'approved');
  assert.equal(source.source, 'docs/KNOWLEDGE.md');
  assert.equal(plan.status, 'confirmed');
  for (const id of ["main"]) {
    assert.ok(plan.tasks.find(t => t.id === id)?.sources.includes(source.id), 'Detached task ' + id);
  }
  const sections = read(source.source).split(/^## /m)
    .filter(s => s.startsWith(source.section + '\n'));
  assert.equal(sections.length, 1, 'Missing or ambiguous decision source');
  const digest = createHash('sha256').update(sections[0].trim()).digest('hex');
  assert.equal(digest, '74080fbf161cad6199107cd6e31725f8dab18f827d576df57c46277d8d81f4f3', '定案有變動。請比對上次核准的第一層及取代依據，不可自動更新指紋。');
});
