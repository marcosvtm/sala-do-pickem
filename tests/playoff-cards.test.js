import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cardsApi } from '../server/api.js';
import { PLAYOFF_ID, preparePlayoffEdition, readPlayoffResults, installReviewedPlayoffs, attachPlayoffModel } from '../server/playoff-edition.js';
import { parseFutureAgenda } from '../server/future-agenda.js';
import { openDb } from '../scripts/local-db.js';
import { playoffFixture, storeFixture } from './fixtures/playoff-edition.js';

function setup(t) {
  const db = openDb();
  t.after(() => db.sqlite.close());
  const fixture = playoffFixture();
  const { edition, picks } = fixture;
  const env = { now: edition.closesAt - 10000, clock: null, pause: undefined };
  db.sqlite.function('unixepoch', () => Math.floor((env.clock ?? env.now) / 1000));
  const key = randomUUID(), id = randomUUID(), nick = 'Pessoa de ensaio';
  const body = { id, nick, participantId: null, state: { stage:PLAYOFF_ID, picks, model:'manual',
    rulesVersion:'D1', acceptedRulesVersion:'D1', editionVersion:edition.editionVersion } };
  const api = async (path, method = 'GET', payload, secret) => cardsApi(new Request('https://test.invalid' + path, {
    method, headers:{ 'Content-Type':'application/json', ...(secret && { 'X-Card-Key':secret }) },
    ...(payload && { body:JSON.stringify(payload) }) }), db, env.now, async () => new Response(null,{status:503}), null, env.pause);
  const cards = '/api/cards?stage=' + PLAYOFF_ID;
  const single = '/api/cards/' + id + '?stage=' + PLAYOFF_ID;
  const post = (input = body, secret = key) => api(cards,'POST',input,secret);
  return { db, env, fixture, body, key, api, post, cards, single };
}

test('playoffs stay closed with a calendar alone, unconfirmed field, absent rules, notice or acceptance', async t => {
  const { db, env, fixture:{inputs,edition}, post, api, cards } = setup(t);
  assert.equal((await (await api('/api/playoffs/edition')).json()).picksOpen,false);
  assert.equal((await post()).status,409);
  for (const invalid of [
    {stage3Locks:Array(33).fill(-1)}, {pglRows:inputs.pglRows.slice(1)}, {approvedAt:0},
    {notice:{...inputs.notice, confirmedAt:0}}, {regulation:{...inputs.regulation,url:''}},
    {notice:{...inputs.notice, closesAt:edition.closesAt-3600000}},
    {pglRows:inputs.pglRows.map((r,i) => i === 1 ? {...r,leftTeamKey:inputs.pglRows[0].leftTeamKey} : r)},
  ]) assert.throws(() => preparePlayoffEdition({...inputs,...invalid}));
  storeFixture(db, {...edition,approvedAt:null});
  assert.equal((await api(cards)).status,409);
  storeFixture(db, edition);
  env.now = edition.opensNotBefore - 1;
  assert.equal((await post()).status,409);
  env.now++;
  const info = await (await api('/api/stage?stage='+PLAYOFF_ID)).json();
  assert.equal(info.picksOpen,true);
  assert.equal(info.simulationAvailable,false);
  assert.equal(info.closesAt,Date.parse('2026-12-10T04:00:00-04:00'));
  assert.equal(info.startsAt,info.closesAt+3600000);
  assert.deepEqual(info.quarters,edition.quarters);
  assert.equal(Object.hasOwn(info,'notice'),false);
});

