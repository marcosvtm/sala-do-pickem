import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import edition from '../dist/data/edition-s3.json' with { type: 'json' };
import { makeMatrix, modelAvailable, omitPendingWeights, studyFor } from '../dist/js/models.js';
import { randomStream, sampleRun } from '../dist/js/simulation.js';
import { newDraft } from '../dist/js/state.js';
import { createSearch, drawSample, passCount } from '../dist/js/suggestion-search.js';
import { score, tournament } from '../dist/js/swiss.js';
import { openDb } from '../scripts/local-db.js';
import { cardsApi } from '../server/api.js';

const stage = 'sg26-s3-v1';
const version = 'sg26-s3-regional-v1-20261201';
const baseEdition = 'sg26-s3-20261201.1';
const publishedEdition = baseEdition + '.' + version;
const now = Date.parse('2026-12-01T18:00:00Z');
const artifact = readFileSync(new URL('../dist/data/estudo-s3.json', import.meta.url));
const frozen = JSON.parse(artifact);
const ids = edition.teams.map(team => team.id);
const suggestedByStudy = ['mouz', 'furia', 'vitality', 'aurora_gaming', 'spirit', 'betboom_team',
  'falcons', 'nemiga', 'ninjas_in_pyjamas', 'astralis'].map(id => ids.indexOf(id));
const scientificConfig = {
  ...newDraft(stage), model: 'study', card: suggestedByStudy,
  weights: { neutral: 0, vrs: 0, hltv: 0, elo: 0, study: 100 },
};

test('installed S3 artifact is the frozen release with its precise seed order and cutoff', () => {
  assert.equal(createHash('sha256').update(artifact).digest('hex'),
    '2372da1475097942437c59c568d81c8d4c724649e36659543516fda35d22d4d4');
  assert.equal(frozen.stage, stage);
  assert.equal(frozen.version, version);
  assert.equal(frozen.cutoff, '2026-12-01T17:46:59+00:00');
  assert.equal(frozen.frozenAt, '2026-12-01T17:47:26+00:00');
  assert.deepEqual(frozen.teamIds, ids);
  assert.equal(new Set(ids).size, 16);
  assert.deepEqual(frozen.formats, [3]);
  assert.deepEqual(Object.keys(frozen.probabilities), ['3']);
  assert.deepEqual(studyFor(stage).probabilities, frozen.probabilities);
  assert.equal(studyFor(stage).version, version);
  assert.notEqual(studyFor('sg26-s2-v1').version, version);
  assert.equal(modelAvailable(edition.teams.slice(0, 15).concat({ id: 'unknown' }), 'study', scientificConfig), false);
});

test('S3 raw series chances and full/partial personal mixes agree for all 120 pairs in either team order', () => {
  for (const teams of [edition.teams, [...edition.teams].reverse()]) {
    const pure = makeMatrix(teams, 'study', scientificConfig);
    const full = makeMatrix(teams, 'custom', scientificConfig);
    const half = makeMatrix(teams, 'custom', { ...scientificConfig,
      weights: { ...scientificConfig.weights, neutral: 50, study: 50 } });
    assert.deepEqual(Object.keys(pure), ['3']);
    assert.deepEqual(Object.keys(half), ['3']);
    assert.deepEqual(full, pure);
    let uniquePairs = 0;
    for (const [a, left] of teams.entries()) {
      assert.equal(pure[3][a][a], 0.5);
      for (let b = a + 1; b < teams.length; b++) {
        const right = teams[b];
        const i = frozen.teamIds.indexOf(left.id), j = frozen.teamIds.indexOf(right.id);
        const p = frozen.probabilities[3][i][j], q = frozen.probabilities[3][j][i];
        assert.ok(p > 0 && p < 1 && q > 0 && q < 1);
        assert.ok(Math.abs(1 - p - q) < 1e-12);
        assert.equal(pure[3][a][b], p);
        assert.equal(pure[3][b][a], q);
        assert.ok(Math.abs(half[3][a][b] - (0.5 + p) / 2) < 1e-12);
        assert.ok(Math.abs(half[3][b][a] - (0.5 + q) / 2) < 1e-12);
        uniquePairs++;
      }
    }
    assert.equal(uniquePairs, 120);
  }
});

