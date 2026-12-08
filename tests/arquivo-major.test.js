import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { archiveMajor, verifyArchive } from '../scripts/arquivo-major.js';
import { api, demonstration, rankings, replay } from '../scripts/arquivo-major-ensaio.js';
import { participantDirectory } from '../server/participants.js';

function setup(t) {
  const ctx = demonstration();
  t.after(() => ctx.db.sqlite.close());
  const read = rankings(ctx.db);
  return { ...ctx,read, build:(extra={}) => archiveMajor(ctx.db,ctx.phases,read,{...ctx.meta,...extra}) };
}

test('PL-13 · 107 séries, Geral, quatro classificações, 45/10, liderança conjunta, zero, ausência, bronze opcional e links',async t => {
  const { build,players } = setup(t);
  const snapshot = JSON.parse(JSON.stringify(await build()));
  const data = verifyArchive(snapshot);
  assert.equal(data.status,'ensaio');
  assert.deepEqual(data.phases.map(p => p.games.length),[33,33,33,8]);
  assert.deepEqual(new Set(data.winners.general),new Set(players.slice(0,2)));
  const [a,b,c,d,e] = players.map(id => data.participants.find(row => row.player === id));
  assert.deepEqual([a.points,b.points,a.challenges,b.challenges,a.place,b.place],[45,45,10,10,1,1]);
  assert.equal(b.phases[3].revision,2);
  assert.deepEqual([c.points,d.points,c.challenges,d.challenges,c.place,d.place],[0,0,3,1,4,5]);
  assert.equal(d.phases[0].points,0);
  assert.equal(d.phases[1],null);
  assert.equal(e.phases[3].settings.picks.bronze,null);
  assert.equal(e.phases[3].points,14);
  assert.equal(e.phases[3].evidence.at(-1).points,0);
  assert.doesNotMatch(JSON.stringify(snapshot),/edit_hash|recovery_hash|editHash|recoveryHash|X-Card-Key/);
  assert.equal(await replay(snapshot),15);
  snapshot.data.participants[0].points--;
  assert.throws(() => verifyArchive(snapshot),/modificado/);
});

test('PL-13 · versão corrigida preserva original e encadeia hashes, sem depender de expectativa de pontos',async t => {
  const { db,build,players,meta } = setup(t);
  const first = await build();
  const id = first.data.participants.find(p => p.player === players[1]).phases[3].id;
  db.sqlite.prepare("UPDATE cards SET settings=json_set(settings,'$.picks.bronze',NULL),revision=revision+1 WHERE id=?").run(id);
  const next = { previous:first, checkedAt:new Date(Date.parse(meta.checkedAt)+60000).toISOString() };
  await assert.rejects(build(next),/não documentada/);
  const second = await build({...next,correction:{reason:'Ensaio de revisão omitida',evidence:'CASO-DEMO-2'}});
  assert.deepEqual(second.data.winners.general,[players[0]]);
  assert.equal(second.data.participants[1].points,44);
  assert.equal(second.data.participants[1].phases[3].revision,3);
  assert.equal(second.data.previous,first.sha256);
  assert.equal(second.data.revision,2);
  assert.equal(verifyArchive(first).winners.general.length,2);
});

test('PL-13 · série sob revisão, placar inválido, divergência do Geral e de fase impedem conclusão',async t => {
  const { db,phases,meta,read,build } = setup(t);
  const final = phases[3].games.at(-1);
  final.awaitingOfficial = true;
  const pending = await build();
  assert.equal(pending.data.status,'provisório');
  assert.deepEqual(pending.data.winners,{});
  delete final.awaitingOfficial;
  final.series = [1,2];
  await assert.rejects(build(),/Placar/);
  final.series = [1,3];
  for (const target of [undefined,phases[1].id]) {
    const tampered = async stage => {
      const rows = await read(stage);
      if (stage === target) rows[0].hits--;
      return rows;
    };
    await assert.rejects(archiveMajor(db,phases,tampered,meta),/Divergência/);
  }
  const model = phases[3].models[0];
  const cutoff = model.cutoff;
  model.cutoff = phases[3].closesAt;
  await assert.rejects(build(),/Modelo/);
  model.cutoff = cutoff;
  await assert.rejects(build({checkedAt:new Date(phases[3].closesAt-1).toISOString()}),/Prazo/);
  db.sqlite.prepare('UPDATE cards SET submitted=? WHERE stage=?').run(phases[3].closesAt/1000,phases[3].id);
  await assert.rejects(build(),/prazo/);
  phases[3].models[0].version = 'outra';
  await assert.rejects(build(),/Modelo/);
});

