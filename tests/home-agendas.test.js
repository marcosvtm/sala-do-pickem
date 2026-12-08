import test from 'node:test';
import assert from 'node:assert/strict';
import {homeAgendaOrder} from '../dist/js/home-phases.js';
import {majorPhases} from '../dist/js/major-phases.js';

const order = info => homeAgendaOrder(p=>info[majorPhases.indexOf(p)]).map(p=>majorPhases.indexOf(p)+1);
test('Inicial prioriza a fase atual, futuras crescentes e históricos recentes, mesmo nos intervalos',()=>{
  const expected=[[1,2,3,4],[2,3,4,1],[3,4,2,1],[4,3,2,1],[4,3,2,1]];
  expected.forEach((list,n)=>{
    for(const displayStatus of ['future','starting','live','in-progress','paused','picks-open']){
      const stages=majorPhases.map((_,i)=>({completed:i<n,displayStatus:i===n?displayStatus:i<n?'completed':'future',picksOpen:i===n&&displayStatus==='picks-open'}));
      assert.deepEqual(order(stages),list);
    }
  });
});
test('Inicial preserva as quatro agendas sem catálogo e prefere jogo oficial a picks simultâneos',()=>{
  assert.deepEqual(order([]),[1,2,3,4]);
  assert.deepEqual(order([{completed:true},{displayStatus:'live'},{picksOpen:true},{}]),[2,3,4,1]);
  assert.deepEqual(order([{completed:true},{},{displayStatus:'live'},{}]),[3,2,4,1]);
});
