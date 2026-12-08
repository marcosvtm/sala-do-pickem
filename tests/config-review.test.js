import test from 'node:test';
import assert from 'node:assert/strict';
import {adjustments,originLabel} from '../dist/js/config-review.js';
import {newDraft} from '../dist/js/state.js';
import {newMix,bases} from '../dist/js/playoff-models.js';

test('U6 treats matching names as separate sources, without guessing authorship',()=>{
  assert.equal(originLabel('model','QA'),'Modelo salvo separadamente · QA');
  assert.equal(originLabel('card','QA'),'Configuração do cartão de QA');
  assert.equal(originLabel(undefined,'QA'),'Configuração · QA');
});
test('U5 counts changed teams once, independently of weights, and preserves frozen values',()=>{
  for(const config of [newDraft(),newMix(bases.map(id=>({id})))]) {
    const teams=config.trust.map((_,i)=>({name:'T'+i}));
    assert.deepEqual(Object.values(config.weights),Array(5).fill(20));
    assert.deepEqual(adjustments(config,teams),[]);
    config.weights.study=0;
    config.trust[0]=0;
    assert.deepEqual(adjustments(config,teams),['T0 · confiança 0% · ajuste 0 p.p.']);
    config.bonus[0]=-15;config.bonus[1]=15;
    const snapshot=structuredClone(config);
    assert.deepEqual(adjustments(config,teams),['T0 · confiança 0% · ajuste -15 p.p.','T1 · confiança 100% · ajuste +15 p.p.']);
    assert.deepEqual(config,snapshot);
  }
});
