// Run with node scripts/rehearse-playoff-rollback.mjs. Uses synthetic records only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import path from 'node:path';
import { backup } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cardsApi as candidateApi } from '../server/api.js';
import { openDb as openCandidate } from './local-db.js';
import { defaults } from '../dist/js/state.js';
import { majorPhases } from '../dist/js/major-phases.js';
import { installReviewedPlayoffs, PLAYOFF_ID } from '../server/playoff-edition.js';
import { rehearsal } from '../tests/fixtures/stage2.js';
import { playoffFixture } from '../tests/fixtures/playoff-edition.js';

// Published D1 General standings and Swiss API. Load the actual source, including its local migrations.
const release = 'dbc422970dfeb2d8f494c0695c932c57acb59fe3';
const repo = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const temp = mkdtempSync(path.join(repo, '.rehearsal-playoff-'));
const activeFile = path.join(temp,'active.sqlite');
const earlyFile = path.join(temp,'before-new-submissions.sqlite');
const freshFile = path.join(temp,'after-new-submissions.sqlite');
const [s1,s2,s3] = majorPhases.map(p => p.id);
const rows = [];
const offline = async () => new Response(null,{status:503});
let db, api, now;

function open(openDatabase, version, filename = activeFile) {
  db?.sqlite.close();
  db = openDatabase(filename);
  db.sqlite.function('unixepoch', () => Math.floor(now/1000));
  api = version;
}

async function call(route, method = 'GET', payload, key) {
  const req = new Request('https://rehearsal.invalid' + route, { method,
    headers: { 'Content-Type':'application/json', ...(key && {'X-Card-Key':key}) },
    ...(payload && { body:JSON.stringify(payload) }) });
  const response = await api(req, db, now, offline);
  return { status:response.status, body:await response.json() };
}

async function receipt(record, key = record.key) {
  return call('/api/cards/' + record.id + '?stage=' + record.stage, 'GET', null, key);
}

async function insert(stage, state, firstCard) {
  const entry = { stage, id:randomUUID(), key:randomUUID(),
    nick:firstCard?.nick ?? 'Ensaio ' + (rows.length + 1), participantId:firstCard?.id ?? null, state };
  const reply = await call('/api/cards?stage=' + stage,'POST',{
    id:entry.id,nick:entry.nick,participantId:entry.participantId,state
  },entry.key);
  assert.equal(reply.status,201); assert.equal(reply.body.id,entry.id);
  entry.revision = 1;
  rows.push(entry);
  return entry;
}

async function edit(entry, state) {
  const reply = await call('/api/cards/' + entry.id + '?stage=' + entry.stage,'PUT',{
    revision:entry.revision,nick:entry.nick,state
  },entry.key);
  assert.equal(reply.status,200);
  entry.revision++; entry.state=state;
  assert.equal(reply.body.revision,entry.revision);
}

async function verifyReceipts(entries) {
  for (const entry of entries) {
    const reply = await receipt(entry);
    assert.equal(reply.status,200); assert.equal(reply.body.owner,true);
    assert.equal(reply.body.id,entry.id); assert.equal(reply.body.revision,entry.revision);
    assert.equal(reply.body.nick,entry.nick); assert.equal(reply.body.settings.stage,entry.stage);
    if (entry.stage === PLAYOFF_ID) {
      assert.deepEqual(reply.body.settings.picks,entry.state.picks);
      assert.equal(reply.body.settings.rulesVersion,'D1');
      assert.equal(reply.body.settings.editionVersion,entry.state.editionVersion);
    } else {
      assert.deepEqual(reply.body.settings.card,entry.state.card);
    }
    assert.equal((await receipt(entry,randomUUID())).body.owner,false);
    const stored = db.sqlite.prepare('SELECT coalesce(participant_id,id) AS person FROM cards WHERE id=?').get(entry.id);
    assert.equal(stored.person,entry.participantId ?? entry.id);
  }
}

// Compare all columns including the ownership hashes, without printing rows or hashes.
function fingerprint() {
  const digest = createHash('sha256');
  for (const [table,order] of [['participants','id'],['cards','id'],['personal_models','id'],
    ['stage_results','stage'],['stage_editions','stage']]) {
    digest.update(table).update(JSON.stringify(db.sqlite.prepare('SELECT * FROM ' + table + ' ORDER BY ' + order).all()));
  }
  return digest.digest('hex');
}
const ten = offset => Array.from({length:10}, (_,i) => (i + offset) % 16);

