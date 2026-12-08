// Synthetic only. Does not accept a database argument, network access or production bindings.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { openDb } from './local-db.js';
import { archiveMajor, verifyArchive } from './arquivo-major.js';
import { cardsApi } from '../server/api.js';
import { playoffFixture, storeFixture } from '../tests/fixtures/playoff-edition.js';
import { rehearsal } from '../tests/fixtures/stage2.js';
import { parseFutureAgenda } from '../server/future-agenda.js';
import { playoffCardSettings } from '../server/playoff-cards.js';
import { findStage, packagedStageTwo, withPublishedStudy } from '../server/stages.js';
import { majorPhases } from '../dist/js/major-phases.js';
import { progress } from '../dist/js/progress.js';
import { defaults } from '../dist/js/state.js';
import stageOne from '../dist/data/stage.json' with { type:'json' };

const now = Date.parse('2026-12-14T12:00:00Z'); // scenario clock, never an observation
const offline = async () => new Response(null,{status:503});
const [s1,s2,s3,po] = majorPhases;
const entrySql = 'INSERT INTO cards(id,stage,nick,nick_key,submitted,settings,participant_id,revision) VALUES(?,?,?,?,?,?,?,?)';

export function demonstration() {
  const db = openDb();
  db.sqlite.function('unixepoch',()=>Math.floor(now/1000));
  const { inputs,edition,picks } = playoffFixture();
  edition.neutral = true;
  storeFixture(db,edition);
  const second = packagedStageTwo ?? {...rehearsal().edition,modelStatus:{}};
  db.sqlite.prepare('INSERT INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)').run(s2.id,now,now,JSON.stringify(second));
  const phases = [];
  const names = ['Alfa','Beta','Gama','Delta','Épsilon'];
  const players = names.map(() => randomUUID());
  const stamp = now;
  const store = db.sqlite.prepare('INSERT INTO stage_results(stage,locks,checked,attempted,schedule) VALUES(?,?,?,?,?)');
  function insert(i,stage,settings,close,revision=1) {
    const cardId = stage === s1.id ? players[i] : randomUUID();
    db.sqlite.prepare(entrySql).run(cardId,stage,names[i],names[i].toLowerCase(),close/1000-60,
      settings,stage === s1.id ? null : players[i],revision);
  }
  for (const {id} of [s1,s2,s3]) {
    const stage = findStage(id,withPublishedStudy(second));
    const locks = Array(33).fill(0);
    store.run(id,JSON.stringify(locks),stamp,stamp,null);
    const { teams,finished } = progress(locks,id);
    const order = teams.map((_,i) => i);
    const hits = [
      ...order.filter(i => teams[i].wins === 3 && !teams[i].losses),
      ...order.filter(i => teams[i].wins === 3 && teams[i].losses > 0),
      ...order.filter(i => teams[i].losses === 3 && !teams[i].wins),
    ];
    const zero = [...hits.slice(2,4),...order.filter(i => !hits.includes(i)),...hits.slice(0,2)];
    phases.push({ id,edition:stage.editionVersion ?? id,teams:(stage.teams ?? stageOne.teams).map(t => t.id ?? t.logo.split('.')[0]),
      closesAt:stage.closesAt,source:'Ensaio suíço',games:finished.map(g => ({...g,status:'end'})),
      models:[{id:'neutral',version:null,cutoff:null}] });
    for (const i of [0,1,2,3,4]) {
      if ((i === 3 && id !== s1.id) || (i === 4 && id === s3.id)) continue;
      insert(i,id,JSON.stringify(defaults(i >= 2 ? zero : hits,id)),stage.closesAt);
    }
  }
  const agenda = parseFutureAgenda(po.id,inputs.pglRows);
  const index = id => agenda.teams.findIndex(team => team.id === id);
  const games = [];
  function mark(i,position,a,b,series) {
    Object.assign(agenda.games[i],{status:'end',a:index(a),b:index(b),series});
    games.push({position,a,b,series,bo:position === 'final' ? 5 : 3,status:'end'});
  }
  edition.quarters.forEach(([a,b],i) => mark(i,'q'+(i+1),a,b,[2,1]));
  mark(4,'s1',picks.q1,picks.q2,[2,0]); mark(5,'s2',picks.q3,picks.q4,[2,1]);
  mark(6,'bronze',picks.q4,picks.q2,[2,0]); mark(7,'final',picks.s2,picks.s1,[1,3]);
  store.run(po.id,'[]',stamp,stamp,JSON.stringify({...agenda,checked:stamp}));
  phases.push({ id:po.id,source:'Ensaio de chave',edition:edition.editionVersion,teams:edition.quarters.flat(),
    quarters:edition.quarters,closesAt:edition.closesAt,opensAt:edition.opensNotBefore,games,
    models:[{id:'neutral',version:'neutral.v1',cutoff:edition.verifiedAt}] });
  for (const i of [0,1,4]) {
    const { settings } = playoffCardSettings(edition,{stage:po.id,rulesVersion:'D1',acceptedRulesVersion:'D1',
      editionVersion:edition.editionVersion,model:'neutral',modelVersion:'neutral.v1',
      picks:i === 4 ? {...picks,bronze:null} : picks });
    assert.ok(settings);
    insert(i,po.id,settings,edition.closesAt,i === 1 ? 2 : 1);
  }
  const meta = { checkedAt:new Date(now).toISOString(),regulation:inputs.regulation,review:{demonstration:true} };
  return { db,phases,meta,players };
}

