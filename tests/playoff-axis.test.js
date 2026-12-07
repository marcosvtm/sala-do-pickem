import test from 'node:test';
import assert from 'node:assert/strict';
import { axisMove, axisState, axisPick, axisProjection, axisSeats } from '../dist/js/playoff-axis.js';
import { validPlayoffCard, playoffSeats, PLAYOFF_POSITIONS } from '../dist/js/playoffs.js';

const pairs = [['A','B'],['C','D'],['E','F'],['G','H']];
const empty = axisState(pairs);
const real = {q1:'A',q2:'C',q3:'E',q4:'G',s1:'A',s2:'E',final:'E',bronze:'C'};
const choose = (state,k,id,pin=false) => axisPick(pairs,state,k,id,pin);
const move = (state,id,from,to) => axisMove(pairs,state,id,from,to)?.next;

test('axis: all 256 playoff paths use the same eight positions as D1',() => {
  for (let bits=0; bits<256; bits++) {
    let state = empty;
    for (const [i,key] of PLAYOFF_POSITIONS.entries()) {
      const seats = playoffSeats(pairs,state.picks,key);
      assert.deepEqual(axisSeats(pairs,state,key),seats);
      const team = seats[(bits >> i)&1];
      state = choose(state,key,team);
      assert.equal(state.picks[key],team);
    }
    assert(validPlayoffCard(pairs,state.picks));
  }
});

test('axis: all quarter origins reach only their semifinal and legal title path',()=>{
  for (const [i,pair] of pairs.entries()) for (const id of pair) {
    const q = 'q'+(i+1), s = 's'+((i>>1)+1);
    const semi = move(empty,id,q,s);
    assert.equal(semi.picks[q],id);
    assert.equal(semi.picks[s],null);
    assert.equal(move(empty,id,q,s==='s1'?'s2':'s1'),undefined);
    assert.equal(move(empty,id,q,q),undefined);
    const final = move(empty,id,q,'final');
    assert.equal(final.picks[s],id);
    assert.equal(final.picks.final,null);
    const champion = move(empty,id,q,'champion');
    assert.equal(champion.picks.final,id);
    assert.equal(move(final,id,'final','third'),undefined);
    assert.equal(move(final,id,'final','champion').picks.final,id);
    assert.deepEqual(move(semi,id,s,'champion').picks,champion.picks);
    assert.equal(move(semi,id,s,'bronze').picks.bronze,null);
    const third = move(empty,id,q,'third');
    assert.equal(third.picks.bronze,id);
    assert.equal(third.picks[s],null);
    assert.equal(move(third,id,'bronze','champion'),undefined);
    assert.equal(axisSeats(pairs,third,'bronze')[i>>1],id);
    const rival = pairs[i^1][0];
    const resolved = choose(third,'q'+((i^1)+1),rival);
    assert.equal(resolved.picks[s],rival);
    assert.equal(resolved.picks.bronze,id);
    assert.deepEqual(resolved.losses,{});
    const changed = choose(third,s,id);
    assert.equal(changed.picks.bronze,null);
    assert.equal(changed.picks[s],id);
  }
});

test('axis: changing a semifinal preserves the other side and a still-valid title winner',()=>{
  const before = axisState(pairs,{}, {picks:real});
  const after = choose(before,'s1','C');
  assert.equal(after.picks.bronze,null);
  assert.deepEqual(after.picks,{...real,s1:'C',bronze:null});
  assert.deepEqual(before.picks,real);
  const swapped = move(before,'A','s1','third');
  assert.deepEqual(swapped.picks,{...real,s1:'C',bronze:'A'});
  assert.equal(move(before,'C','bronze','third').picks.bronze,'C');
  assert.equal(move(before,'A','s1','bronze').picks.bronze,null);
  const semifinalPending = choose(before,'q1','B');
  assert.equal(semifinalPending.picks.bronze,'C');
  assert.equal(semifinalPending.picks.s1,null);
  assert.deepEqual(axisSeats(pairs,semifinalPending,'bronze'),['C','G']);
  assert.equal(choose(semifinalPending,'s1','C').picks.bronze,null);
});

test('axis: fixing locks the chosen path only, release works, an official winner always takes priority',()=>{
  let state = move(empty,'A','q1','champion');
  state = choose(state,'final','A',true);
  assert.deepEqual(state.fixed,{q1:'A',s1:'A',final:'A'});
  assert.equal(choose(state,'q1','B'),null);
  assert.equal(axisMove(pairs,state,'B','q1','champion'),null);
  assert.equal(choose(state,'q4','H').picks.q4,'H');
  assert.deepEqual(choose(state,'final','A',true).fixed,{q1:'A',s1:'A'});
  state = axisState(pairs,{q1:'B'},state);
  assert.equal(state.picks.q1,'B');
  assert.equal(state.picks.final,null);
  assert.deepEqual(state.fixed,{});
  assert.equal(choose(state,'q1','A',true),null);
  assert.equal(axisMove(pairs,state,'B','q1','champion'),null);
  assert.deepEqual(axisState(pairs,{s1:'A',final:'A',q3:'A'}).official,{});
  assert.deepEqual(axisState(pairs,real,state).picks,real);
  assert.equal(axisState(pairs,{},state).picks.q1,null);
});

test('axis: projections use the model team order, MD5 only for the final and no invented 50/50 favorite',()=>{
  const teamIds = pairs.flat().reverse();
  const matrix = p => teamIds.map((a,i)=>teamIds.map((b,j)=>i===j?.5:i<j?p:1-p));
  const model = {teamIds,probabilities:{3:matrix(.25),5:matrix(.75)}};
  const projection = axisProjection(pairs,empty,model);
  assert.deepEqual(projection.picks,real);
  assert.deepEqual(projection.projected,real);
  const change = choose(projection,'s1','C');
  assert.equal(change.projected.s1,undefined);
  assert.equal(change.projected.bronze,undefined);
  assert.equal(change.projected.q2,'C');
  assert.equal(change.projected.final,'E');
  const official = axisState(pairs,{q1:'B'});
  assert.equal(axisProjection(pairs,official,model).picks.q1,'B');
  assert.deepEqual(axisProjection(pairs,empty,{teamIds,probabilities:{3:matrix(.5),5:matrix(.5)}}),empty);
  assert.equal(axisProjection(pairs,empty,null),empty);
});