test('manual ballot and optional bronze require legal picks, owner, a confirmed participant and current rules', async t => {
  const { db, body, key, api, cards, single, post, fixture:{edition} } = setup(t);
  storeFixture(db, edition);
  assert.equal((await api(cards,'POST',body)).status,403);
  const { participantId, ...anonymous } = body;
  assert.equal((await post(anonymous)).status,400);
  for (const [change,status] of [
    [{picks:{...body.state.picks,final:null}},400],
    [{picks:{...body.state.picks,bronze:body.state.picks.final}},400],
    [{picks:{...body.state.picks, s1:edition.quarters[0][1]}},400],
    [{rulesVersion:'old'},409],[{acceptedRulesVersion:null},409],
    [{editionVersion:'old'},409],[{model:'study'},409],
  ]) assert.equal((await post({...body,state:{...body.state,...change}})).status,status);
  const {bronze,...seven} = body.state.picks;
  const first = {...body,state:{...body.state,picks:seven}};
  const created = await post(first);
  assert.equal(created.status,201);
  assert.equal((await created.json()).id,body.id);
  assert.equal((await post(first)).status,200);
  const read = await (await api(single,'GET',null,key)).json();
  assert.equal(read.owner,true); assert.equal(read.revision,1);
  assert.equal(read.settings.picks.bronze,null); assert.equal(read.settings.acceptedRulesVersion,'D1');
  assert.equal(read.settings.model,'manual'); assert.equal(read.settings.modelVersion,null);
  assert.deepEqual(read.settings.quarters,edition.quarters);
  assert.equal((await (await api(single,'GET',null,randomUUID())).json()).owner,false);
  assert.equal((await api(single,'PUT',{...body,revision:1},randomUUID())).status,403);
  const edit = await api(single,'PUT',{...body,revision:1},key);
  assert.equal(edit.status,200); assert.equal((await edit.json()).revision,2);
  assert.equal((await api(single,'PUT',{...body,revision:1},key)).status,200);
  assert.equal((await api(single,'PUT',{...first,revision:1},key)).status,409);
  assert.equal((await api(single.replace(PLAYOFF_ID,'sg26-s3-v1'))).status,404);
  const conflict = await post({...body, id:randomUUID(), participantId:body.id});
  assert.equal(conflict.status,409); assert.equal((await conflict.json()).cardId,body.id);
  const publicCards = await (await api(cards+'&focus='+body.id)).json();
  assert.equal(publicCards.cards.length,1); assert.equal(publicCards.cards[0].points,0);
  assert.equal(publicCards.cards[0].score.participation,'achieved');
  assert.equal(publicCards.cards[0].score.provisional,true);
});

test('reviewed installation requires the stored Stage 3 results and cannot replace an accepted quarterfinal draw', async t => {
  const { db, fixture:{inputs,edition} } = setup(t);
  await assert.rejects(installReviewedPlayoffs(db,inputs),/Stage 3/);
  const stageId = 'sg26-s3-v1', locks = JSON.stringify(inputs.stage3Locks);
  db.sqlite.prepare('INSERT INTO stage_results(stage,locks,checked,attempted) VALUES(?,?,?,?)')
    .run(stageId,JSON.stringify(Array(33).fill(-1)),inputs.verifiedAt,inputs.verifiedAt);
  await assert.rejects(installReviewedPlayoffs(db,inputs),/33/);
  db.sqlite.prepare('UPDATE stage_results SET locks=? WHERE stage=?').run(locks,stageId);
  assert.deepEqual((await installReviewedPlayoffs(db,inputs)).quarters,edition.quarters);
  assert.deepEqual((await installReviewedPlayoffs(db,inputs)).quarters,edition.quarters);
  const changed = structuredClone(inputs); changed.editionVersion += '.changed';
  await assert.rejects(installReviewedPlayoffs(db,changed),/edição/);
  assert.equal(db.sqlite.prepare('SELECT locks FROM stage_results WHERE stage=?').get(stageId).locks,locks);
  const replay = JSON.parse(db.sqlite.prepare('SELECT replay FROM stage_editions WHERE stage=?').get(PLAYOFF_ID).replay);
  assert.equal(replay.pglRows.length,8); assert.equal(replay.locks.length,33);
});

test('pause and SQL clock protect writes, the exact deadline, previous phases and a scrubbed deletion', async t => {
  const { db, body, key, api, single, post, fixture:{edition},env } = setup(t);
  storeFixture(db,edition);
  const old = randomUUID();
  db.sqlite.prepare('INSERT INTO cards(id,stage,nick,nick_key,submitted,settings) VALUES(?,?,?,?,?,?)')
    .run(old,'sg26-s1-v1',body.nick,body.nick.toLowerCase(),1,'{}');
  const linked = {...body,participantId:old};
  env.pause = PLAYOFF_ID; assert.equal((await post(linked)).status,409);
  env.pause = null;
  env.clock = edition.opensNotBefore-1000; assert.equal((await post(linked)).status,409);
  env.clock = edition.closesAt; assert.equal((await post(linked)).status,409);
  env.clock = null; assert.equal((await post(linked)).status,201);
  env.pause=PLAYOFF_ID; assert.equal((await api(single,'DELETE',{revision:1},key)).status,409);
  assert.equal((await api(single)).status,200); env.pause=null;
  env.now=edition.closesAt;
  assert.equal((await api(single,'PUT',{...linked,revision:1},key)).status,409);
  assert.equal((await api(single,'DELETE',{revision:1},key)).status,409);
  assert.equal((await post(linked)).status,200);
  env.now-=1000;
  assert.equal((await api(single,'DELETE',{revision:1},randomUUID())).status,403);
  assert.equal((await api(single,'DELETE',{revision:1},key)).status,200);
  assert.equal((await api(single,'DELETE',{revision:1},key)).status,200);
  assert.equal((await api(single)).status,404); assert.equal((await post(linked)).status,409);
  assert.deepEqual({...db.sqlite.prepare('SELECT id,settings FROM cards WHERE stage=?').get('sg26-s1-v1')},{id:old,settings:'{}'});
});