export async function api(db,path) {
  const response = await cardsApi(new Request('https://offline.invalid'+path),db,now,offline);
  assert.equal(response.status,200,path);
  return response.json();
}
export function rankings(db) {
  return async stage => {
    const rows = [];
    for (let page=0; ; page++) {
      const r = await api(db,(stage ? '/api/ranking?stage='+stage+'&' : '/api/ranking/geral?')+'page='+page);
      if (!stage) assert.equal(r.ruleVersion,'D1');
      assert.equal(r.page,page);
      rows.push(...r.rows);
      if (!r.hasMore) return rows;
      assert.ok(r.rows.length);
    }
  };
}

export async function replay(snapshot) {
  const data = verifyArchive(snapshot);
  assert.equal(data.status,'ensaio');
  const {db:fixture} = demonstration();
  const restored = openDb();
  restored.sqlite.function('unixepoch',()=>Math.floor(now/1000));
  try {
    // Recreate the synthetic context independently from the archived public cards.
    for (const name of ['stage_editions','stage_results']) {
      for (const row of fixture.sqlite.prepare('SELECT * FROM '+name).all()) {
        const placeholders = Object.keys(row).map(() => '?').join(',');
        restored.sqlite.prepare('INSERT INTO '+name+' VALUES('+placeholders+')').run(...Object.values(row));
      }
    }
    let links = 0;
    for (const player of data.participants) for (const card of player.phases.filter(Boolean)) {
      restored.sqlite.prepare(entrySql).run(card.id,card.stage,card.nick,card.nick.toLowerCase(),card.submitted,
        JSON.stringify(card.settings),card.stage === s1.id ? null : player.player,card.revision);
      const link = new URL(card.link,'https://offline.invalid');
      const stage = majorPhases.find(p => p.key === link.searchParams.get('fase')).id;
      const detail = await api(restored,'/api/cards/'+link.hash.slice(1)+'?stage='+stage);
      for (const field of ['id','revision','nick','settings']) assert.deepEqual(detail[field],card[field]);
      const list = await api(restored,'/api/cards?stage='+stage+'&focus='+card.id);
      assert.equal(list.cards.find(c => c.id === card.id)?.submitted,card.submitted);
      if (card.legacyLink) {
        const legacy = new URL(card.legacyLink,'https://offline.invalid');
        assert.equal(legacy.pathname,'/cartoes');
        const original = await api(restored,'/api/cards/'+legacy.hash.slice(1));
        assert.deepEqual(original,detail);
      }
      links++;
    }
    const recomputed = await archiveMajor(restored,data.phases,rankings(restored),data);
    assert.deepEqual(recomputed.data.participants,data.participants);
    assert.deepEqual(recomputed.data.winners,data.winners);
    return links;
  } finally { restored.sqlite.close(); fixture.sqlite.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {db,phases,meta} = demonstration();
  try {
    const snapshot = await archiveMajor(db,phases,rankings(db),meta);
    const links = await replay(JSON.parse(JSON.stringify(snapshot)));
    if (process.argv.includes('--json')) console.log(JSON.stringify(snapshot,null,2));
    else console.log(JSON.stringify({ type:'ensaio sintético',verifiedAt:new Date().toISOString(),links,
      players:snapshot.data.participants.length,series:phases.map(p => p.games.length),sha256:snapshot.sha256 }));
  } finally { db.sqlite.close(); }
}
