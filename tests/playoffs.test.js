import assert from 'node:assert/strict';
import test from 'node:test';
import { betterForecast, advancePlayoffTeam, analyzePlayoffs, normalizePlayoffDraft, playoffCandidates, playoffSeats, playoffModelIssue,
  scorePlayoffCard, validPlayoffCard, validQuarterfinals } from '../dist/js/playoffs.js';

const pairs = [['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H']];
const real = { q1: 'A', q2: 'C', q3: 'E', q4: 'G', s1: 'A', s2: 'E', final: 'A', bronze: 'G' };
const predicted = { q1: 'A', q2: 'D', q3: 'F', q4: 'G', s1: 'A', s2: 'F', final: 'A', bronze: 'G' };
const positions = ['q1', 'q2', 'q3', 'q4', 's1', 's2', 'final', 'bronze'];

test('dragging to a round fills only its path and can show a single finalist', () => {
  const empty = normalizePlayoffDraft(pairs, {});
  for (const [i, pair] of pairs.entries()) for (const team of pair) {
    const side = Math.floor(i/2), semi = 's' + (side+1), quarter = 'q' + (i+1);
    const finalist = advancePlayoffTeam(pairs, empty, team, 'final');
    assert.deepEqual(finalist, {...empty,[quarter]:team,[semi]:team});
    assert.equal(playoffSeats(pairs,finalist,'final')[side],team);
    assert.equal(playoffSeats(pairs,finalist,'final')[1-side],null);
    assert.deepEqual(advancePlayoffTeam(pairs,empty,team,'champion'),{...finalist,final:team});
    assert.deepEqual(advancePlayoffTeam(pairs,empty,team,semi),{...empty,[quarter]:team});
    assert.equal(advancePlayoffTeam(pairs,empty,team,'s'+(2-side)),null);
    assert.equal(advancePlayoffTeam(pairs,empty,team,'bronze'),null);
  }
  const replaced = advancePlayoffTeam(pairs,real,'D','final');
  assert.deepEqual(replaced,{...real,q2:'D',s1:'D',final:null});
  assert.deepEqual(advancePlayoffTeam(pairs,real,'A','bronze'),{...real,s1:'C',bronze:'A',final:null});
  assert.deepEqual(playoffSeats(pairs,{...empty,q1:'A'},'bronze'),[null,null]);
});

function matrices(bo3, bo5) {
  // Deliberately unlike the bracket order to catch a mistaken seed/row lookup.
  const teamIds = ['F', 'A', 'H', 'B', 'G', 'C', 'D', 'E'];
  const matrix = f => teamIds.map((_, i) => teamIds.map((_, j) =>
    i === j ? 0.5 : i < j ? f(i, j) : 1 - f(j, i)));
  return { teamIds, probabilities: { 3: matrix(bo3), 5: matrix(bo5) } };
}

// Independent expansion of the match tree, including the teams which actually lose
// both semifinals. Fractional dyadic probabilities make primary and secondary ties exact.
function oracleOutcomes(model,draw=pairs) {
  const play = ([a, b], format) => {
    const p = model.probabilities[format][model.teamIds.indexOf(a)][model.teamIds.indexOf(b)];
    return [[a, b, p], [b, a, 1 - p]];
  };
  function roundOutcomes(matches) {
    let paths = [{ winners: [], losers: [], mass: 1 }];
    for (const pair of matches) {
      paths = paths.flatMap(path => play(pair, 3).map(([w, l, p]) => ({
        winners: [...path.winners, w], losers: [...path.losers, l], mass: path.mass * p,
      })));
    }
    return paths;
  }
  const results = [];
  for (const q of roundOutcomes(draw)) {
    const [q1, q2, q3, q4] = q.winners;
    for (const s of roundOutcomes([[q1, q2], [q3, q4]])) {
      const [s1, s2] = s.winners;
      for (const [final,, pFinal] of play(s.winners, 5)) {
        for (const [bronze,, pBronze] of play(s.losers, 3)) {
          results.push({ picks: { q1, q2, q3, q4, s1, s2, final, bronze },
            mass: q.mass * s.mass * pFinal * pBronze });
        }
      }
    }
  }
  return results;
}

