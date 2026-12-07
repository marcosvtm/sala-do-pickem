import test from 'node:test';
import assert from 'node:assert/strict';
import field from '../dist/data/edition-s3.json' with {type:'json'};
import swiss from '../preview/playoffs/fontes/suicos.json' with {type:'json'};
import pgl from '../preview/playoffs/fontes/pgl-s3.json' with {type:'json'};
import locks from '../preview/playoffs/fontes/s3.json' with {type:'json'};
import { singaporePlayoffs } from '../server/playoff-release.js';
import { availableGames } from '../dist/js/swiss.js';

test('PL-09 · all 33 PGL series, scores, promoted teams and Swiss decisions agree',()=>{
  const snapshot = swiss[field.id];
  assert.deepEqual(snapshot.locks,locks);
  const aliases = {the_one:'1win',bb_team:'betboom_team',nemiga_gaming:'nemiga'};
  const team = key=>field.teams.findIndex(t=>t.id===(aliases[key]??key));
  const won = new Map();
  const remaining = new Set(snapshot.games);
  assert.equal(remaining.size,33);
  assert.equal(pgl.length,33);
  for(const row of pgl) {
    const a = team(row.leftTeamKey), b = team(row.rightTeamKey);
    assert(a>=0 && b>=0 && a!==b);
    assert.equal(row.status,'end');assert.equal(row.format,'BO3');
    const time = Date.parse(row.date.split('.').reverse().join('-')+'T'+row.time+':00+08:00');
    const game=[...remaining].find(g=>g.at===time && [g.a,g.b].includes(a) && [g.a,g.b].includes(b));
    assert(game,'confronto divergente '+row.round);
    assert.equal(game.status,'end');assert.equal(game.bo,3);
    const score = [Number(row.leftScore),Number(row.rightScore)];
    assert.deepEqual(game.series,game.a===a ? score : score.slice().reverse());
    const id=field.teams[score[0]>score[1]?a:b].id;
    won.set(id,(won.get(id)||0)+1);
    remaining.delete(game);
  }
  assert.equal(remaining.size,0);
  assert.deepEqual([...won].filter(([,w])=>w===3).map(([id])=>id).sort(),singaporePlayoffs.quarters.flat().sort());
  for(const [r,round] of availableGames(locks,field.id).entries()) for (const match of round) {
    const game=snapshot.games.find(g=>g.round===r+1 && [g.a,g.b].includes(match.a) && [g.a,g.b].includes(match.b));
    assert.equal(game.series[0]>game.series[1]?game.a:game.b, locks[match.match]===0?match.a:match.b);
  }
});