test('simulation, comparison and suggested S3 cards score against the frozen MD3 series', () => {
  const formats = [];
  tournament((a, b, bo) => { formats.push(bo); return a < b; }, stage);
  assert.deepEqual(formats, Array(33).fill(3));
  const historicalFormats = [];
  tournament((a, b, bo) => { historicalFormats.push(bo); return a < b; });
  assert.equal(historicalFormats.filter(bo => bo === 1).length, 20);
  const sim = sampleRun(edition.teams, scientificConfig, ['study', 'custom']);
  const random = randomStream();
  const expected = Array(11).fill(0);
  for (let i = 0; i < 512; i++) {
    const outcome = tournament((a, b) => random() < frozen.probabilities[3][a][b], stage);
    expected[score(suggestedByStudy, outcome)]++;
    sim.next();
  }
  const { histograms } = sim.snapshot();
  assert.deepEqual(histograms.study, expected.map(n => n / 512));
  assert.deepEqual(histograms.custom, histograms.study);
  const suggestion = createSearch(edition.teams, scientificConfig).result();
  const validationRandom = randomStream(307);
  const trials = drawSample(suggestion.count, (a, b) => validationRandom() < frozen.probabilities[3][a][b], stage);
  assert.equal(suggestion.current, passCount(trials, suggestedByStudy) / suggestion.count);
  assert.equal(suggestion.rate, passCount(trials, suggestion.card) / suggestion.count);
});

test('S3 activation preserves old receipts and zero weights, and stamps the edition on new submissions', async () => {
  const db = openDb();
  db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
  const api = (path, options) => cardsApi(new Request('https://local.test' + path, options), db, now,
    async () => new Response(null, { status: 503 }));
  const secret = randomUUID();
  const read = async path => (await api(path + '?stage=' + stage,{headers:{'X-Card-Key':secret}})).json();
  const post = (path, body) => api(path + '?stage=' + stage, {
    method: 'POST', headers: { 'content-type': 'application/json','X-Card-Key':secret }, body: JSON.stringify(body),
  });
  const oldDraft = {
    ...scientificConfig, model: 'custom',
    weights: { neutral: 15, vrs: 75, hltv: 5, elo: 5, study: 0 },
  };
  const previous = { id: randomUUID(), nick: 'Preestudo', state: oldDraft };
  try {
    const info = await read('/api/stage');
    const data = await (await api('/data/edition-s3.json')).json();
    assert.equal(info.closesAt, Date.parse('2026-12-02T03:00:00Z'));
    assert.equal(info.editionVersion, publishedEdition);
    assert.equal(data.editionVersion, publishedEdition);
    assert.equal(data.modelStatus.study, 'ready');
    const draftSnapshot = structuredClone(oldDraft);
    assert.deepEqual(omitPendingWeights(data.teams, oldDraft, data.modelStatus), []);
    assert.deepEqual(oldDraft, draftSnapshot);
    assert.equal((await post('/api/cards', previous)).status, 201);
    const getRaw = () => db.sqlite.prepare('SELECT settings,revision FROM cards WHERE id=?').get(previous.id);
    const v58 = JSON.parse(getRaw().settings);
    assert.equal(v58.studyVersion, undefined);
    v58.editionVersion = baseEdition;
    db.sqlite.prepare('UPDATE cards SET settings=? WHERE id=?').run(JSON.stringify(v58), previous.id);
    const before = getRaw();
    assert.equal((await post('/api/cards', previous)).status, 200);
    assert.deepEqual(getRaw(), before);
    assert.equal((await read('/api/cards/' + previous.id)).settings.editionVersion, baseEdition);
    assert.equal((await api('/api/models/'+previous.id+'?stage='+stage)).status,403);

    for (const model of ['study', 'custom']) {
      const body = { id: randomUUID(), nick: 'Cartao ' + model, state: { ...scientificConfig, model } };
      assert.equal((await post('/api/cards', body)).status, 201);
      const saved = await read('/api/cards/' + body.id);
      assert.equal(saved.settings.studyVersion, version);
      assert.equal(saved.settings.editionVersion, publishedEdition);
      assert.deepEqual(saved.settings.card, suggestedByStudy);
      assert.deepEqual(saved.settings.weights, scientificConfig.weights);
    }
    const withPersonalMix = { id: randomUUID(), nick: 'Valve com mistura',
      state: { ...scientificConfig, model: 'vrs', weights: { ...scientificConfig.weights, vrs: 25, study: 75 } } };
    assert.equal((await post('/api/cards', withPersonalMix)).status, 201);
    const valveCard = await read('/api/cards/' + withPersonalMix.id);
    assert.equal(valveCard.settings.model, 'vrs');

    const response = await post('/api/models', { id: randomUUID(), nick: 'Mistura', settings: scientificConfig });
    assert.equal(response.status, 200);
    const { id } = await response.json();
    const model = await read('/api/models/' + id);
    assert.equal(model.studyVersion, version);
    assert.deepEqual(model.weights, scientificConfig.weights);
    db.sqlite.function('unixepoch',()=>info.closesAt/1000);
    const revealed = async id => (await cardsApi(new Request('https://local.test/api/models/'+id+'?stage='+stage),db,info.closesAt)).json();
    const linkedMix = await revealed(withPersonalMix.id);
    assert.equal(linkedMix.studyVersion,version);
    assert.deepEqual(linkedMix.weights,withPersonalMix.state.weights);
    assert.equal((await revealed(previous.id)).studyVersion,undefined);
    assert.deepEqual(getRaw(), before);
  } finally { db.sqlite.close(); }
});