function oracleScore(card, official) {
  const hits = positions.map(key => Number(card[key] === official[key]));
  const quarter = hits[0] + hits[1] + hits[2] + hits[3];
  const semi = hits[4] + hits[5];
  const credits = Number(quarter >= 2) + Number(semi >= 1) + hits[6];
  return { points: 2 * (quarter + semi + hits[6]) + hits[7], credits,
    qualifies: credits === 3, bronzeHit: hits[7] };
}

test('D1 preserves still-possible downstream choices and validates both predicted semifinal losers', () => {
  assert.equal(validQuarterfinals(pairs), true);
  assert.equal(validQuarterfinals([...pairs.slice(0, 3), ['G', 'B']]), false);
  assert.ok(validPlayoffCard(pairs, predicted));
  assert.ok(validPlayoffCard(pairs, { ...predicted, bronze: null }));
  assert.equal(validPlayoffCard(pairs, { ...predicted, bronze: 'F' }), false);
  assert.equal(validPlayoffCard(pairs, { ...predicted, s2: null }), false);
  assert.equal(validPlayoffCard(pairs, { ...predicted, extra: 'A' }), false);
  assert.deepEqual(playoffCandidates(pairs, predicted, 'bronze'), ['D', 'G']);
  const changed = normalizePlayoffDraft(pairs, { ...predicted, s1: 'D' });
  assert.deepEqual(changed, { ...predicted, s1: 'D', final: null });
  assert.deepEqual(normalizePlayoffDraft(pairs, { ...predicted, s2: 'G' }),
    { ...predicted, s2: 'G', bronze: null });
  const changedQuarter = normalizePlayoffDraft(pairs, { ...predicted, q3: 'E' });
  assert.equal(changedQuarter.s2, null);
  assert.equal(changedQuarter.final, 'A');
  assert.equal(changedQuarter.bronze, 'G');
  const empty = normalizePlayoffDraft(pairs, {});
  assert.deepEqual(playoffCandidates(pairs, empty, 'q1'), ['A', 'B']);
  assert.deepEqual(playoffCandidates(pairs, empty, 'bronze'), []);
  assert.deepEqual(playoffCandidates(pairs, { ...predicted, s2: null }, 'bronze'), []);
  assert.equal(Object.values(empty).every(value => value === null), true);
});

test('D1 positions, bronze, independent sporting credits, missing evidence and early challenge states', () => {
  const s = scorePlayoffCard(pairs, predicted, real);
  assert.equal(s.points, 9);
  assert.equal(s.hits, 5);
  assert.equal(s.participation, 'achieved');
  assert.equal(s.sportingCredits, 3);
  assert.deepEqual(s.challenges, { quarters: 'achieved', semis: 'achieved', champion: 'achieved' });
  assert.equal(scorePlayoffCard(pairs, real, real).points, 15);
  const partial = scorePlayoffCard(pairs, predicted, { q1: 'B', q2: 'C' });
  assert.deepEqual(partial.challenges, { quarters: 'possible', semis: 'possible', champion: 'failed' });
  assert.equal(partial.positions.final, 'miss');
  assert.equal(scorePlayoffCard(pairs, predicted, {}, { closed: false }).challenges.champion, 'pending');
  assert.ok(scorePlayoffCard(pairs, predicted, {}, { closed: false }).provisional);
  assert.equal(scorePlayoffCard(pairs, predicted, { ...real, final: 'F' }).points, null);
  assert.equal(scorePlayoffCard(pairs, predicted, null).challenges.semis, 'unknown');
  assert.equal(scorePlayoffCard(pairs, predicted, real, { eligible: null }).participation, 'unknown');
  assert.equal(scorePlayoffCard(pairs, predicted, real, { eligible: false }).points, null);
  assert.equal(scorePlayoffCard(pairs, null, real).participation, 'failed');
  assert.equal(scorePlayoffCard(pairs, { ...predicted, bronze: null }, real).points, 8);
  assert.equal(scorePlayoffCard(pairs, { ...predicted, bronze: null }, real).sportingCredits, 3);
  const zero = { q1: 'B', q2: 'D', q3: 'F', q4: 'H', s1: 'D', s2: 'F', final: 'D', bronze: 'B' };
  assert.deepEqual([scorePlayoffCard(pairs, zero, real).points, scorePlayoffCard(pairs, zero, real).participation], [0, 'achieved']);
});

