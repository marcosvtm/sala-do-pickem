import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cardsApi } from '../server/api.js';
import worker from '../server/worker.js';
import { openDb } from '../scripts/local-db.js';
import { PLAYOFF_ID, readPlayoffEdition } from '../server/playoff-edition.js';
import { applyPlayoffRelease, singaporePlayoffs } from '../server/playoff-release.js';
import { futureAgendaConfig } from '../server/future-agenda.js';
import { analyzePlayoffs } from '../dist/js/playoffs.js';
import stage3Locks from '../preview/playoffs/fontes/s3.json' with {type:'json'};
import pglRows from '../preview/playoffs/fontes/pgl.json' with {type:'json'};

// Public PGL draw. All receipts, approvals, participant records and results below are rehearsals.
function rehearsal(t) {
  const db = openDb();
  t.after(() => db.sqlite.close());
  const clock = { now: singaporePlayoffs.startsAt - 7200000 };
  db.sqlite.function('unixepoch', () => Math.floor(clock.now / 1000));
  db.sqlite.prepare('INSERT INTO stage_results(stage,locks,checked,attempted) VALUES(?,?,?,?)')
    .run('sg26-s3-v1',JSON.stringify(stage3Locks),clock.now,clock.now);
  const { now } = clock;
  const proof = {
    editionVersion:singaporePlayoffs.editionVersion, stage3Locks, approvedAt:now-1000, verifiedAt:now-2000,
    regulation:{ version:'D1', url:'/regulamento.html', text:'Regra de ensaio', publishedAt:now-5000 },
    notice:{ version:'D1', closesAt:singaporePlayoffs.startsAt-3600000, text:'Aviso de ensaio',
      channel:'Sala de ensaio', sentAt:now-4000, confirmedAt:now-3000, proofRef:'Apenas em memória' },
  };
  const env = { PLAYOFF_RELEASE_JSON:JSON.stringify(proof) };
  const rows = structuredClone(pglRows);
  const fetcher = async url => url === futureAgendaConfig(PLAYOFF_ID).source ? Response.json(rows) : new Response(null,{status:503});
  const install = (overrides = {}) => applyPlayoffRelease(db,{...env,...overrides},clock.now,fetcher);
  const request = (path, init) => cardsApi(new Request('https://test.invalid/api/'+path,init),db,clock.now,fetcher);
  const read = async path => (await request(path,path.startsWith('cards/') ? {headers:{'X-Card-Key':key}} : undefined)).json();
  const key = randomUUID();
  const picks = {q1:'g2_esports',q2:'fut_esports',q3:'vitality',q4:'furia',s1:'g2_esports',
    s2:'vitality',final:'g2_esports',bronze:'furia'};
  const payload = { id:randomUUID(),nick:'Ensaio',participantId:null,state:{ stage:PLAYOFF_ID,picks,
    rulesVersion:'D1',acceptedRulesVersion:'D1',editionVersion:proof.editionVersion,model:'neutral',modelVersion:'neutral.v1' }};
  const save = () => request('cards?stage='+PLAYOFF_ID,{ method:'POST',body:JSON.stringify(payload),
    headers:{ 'Content-Type':'application/json','X-Card-Key':key } });
  return { db, read, install, rows, proof, clock, save, payload, env, fetcher };
}

test('real PGL draw cannot open from a public request, stale evidence, changed bracket, or an unconfirmed notice', async t => {
  const {db,read,install,proof,rows,save,clock} = rehearsal(t);
  assert.equal((await read('playoffs/edition?approvedAt='+clock.now)).picksOpen,false);
  assert.equal(await install({PLAYOFF_RELEASE_JSON:''}),null);
  assert.equal(await install({PAUSE_PLAYOFF_PICKS:'1'}),null);
  for (const change of [{ notice:{ ...proof.notice,proofRef:'' } },{approvedAt:clock.now+1},
    {stage3Locks:stage3Locks.map(x => 1-x)},{regulation:{...proof.regulation,url:'/other'}}])
    await assert.rejects(install({ PLAYOFF_RELEASE_JSON:JSON.stringify({...proof,...change}) }));
  [rows[0].round,rows[1].round] = [rows[1].round,rows[0].round];
  await assert.rejects(install(),/chave oficial/);
  [rows[0].round,rows[1].round] = [rows[1].round,rows[0].round];
  rows[0].time='16:00';
  await assert.rejects(install());
  assert.equal(await readPlayoffEdition(db),null);
  assert.equal((await save()).status,409);
});

