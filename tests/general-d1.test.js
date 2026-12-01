import test from 'node:test';
import assert from 'node:assert/strict';
import { overallStandings, swissChallenges } from '../server/standings.js';

const picks = Array.from({length: 10}, (_, i) => i);
const teams = Array.from({length: 16}, () => ({wins: 0, losses: 0}));
test('one valid timely entry, exact boundary, invalid or unresolved evidence', () => {
  assert.deepEqual(swissChallenges(picks, 30, 31000, teams, true), {participation:'achieved', five:'pending'});
  assert.deepEqual(swissChallenges(picks, 31, 31000, teams, false), {participation:'failed', five:'failed'});
  assert.equal(swissChallenges([...picks.slice(0,9),0], 1, 31000, teams, false).participation, 'unknown');
  assert.equal(swissChallenges(picks, null, 31000, teams, false).participation, 'unknown');
  assert.equal(swissChallenges(picks, 30, 31000, teams, false).five, 'possible');
  assert.equal(swissChallenges(picks, 1, 31000, teams.map(() => ({wins:3,losses:1})), false).five, 'achieved');
  assert.equal(swissChallenges(picks, 1, 31000, teams.map(() => ({wins:1,losses:3})), false).five, 'failed');
});
test('points first, then credits, then shared place; nick only orders the displayed tie', () => {
  const rows = overallStandings([
    ['Ze', 4, false], ['Ana', 4, true], ['Bia', 4, true], ['Tom', 5, false]
  ].map(([nick,hits,extra]) => ({id:nick,nick,hits,stage:'stage',challenges:{participation:'achieved', five:extra?'achieved':'possible'}})));
  assert.deepEqual(rows.map(r => [r.nick,r.place,r.credits]), [['Tom',1,1],['Ana',2,2],['Bia',2,2],['Ze',4,1]]);
});
test('conflicting cards on one identity and phase are isolated while other scores still count', () => {
  const row = {id:'a', participantId:'p', stage:'s1', hits:6, challenges:{participation:'achieved',five:'achieved'}};
  const [player] = overallStandings([row,{...row,id:'b'}, {...row,id:'c',stage:'s2'}]);
  assert.equal(player.hits, 6);
  assert.equal(player.credits, 2);
  assert.equal(player.phases.s1.review, true);
});
test('a perfect Major earns 45 points and ten independent credits, with a separate eight-position hit count', () => {
  const swiss = ['s1','s2','s3'].map(stage => ({stage,nick:'Pessoa',id:stage,participantId:'p',
    hits:10,challenges:{participation:'achieved',five:'achieved'}}));
  const playoff = {stage:'playoffs', id:'post', participantId:'p', nick:'Pessoa', hits:8, points:15,
    challenges:{participation:'achieved',quarters:'achieved',semis:'achieved',champion:'achieved'}};
  const [perfect] = overallStandings([...swiss,playoff]);
  assert.deepEqual([perfect.hits,perfect.credits,perfect.phases.playoffs.hits], [45,10,8]);
  const [withoutBronze] = overallStandings([...swiss,{...playoff,points:14,hits:7}]);
  assert.deepEqual([withoutBronze.hits,withoutBronze.credits], [44,10]);
});