test('D1 exact oracle compares all 65,536 card/result pairs and checks the symmetric limits', () => {
  const fair = matrices(() => 0.5, () => 0.5);
  const worlds = oracleOutcomes(fair);
  assert.equal(new Set(worlds.map(x => JSON.stringify(x.picks))).size, 256);
  for (const { picks: card } of worlds) {
    let passed = 0, bronze = 0;
    for (const { picks: result } of worlds) {
      const ref = oracleScore(card, result);
      const computed = scorePlayoffCard(pairs, card, result);
      assert.equal(computed.points, ref.points);
      assert.equal(computed.sportingCredits, ref.credits);
      passed += ref.qualifies;
      bronze += ref.bronzeHit;
    }
    assert.equal(passed, 28);
    assert.equal(bronze, 32);
  }
  const fairAnalysis = analyzePlayoffs(pairs, fair, predicted);
  assert.equal(fairAnalysis.recommendation.jointProbability, 28 / 256);
  assert.equal(fairAnalysis.recommendation.bronzeProbability, 32 / 256);
  assert.equal(fairAnalysis.card.expectedPoints, 5.375);
});

test('D1 recommendation keeps the primary optimum and maximizes unconditional bronze probability among its ties', () => {
  const law = matrices((a, b) => (1 + (a * 5 + b * 3 + 5) % 7) / 8, (a, b) => (1 + (a + 2 * b) % 3) / 4);
  const outcomes = oracleOutcomes(law);
  assert.equal(outcomes.reduce((s, x) => s + x.mass, 0), 1);
  const combinations = outcomes.map(({ picks: card }) => {
    let joint = 0, bronze = 0, points = 0;
    for (const { mass, picks: actual } of outcomes) {
      const ref = oracleScore(card, actual);
      if (ref.qualifies) joint += mass;
      if (ref.bronzeHit) bronze += mass;
      points += mass * ref.points;
    }
    return { card, joint, bronze, points };
  });
  combinations.sort((a, b) => b.joint - a.joint || b.bronze - a.bronze || b.points - a.points);
  const best = combinations[0];
  const report = analyzePlayoffs(pairs, law, predicted);
  assert.equal(report.available, true);
  assert.equal(report.outcomeCount, 256);
  assert.equal(report.titlePaths, 128);
  assert.equal(report.recommendation.jointProbability, best.joint);
  assert.equal(report.recommendation.bronzeProbability, best.bronze);
  assert.equal(report.recommendation.expectedPoints,best.points);
  // H wins the unconditional bronze comparison after the tertiary criterion selects a different finalist.
  assert.deepEqual(playoffCandidates(pairs, report.recommendation.picks, 'bronze'), ['A', 'H']);
  assert.equal(law.probabilities[3][law.teamIds.indexOf('A')][law.teamIds.indexOf('H')], 0.375);
  assert.equal(report.recommendation.picks.bronze, 'H');
  const given = combinations.find(x => positions.every(key => x.card[key] === predicted[key]));
  assert.deepEqual(report.card, { picks: predicted, jointProbability: given.joint,
    bronzeProbability: given.bronze, expectedPoints: given.points });
  const noBronze = analyzePlayoffs(pairs, law, { ...predicted, bronze: null }).card;
  assert.equal(noBronze.jointProbability, given.joint);
  assert.equal(noBronze.bronzeProbability, 0);
  assert.equal(noBronze.expectedPoints, given.points - given.bronze);
});