test('reviewed Singapore release supports neutral, later IA and idempotent frozen receipts without exposing notice', async t => {
  const {install,read,save,payload,clock} = rehearsal(t);
  await install();
  const edition = await read('playoffs/edition');
  assert.deepEqual(edition.quarters,singaporePlayoffs.quarters);
  assert.equal(edition.closesAt,Date.parse('2026-12-10T04:00:00-04:00'));
  assert.equal(edition.picksOpen,true);
  assert.equal(edition.notice,undefined);
  assert.equal(edition.model.id,'neutral');
  assert.deepEqual(edition.models.map(m=>m.id),['neutral','vrs','hltv','elo']);
  assert.equal(analyzePlayoffs(edition.quarters,edition.model,payload.state.picks).available,true);
  assert.equal((await save()).status,201);
  const model = { ...edition.model, id:'study',name:'Estudo sintético',version:'example.v1',source:'/test-study' };
  await assert.rejects(install({PLAYOFF_MODEL_JSON:JSON.stringify({...model,probabilities:{3:model.probabilities[3]}})}));
  await install({PLAYOFF_MODEL_JSON:JSON.stringify(model)});
  const refreshed = await read('playoffs/edition');
  assert.deepEqual(refreshed.models.map(m=>m.id),['neutral','vrs','hltv','elo','study']);
  assert.equal((await save()).status,200);
  const stored = await read('cards/'+payload.id+'?stage='+PLAYOFF_ID);
  assert.equal(stored.revision,1);
  assert.equal(stored.settings.model,'neutral');
  assert.deepEqual(stored.settings.seriesModel.probabilities,edition.model.probabilities);
  clock.now=edition.closesAt;
  payload.id=randomUUID(); payload.nick='Outro jogador';
  assert.equal((await save()).status,409);
});

test('one result stream for Partidas, cards and Geral retains verified outcomes through contradictory PGL updates', async t => {
  const {install,read,save,rows,clock,payload} = rehearsal(t);
  await install();
  assert.equal((await save()).status,201);
  const url = 'results?stage='+PLAYOFF_ID;
  const first=await read(url);
  assert.deepEqual(first.winners,{});
  assert.equal(first.teams[first.schedule[2].b].id,'1win');
  assert.equal(first.schedule[7].bo,5);
  const finish = (row,left,right,l=2,r=0) => Object.assign(rows[row],{status:'end',leftScore:l,rightScore:r,
    ...(left && {leftTeamKey:left,rightTeamKey:right,leftTeam:left,rightTeam:right})});
  for (let i=0;i<4;i++) finish(i);
  clock.now=Date.parse('2026-12-11T14:00:00-04:00');
  const quarters = await read(url);
  assert.equal(Object.keys(quarters.winners).length,4);
  const advance = () => { clock.now+=3600000; };
  finish(4,'g2_esports','spirit');
  advance();
  assert.deepEqual((await read(url)).winners,quarters.winners);
  finish(4,'g2_esports','fut_esports');
  finish(5,'vitality','furia');
  finish(6,'furia','fut_esports');
  finish(7,'vitality','g2_esports',1,3);
  clock.now=Date.parse('2026-12-13T13:00:00-04:00');
  const general=await read('ranking/geral');
  const player=general.rows.find(r=>r.nick===payload.nick);
  assert.equal(player.hits,15);
  assert.equal(player.credits,4);
  assert.equal(general.stages.at(-1).id,PLAYOFF_ID);
  assert.equal(general.stages.at(-1).completed,true);
  const completed=await read('cards?stage='+PLAYOFF_ID);
  assert.deepEqual(completed.winners,payload.state.picks);
  assert.equal(completed.cards[0].points,15);
  assert.equal(completed.cards[0].hits,8);
  assert.equal(completed.cards[0].score.positions.bronze,'hit');
  assert.equal((await read('stages')).stages.at(-1).completed,true);
  finish(7,'vitality','g2_esports',3,1);
  advance();
  assert.deepEqual((await read(url)).winners,payload.state.picks);
});