// Deliberately test-only. No production command or correction route is exposed.
function rehearsedRebind(db,ticket,interrupt=false) {
  const sql = db.sqlite;
  assert.ok(sql.prepare('PRAGMA database_list').all().every(r => !r.file));
  assert.ok(ticket.author && ticket.approval && ticket.reason && ticket.caseId && ticket.proof &&
    ticket.from !== ticket.to && ticket.demonstration === true,'Autoria ou autorização ausente');
  sql.exec('BEGIN IMMEDIATE');
  try {
    const current = () => sql.prepare('SELECT * FROM cards WHERE id=? AND removed_at IS NULL').get(ticket.id);
    const before = current();
    assert.ok(before && before.participant_id === ticket.from && before.revision === ticket.revision &&
      before.stage === ticket.stage,'Registro alterado');
    assert.ok(sql.prepare('SELECT 1 FROM cards WHERE coalesce(participant_id,id)=? AND removed_at IS NULL').get(ticket.to),
      'Participação desconhecida');
    // Check both the physical unique index (including removed cards) and legacy coalesced identities.
    assert.ok(!sql.prepare('SELECT 1 FROM cards WHERE stage=? AND coalesce(participant_id,id)=?').get(ticket.stage,ticket.to),
      'Colisão de fase');
    const update = sql.prepare('UPDATE cards SET participant_id=? WHERE id=? AND stage=? AND revision=? AND participant_id=? AND removed_at IS NULL');
    assert.equal(update.run(ticket.to,ticket.id,ticket.stage,ticket.revision,ticket.from).changes,1);
    assert.deepEqual({...current()},{...before,participant_id:ticket.to});
    if (interrupt) throw Error('Falha simulada');
    sql.prepare('INSERT INTO demo_audit VALUES(?,?)').run(ticket.caseId,JSON.stringify(ticket));
    sql.exec('COMMIT');
  } catch(error) {
    sql.exec('ROLLBACK');
    throw error;
  }
}

test('PL-12 · vínculo equivocado, colisão, revisão concorrente, falha e reversão sem trocar cartão ou autoria',async t => {
  const { db,phases,players,build } = setup(t);
  const stage = phases[3].id;
  const sql = db.sqlite;
  sql.exec('CREATE TEMP TABLE demo_audit (id TEXT PRIMARY KEY, ticket TEXT NOT NULL)');
  const [wrong,occupied,correct] = players;
  const id = sql.prepare('SELECT id FROM cards WHERE participant_id=? AND stage=?').get(wrong,stage).id;
  const path = '/api/cards/'+id+'?stage='+stage;
  const detail = await api(db,path);
  const before = await build();
  const cases = () => sql.prepare('SELECT * FROM demo_audit ORDER BY rowid').all().map(row => JSON.parse(row.ticket));
  const all = () => sql.prepare('SELECT * FROM cards ORDER BY id').all();
  const original = all();
  const unrelated = randomUUID();
  const change = { id,stage,from:wrong,to:correct,revision:detail.revision,caseId:'CASO-DEMO-01',
    author:'responsável fictício',approval:'autorização de ensaio',proof:'evidência privada simulada',
    reason:'vínculo de demonstração incorreto',demonstration:true };
  assert.throws(() => rehearsedRebind(db,{...change,approval:''}),/Autoria/);
  assert.throws(() => rehearsedRebind(db,{...change,to:occupied}),/Colisão/);
  assert.throws(() => rehearsedRebind(db,{...change,to:unrelated}),/desconhecida/);
  assert.throws(() => rehearsedRebind(db,{...change,revision:2}),/alterado/);
  assert.throws(() => rehearsedRebind(db,change,true),/simulada/);
  assert.deepEqual(cases(),[]);
  assert.deepEqual(all(),original);
  rehearsedRebind(db,change);
  assert.deepEqual(cases(),[change]);
  assert.deepEqual(await api(db,path),detail);
  const directory = (await participantDirectory(db,stage)).participants;
  assert.equal(directory.find(p => p.id === correct).cardId,id);
  assert.equal(directory.find(p => p.id === wrong).cardId,null);
  const edited = await build();
  const locate = (s,p) => s.data.participants.find(row => row.player === p);
  assert.equal(locate(edited,correct).phases[3].link,locate(before,wrong).phases[3].link);
  assert.equal(locate(edited,correct).points,15);
  assert.equal(locate(edited,wrong).points,30);
  const undo = {...change,caseId:'CASO-DEMO-02',from:correct,to:wrong,reason:'retorno do CASO-DEMO-01'};
  rehearsedRebind(db,undo);
  assert.deepEqual(cases(),[change,undo]);
  assert.deepEqual(all(),original);
  assert.deepEqual(await build(),before);
});