test('D1 manual card remains available when the model lacks MD5; deterministic series receive full mass', () => {
  const certain = matrices(() => 1, () => 0);
  const report = analyzePlayoffs(pairs, certain);
  assert.equal(report.recommendation.jointProbability, 1);
  assert.equal(report.recommendation.bronzeProbability, 1);
  // Many fully-qualifying cards can share both maxima. Inspect the card with all actual winners.
  const truth = oracleOutcomes(certain).find(x => x.mass === 1).picks;
  assert.equal(analyzePlayoffs(pairs, certain, truth).card.expectedPoints, 15);
  assert.equal(playoffModelIssue(pairs, certain), null);
  delete certain.probabilities[5];
  assert.ok(validPlayoffCard(pairs, truth));
  assert.match(analyzePlayoffs(pairs, certain).reason, /MD5/);
  assert.equal(analyzePlayoffs(pairs).available, false);
  certain.probabilities[5] = certain.probabilities[3].map(row => [...row]);
  certain.probabilities[3][1][0] = NaN;
  assert.match(playoffModelIssue(pairs, certain), /MD3/);
});

import { homeFixture } from '../preview/playoffs/home-fixture.mjs';
import { playoffModels } from '../server/playoff-edition.js';
import { customModel,newMix } from '../dist/js/playoff-models.js';
import { makeMatrix } from '../dist/js/models.js';
import bundle from '../server/playoff-ratings.json' with {type:'json'};

test('all 28 pairs reproduce Swiss series formulas, then use equivalent map strength for MD5', t=>{
  const {edition:e,db}=homeFixture();t.after(()=>db.sqlite.close());
  Object.assign(e,{editionVersion:bundle.editionVersion,neutral:true});
  const models=playoffModels(e);
  assert.equal(models.length,4);
  for(const m of models){
    const swiss=makeMatrix(bundle.ratings,m.id)[3];
    const config=newMix(models);
    for(const key in config.weights)config.weights[key]=key===m.id?100:0;
    const mix=customModel(e,models,config);
    for(let i=0;i<8;i++)for(let j=0;j<i;j++){
      const p=swiss[i][j];
      assert.ok(Math.abs(m.probabilities[3][i][j]-p)<1e-12);
      const map=.5-Math.sin(Math.asin(1-2*p)/3);
      const five=map**3*(1+3*(1-map)+6*(1-map)**2);
      assert.ok(Math.abs(m.probabilities[5][i][j]-five)<1e-12);
      for(const bo of [3,5])assert.ok(Math.abs(mix.probabilities[bo][i][j]-m.probabilities[bo][i][j])<1e-12);
    }
  }
});
test('D1 recommendations match an independent 256-outcome calculation for references and custom', t=>{
  const {edition:e,db}=homeFixture();t.after(()=>db.sqlite.close());
  Object.assign(e,{editionVersion:bundle.editionVersion,neutral:true});
  const models=playoffModels(e),config=newMix(models);
  config.trust[0]=21;config.bonus[4]=-13;config.weights.vrs=79;
  for(const m of [...models,customModel(e,models,config)]) {
    const worlds=oracleOutcomes(m,e.quarters);
    const win=analyzePlayoffs(e.quarters,m).recommendation;
    let best=0,third=0;
    for(const {picks} of worlds) {
      let joint=0,bronze=0;
      for(const world of worlds){
        const score=oracleScore(picks,world.picks);
        if(score.qualifies) joint+=world.mass;
        if(score.bronzeHit) bronze+=world.mass;
      }
      if(joint>best){best=joint;third=bronze;}else if(joint===best) third=Math.max(third,bronze);
    }
    assert.ok(Math.abs(best-win.jointProbability)<1e-12);
    assert.ok(Math.abs(third-win.bronzeProbability)<1e-12);
  }
});

test('D1.3 never trades an exact unit of either priority for any lower gain',()=>{
  const n=1n<<500n, best={joint:n,bronze:n,points:n};
  assert(!betterForecast({joint:n-1n,bronze:n*2n,points:15n*n},best));
  assert(!betterForecast({joint:n,bronze:n-1n,points:15n*n},best));
  assert(betterForecast({...best,points:n+1n},best));
  assert(!betterForecast({...best},best));
  const law=matrices(()=>.5,()=>.5);
  assert.deepEqual(analyzePlayoffs(pairs,law).recommendation.picks,{...real,bronze:'C'});
});