try {
  const old = path.join(temp,'v60'), archived = path.join(temp,'source.tar');
  mkdirSync(old);
  execFileSync('git',['archive','--format=tar','-o',archived,release,'--','server','dist/js','dist/data','package.json',
    'scripts/local-db.js','drizzle','research/stage2-form-checkpoint.json','research/stage2-hltv-2026-11-23.json'],{cwd:repo});
  execFileSync('tar',['-xf',archived,'-C',old]);
  const oldModule = relative => import(pathToFileURL(path.join(old, relative)).href);
  const [{cardsApi:v60},{openDb:openV60}] = await Promise.all([oldModule('server/api.js'),oldModule('scripts/local-db.js')]);

  open(openV60,v60);
  const edition2 = { ...rehearsal().edition, revision:1,
    modelStatus:{ neutral:'ready', vrs:'ready', hltv:'ready', elo:'ready', study:'pending', custom:'ready' } };
  const s2Approved = Date.parse(edition2.cutoff);
  db.sqlite.prepare('INSERT INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)')
    .run(s2,s2Approved,s2Approved,JSON.stringify(edition2));
  now = Date.parse('2026-11-23T22:00:00-04:00');
  const participant = await insert(s1,defaults(ten(0),s1));
  now = Date.parse('2026-11-27T21:00:00-04:00');
  await insert(s2,defaults(ten(1),s2),participant);
  now = Date.parse('2026-12-01T21:00:00-04:00');
  await insert(s3,defaults(ten(2),s3),participant);
  const before = fingerprint();
  await backup(db.sqlite,earlyFile);

  const lateSwiss = await insert(s3,defaults(ten(3),s3));
  await edit(lateSwiss,defaults(ten(4),s3));
  const model = await call('/api/models?stage=' + s3,'POST',{
    id:randomUUID(), nick:lateSwiss.nick, settings:lateSwiss.state
  });
  assert.equal(model.status,200);

  open(openCandidate,candidateApi);
  const { inputs, edition, picks } = playoffFixture();
  now = edition.closesAt - 60000;
  for (const stage of [s1,s2,s3]) {
    db.sqlite.prepare('INSERT INTO stage_results(stage,locks,checked,attempted) VALUES(?,?,?,?)')
      .run(stage,JSON.stringify(inputs.stage3Locks),now,now);
  }
  await installReviewedPlayoffs(db,inputs);
  const playoff = await insert(PLAYOFF_ID,{stage:PLAYOFF_ID,picks:{...picks,bronze:null},model:'manual',
    rulesVersion:'D1',acceptedRulesVersion:'D1',editionVersion:edition.editionVersion},participant);
  await edit(playoff,{...playoff.state,picks});
  const after = fingerprint();
  assert.notEqual(after,before);
  await backup(db.sqlite,freshFile);

  // Roll back only the running application. Reopen the same live DB with v60, with no restored snapshot.
  open(openV60,v60);
  assert.equal(fingerprint(),after);
  await verifyReceipts(rows.filter(entry => entry.stage !== PLAYOFF_ID));
  assert.equal((await receipt(playoff)).status,409); // v60 can preview the fixture but cannot receive playoff cards.
  assert.equal(db.sqlite.prepare('SELECT revision FROM cards WHERE id=?').get(playoff.id).revision,2);
  assert.equal((await call('/api/models/'+model.body.id+'?stage='+s3)).body.nick,lateSwiss.nick);
  assert.equal(fingerprint(),after);

  open(openCandidate,candidateApi);
  await verifyReceipts(rows);
  assert.equal(fingerprint(),after);

  // Independently restore both snapshots to throwaway databases. Never overwrite the still-valid live DB.
  for (const [snapshot,expected,count] of [[earlyFile,before,3],[freshFile,after,5]]) {
    const restored = path.join(temp,'restored-' + path.basename(snapshot));
    copyFileSync(snapshot,restored);
    open(openCandidate,candidateApi,restored);
    assert.equal(db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.equal(fingerprint(),expected);
    assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM cards').get().n,count);
    await verifyReceipts(rows.slice(0,count));
    if (count === 3) {
      assert.equal((await receipt(lateSwiss)).status,404);
      assert.equal(db.sqlite.prepare('SELECT id FROM cards WHERE id=?').get(playoff.id),undefined);
    } else {
      assert.equal((await call('/api/models/'+model.body.id+'?stage='+s3)).body.nick,lateSwiss.nick);
      now=edition.closesAt;
      assert.equal((await call('/api/cards/' + playoff.id + '?stage=' + PLAYOFF_ID,'DELETE',{revision:2},playoff.key)).status,409);
      assert.equal(fingerprint(),after);
    }
  }
  console.log('Ensaio aprovado: v60 → playoffs → v60 → playoffs no mesmo banco. A cópia inicial contém 3 cartões; a atualizada recupera os 5, as 2 revisões posteriores, os vínculos, a autoria e o modelo suíço.');
} finally {
  db?.sqlite.close();
  const resolved = realpathSync(temp);
  assert.equal(path.dirname(resolved),repo);
  assert(path.basename(resolved).startsWith('.rehearsal-playoff-'));
  rmSync(resolved,{recursive:true,force:true});
}
