// Read-only acceptance check against the organizer and the independent 1 December replay.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const site = 'https://pickem-dos-broxinhas.marcosvtm.chatgpt.site';
const digest = value => createHash('sha256').update(value).digest('hex');
const reviewed = [
  '7727b2ad739e01bc7517096d24f136e7c4e46102307828ff998a2e1352892f77',
  'b914b84dcfeab8c281df02c0a5b9da6f655ac574d4c6faa9bbc4a5384926ebbb',
];
const expectedPeople = new Map();
const canonical = id => ({ nemiga_gaming: 'nemiga', the_one: '1win' }[id] || id);
async function read(url) {
  const response = await fetch(new URL(url, site), { signal: AbortSignal.timeout(20000) });
  assert.ok(response.ok, 'Public read failed: ' + response.status);
  return response;
}
const json = async url => (await read(url)).json();
const outputs = [];
for (const n of [1, 2]) {
  const stage = 'sg26-s' + n + '-v1';
  const scope = '?stage=' + stage;
  const [status, roster, matches, ranking, directory, models] = await Promise.all([
    json('/api/stage' + scope), json(n === 1 ? '/data/stage.json' : '/data/edition-s2.json'),
    json('https://news.pglesports.com/api/groupStageEndpoint?stage=' + n),
    json('/api/ranking' + scope), json('/api/stage/participants' + scope), json('/api/models' + scope),
  ]);
  assert.equal(status.status, 'locked');
  assert.equal(ranking.finished, 33);
  assert.equal(matches.length, 33);
  assert.equal(ranking.hasMore || models.hasMore, false);
  const teams = roster.teams.map(t => t.id || t.logo.split('.')[0]);
  const records = new Map(teams.map(id => [id, [0, 0]]));
  assert.equal(records.size, 16);
  for (const match of matches) {
    assert.equal(match.status, 'end');
    const [a, b] = [match.leftTeamKey, match.rightTeamKey].map(canonical);
    const [x, y] = [match.leftScore, match.rightScore].map(Number);
    assert.equal(Math.max(x, y), { BO1: 1, BO3: 2 }[match.format]);
    assert.ok(x !== y && records.has(a) && records.has(b) && a !== b);
    records.get(x > y ? a : b)[0]++;
    records.get(x > y ? b : a)[1]++;
  }
  const winners = [...records].filter(([, [w]]) => w === 3).map(([team]) => team);
  const eliminated = [...records].filter(([, [, l]]) => l === 3).map(([team]) => team);
  assert.equal(winners.length, 8);
  assert.equal(eliminated.length, 8);
  const rows = [];
  for (const person of directory.participants.filter(p => p.cardId)) {
    const card = await json('/api/cards/' + person.cardId + scope);
    assert.equal(card.id, person.cardId);
    const picks = card.settings.card;
    assert.equal(new Set(picks).size, 10);
    const hits = picks.filter((seed, slot) => {
      const [w, l] = records.get(teams[seed]);
      return slot < 2 ? w === 3 && l === 0 : slot >= 8 ? l === 3 && w === 0 : w === 3 && l > 0;
    }).length;
    const ranked = ranking.rows.find(row => row.id === person.cardId);
    assert.equal(ranked?.hits, hits);
    assert.equal(ranked.nick, card.nick);
    assert.equal(ranked.place, 1 + ranking.rows.filter(row => row.hits > hits).length);
    rows.push([person.id, card.id, card.revision, picks, hits]);
    const entry = expectedPeople.get(person.id) ?? {};
    entry[stage] = { hits, id: card.id, model: card.settings.model };
    expectedPeople.set(person.id, entry);
  }
  assert.equal(rows.length, ranking.rows.length);
  const signature = digest(JSON.stringify(rows.sort((a, b) => a[0].localeCompare(b[0]))));
  assert.equal(signature, reviewed[n - 1], 'Diferença frente à apuração independente S' + n);
  for (const model of models.models) assert.equal((await json('/api/models/' + model.id + scope)).id, model.id);
  const study = n === 1 ? 'study-v1.js' : 'study-s2.js';
  const local = await readFile(new URL('../dist/data/' + study, import.meta.url));
  const served = Buffer.from(await (await read('/data/' + study)).arrayBuffer());
  assert.equal(digest(served), digest(local));
  outputs.push({ stage, winners, eliminated, cards: rows.length, publicModels: models.models.length,
    hits: rows.reduce((sum, row) => sum + row[4], 0), passes: rows.filter(row => row[4] >= 5).length,
    leading: ranking.rows.filter(row => row.place === 1).map(row => [row.nick, row.hits]),
    cardRevisionDigest: signature, frozenStudyDigest: digest(local) });
}
const overall = await json('/api/ranking/geral');
assert.equal(overall.hasMore, false);
for (const [id, expected] of expectedPeople) {
  const row = overall.rows.find(row => row.id === id);
  assert.ok(row);
  for (const stage of ['sg26-s1-v1', 'sg26-s2-v1']) {
    const part = row.phases[stage];
    if (expected[stage]) {
      assert.deepEqual({ id: part.id, hits: part.hits, model: part.model }, expected[stage]);
    } else assert.equal(part, undefined);
  }
  assert.equal(row.hits, Object.values(row.phases).reduce((sum, p) => sum + p.hits, 0));
  assert.equal(row.place, 1 + overall.rows.filter(r => r.hits > row.hits ||
    (r.hits === row.hits && r.credits > row.credits)).length);
}
const both = [...expectedPeople.values()].filter(p => Object.keys(p).length === 2).length;
assert.equal(both, 7);
assert.equal(expectedPeople.size, 10);
console.log(JSON.stringify({ checkedAt: new Date().toISOString(), stages: outputs, historicalParticipants: expectedPeople.size,
  both, historicalScores: [...expectedPeople.values()].map(p =>
    Object.values(p).reduce((sum, s) => sum + s.hits, 0)).sort((a,b) => b-a) }, null, 2));