test('scientific models require verified MD3 and MD5 series in the same edition; readback freezes the configuration', async t => {
  const { db, body, api, single, post, fixture:{edition} } = setup(t);
  const teamIds = edition.quarters.flat();
  const fair = teamIds.map(() => teamIds.map(() => .5));
  const model = {stage:PLAYOFF_ID,id:'study',version:'test.v1',editionVersion:edition.editionVersion,
    source:'/estudo-teste',cutoff:edition.verifiedAt,teamIds,configuration:{variant:'A'},probabilities:{3:fair,5:fair}};
  const request = {...body,state:{...body.state, model:'study',modelVersion:'test.v1'}};
  storeFixture(db,{...edition,model:{...model,probabilities:{3:fair}}});
  assert.equal((await post(request)).status,409);
  assert.equal((await (await api('/api/playoffs/edition')).json()).simulationAvailable,false);
  assert.equal((await attachPlayoffModel(db,model)).model.version,model.version);
  assert.equal((await (await api('/api/playoffs/edition')).json()).simulationAvailable,true);
  assert.equal((await post(request)).status,201);
  await assert.rejects(attachPlayoffModel(db,{...model,configuration:{variant:'B'}}),/imutável/);
  await attachPlayoffModel(db,{...model,version:'test.v2',configuration:{variant:'B'}});
  assert.equal((await post(request)).status,200);
  assert.equal((await post({...request,state:{...request.state,picks:{...request.state.picks,bronze:null}}})).status,409);
  const read = await (await api(single)).json();
  assert.equal(read.settings.modelVersion,'test.v1'); assert.deepEqual(read.settings.seriesModel.probabilities,{3:fair,5:fair});
  assert.deepEqual(read.settings.configuration,{variant:'A'});
});

test('only settled PGL series with the correct opponents and fixed positions count; the saved ballot stays frozen', async t => {
  const { db, body, post, api, cards, fixture:{inputs,edition,picks}, env } = setup(t);
  storeFixture(db,edition); assert.equal((await post()).status,201);
  const agenda = parseFutureAgenda(PLAYOFF_ID,inputs.pglRows);
  const index = id => agenda.teams.findIndex(t => t.id === id);
  const mark = (i,a,b,series) => Object.assign(agenda.games[i],{status:'end',a:index(a),b:index(b),series});
  for(let i=0;i<4;i++) mark(i,...edition.quarters[i],[2,1]);
  mark(4,picks.q1,picks.q2,[2,0]); mark(5,picks.q3,picks.q4,[2,1]);
  mark(6,picks.q4,picks.q2,[2,0]); mark(7,picks.s2,picks.s1,[1,3]);
  env.now=edition.startsAt+86400000;
  const storeAgenda = () => db.sqlite.prepare("INSERT OR REPLACE INTO stage_results(stage,locks,checked,attempted,schedule) VALUES(?,'[]',?,?,?)")
    .run(PLAYOFF_ID,env.now,env.now,JSON.stringify({...agenda,checked:env.now}));
  storeAgenda();
  assert.deepEqual(await readPlayoffResults(db,edition),picks);
  const scored = await (await api(cards)).json();
  assert.equal(scored.cards[0].points,15); assert.equal(scored.cards[0].hits,8);
  assert.deepEqual(scored.cards[0].settings.picks,body.state.picks);
  const general = await (await api('/api/ranking/geral')).json();
  const player = general.rows.find(row => row.nick === body.nick);
  assert.equal(general.ruleVersion, 'D1');
  assert.equal(player.hits, 15);
  assert.equal(player.credits, 4);
  assert.equal(player.phases[PLAYOFF_ID].hits, 8);
  assert.equal(player.phases[PLAYOFF_ID].points, 15);
  agenda.games[7].awaitingOfficial=true;
  mark(6,picks.s1,picks.s2,[2,0]); storeAgenda();
  const partial = await readPlayoffResults(db,edition);
  assert.equal(partial.final,undefined); assert.equal(partial.bronze,undefined);
  assert.equal((await (await api(cards)).json()).cards[0].points,12);
});
