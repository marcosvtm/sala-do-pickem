import test from 'node:test';
import assert from 'node:assert/strict';
import { majorPhases } from '../dist/js/major-phases.js';
import { project } from '../dist/js/bracket.js';
import { progress, fixtureBrier } from '../dist/js/progress.js';
import { makeMatrix } from '../dist/js/models.js';
import { newDraft } from '../dist/js/state.js';
import { tournament, score } from '../dist/js/swiss.js';
import { sampleRun, exactRun, randomStream } from '../dist/js/simulation.js';
import { createSearch, drawSample, passCount } from '../dist/js/suggestion-search.js';

// Different MD1 and MD3 chances reveal a caller accidentally falling back to S1 rules.
const teams = Array.from({ length: 16 }, (_, i) => ({ id: String(i), vrs: 1650 - i * 26 }));
const stage = majorPhases[2].id;
const state = { ...newDraft(stage), model: 'vrs' };
const matrix = makeMatrix(teams, 'vrs', state);
const topSeedsWin = tournament(() => true);
state.card = [0, 1, 2].flatMap(group =>
  teams.map((_, i) => i).filter(i => topSeedsWin[i] === group));

test('S3 bracket, match history and Brier use MD3 from the opening series', () => {
  const locks = Array(33).fill(-1);
  const games = project(locks, locks, new Map(), stage).games;
  assert.equal(games.length, 33);
  assert.ok(games.every(game => game.bo === 3));
  locks[0] = 0;
  const { finished } = progress(locks, stage);
  assert.equal(finished[0].bo, 3);
  assert.equal(fixtureBrier(matrix, finished), (matrix[3][0][8] - 1) ** 2);
  for (const phase of majorPhases.slice(0, 2)) {
    assert.equal(progress(locks, phase.id).finished[0].bo, 1);
  }
});

test('S3 samples and exact path masses match an independent MD3-only calculation', () => {
  const run = sampleRun(teams, state, ['vrs']);
  const rand = randomStream();
  const histogram = Array(11).fill(0);
  for (let i = 0; i < 128; i++) {
    const result = tournament((a, b) => rand() < matrix[3][a][b]);
    histogram[score(state.card, result)]++;
    run.next();
  }
  assert.deepEqual(run.snapshot().histograms.vrs, histogram.map(n => n / 128));
  let firstMass = 1;
  tournament((a, b) => {
    firstMass *= matrix[3][a][b];
    return true;
  });
  const exact = exactRun(teams, state);
  exact.next();
  assert.equal(exact.snapshot().lower, firstMass);
});

test('S3 suggestion validates the player and suggested card on independent MD3 series', () => {
  const result = createSearch(teams, state).result();
  const rand = randomStream(307);
  const sample = drawSample(result.count, (a, b) => rand() < matrix[3][a][b]);
  assert.equal(result.current, passCount(sample, state.card) / result.count);
  assert.equal(result.rate, passCount(sample, result.card) / result.count);
});
