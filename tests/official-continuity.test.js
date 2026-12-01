import assert from 'node:assert/strict';
import test from 'node:test';
import { openDb } from '../scripts/local-db.js';
import { liveResults, SOURCE, START } from '../server/results.js';
import { rehearsal } from './fixtures/stage2.js';

test('a partial PGL packet cannot trade one official win for another at the same count', async () => {
  const db = openDb();
  const { first } = rehearsal();
  async function observe(minutes, finished) {
    const packet = first.map((row, i) => finished.includes(i) ? row :
      { ...row, status: 'upcoming', leftScore: 0, rightScore: 0 });
    return liveResults(db, START + minutes * 60000, async url =>
      url === SOURCE ? Response.json(packet) : new Response(null, { status: 404 }), true);
  }
  try {
    const before = await observe(60, [0]);
    const partial = await observe(65, [1]);
    assert.deepEqual(partial.locks, before.locks);
    assert.deepEqual(partial.schedule, before.schedule);
    assert.equal(partial.checked, before.checked);
    assert.equal(partial.stale, true);
    const recovered = await observe(70, [0, 1]);
    assert.deepEqual(recovered.locks.slice(0, 2), [0, 0]);
    assert.equal(recovered.stale, false);
  } finally {
    db.sqlite.close();
  }
});