test('worker catalog consumes only private release evidence, and a pause leaves the reviewed edition readable', async t => {
  const {db,clock,env,fetcher,payload} = rehearsal(t);
  t.mock.method(Date,'now',()=>clock.now);
  t.mock.method(globalThis,'fetch',fetcher);
  const requests = [];
  const send = (route,release,init) => worker.fetch(new Request('https://test.invalid/api/'+route,init),
    { DB:db,...release },{ waitUntil(p) { requests.push(p); } });
  const before = await send('playoffs/edition',{}, {headers:{ PLAYOFF_RELEASE_JSON:env.PLAYOFF_RELEASE_JSON }});
  assert.equal((await before.json()).picksOpen,false);
  const opened = await send('stages',env);
  assert.equal((await opened.json()).stages.at(-1).picksOpen,true);
  const paused = {...env, PAUSE_PLAYOFF_PICKS:'1'};
  const edition = await (await send('playoffs/edition',paused)).json();
  assert.equal(edition.writesPaused,true);
  assert.deepEqual(edition.quarters,singaporePlayoffs.quarters);
  const blocked = await send('cards?stage='+PLAYOFF_ID,paused, {
    method:'POST',body:JSON.stringify(payload),headers:{'Content-Type':'application/json','X-Card-Key':randomUUID()},
  });
  assert.equal(blocked.status,409);
  assert.equal(db.sqlite.prepare('SELECT count(*) n FROM cards').get().n,0);
  await Promise.all(requests);
});

import {customModel,newMix} from '../dist/js/playoff-models.js';
import {cardSignature} from '../dist/js/card-access.js';
test('custom receipt includes exact sliders, ignores client matrices and never adds a late study',async t=>{
  const {install,save,payload,read}=rehearsal(t);
  await install();
  const e=await read('playoffs/edition'),c=newMix(e.models);
  assert.deepEqual(c.weights,{neutral:20,vrs:20,hltv:20,elo:20,study:0});
  c.weights.study=10;
  assert.equal(customModel(e,e.models,c),null);
  c.weights.study=0;c.bonus[0]=8;
  const m=customModel(e,e.models,c);
  Object.assign(payload.state,{model:'custom',modelVersion:m.version,configuration:m.configuration,seriesModel:{probabilities:{}}});
  payload.state.configuration.trust[1]=101;
  assert.equal((await save()).status,409);
  payload.state.configuration.trust[1]=100;
  assert.equal((await save()).status,201);
  const path='cards/'+payload.id+'?stage='+PLAYOFF_ID;
  const saved=await read(path);
  assert.deepEqual(saved.settings.seriesModel.probabilities,m.probabilities);
  const sig=cardSignature(payload.nick,saved.settings);
  assert.equal(sig,cardSignature(payload.nick,payload.state));
  const other=structuredClone(payload.state);other.configuration.bonus[0]++;
  assert.notEqual(sig,cardSignature(payload.nick,other));
  const study={...e.model,id:'study',version:'test.v1',name:'IA teste',source:'/test-study'};
  await install({PLAYOFF_MODEL_JSON:JSON.stringify(study)});
  const active=await read('playoffs/edition');
  const fallback=newMix(active.models);
  assert.deepEqual(fallback.weights,{neutral:20,vrs:20,hltv:20,elo:20,study:20});
  const balanced=customModel(active,active.models,fallback);
  assert.equal(balanced.configuration.versions.study,study.version);
  for (const bo of [3,5]) for(let i=0;i<8;i++) for(let j=0;j<8;j++){
    const average=active.models.reduce((sum,model)=>sum+model.probabilities[bo][i][j],0)/5;
    assert.ok(Math.abs(balanced.probabilities[bo][i][j]-average)<1e-12);
  }
  assert.equal((await save()).status,200);
  assert.deepEqual((await read(path)).settings,saved.settings);
  assert.deepEqual(customModel(e,[...e.models,study],m.configuration),m);
});
