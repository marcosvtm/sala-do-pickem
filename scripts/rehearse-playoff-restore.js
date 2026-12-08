// Only called on an in-memory recovery. Never installs or modifies a live edition.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cardsApi } from '../server/api.js';
import { applyPlayoffRelease, singaporePlayoffs } from '../server/playoff-release.js';
import { publicPlayoffEdition } from '../server/playoff-edition.js';

export async function rehearsePlayoffRestore(db, snapshot, checkpoint) {
  const { sqlite } = db;
  assert.equal(sqlite.prepare('PRAGMA database_list').get().file, '');
  const read = file => JSON.parse(readFileSync(new URL('../preview/playoffs/fontes/' + file, import.meta.url)));
  const feed = read('pgl.json');
  const fetcher = async () => Response.json(feed);
  const stage3Locks = read('s3.json');
  for (const phase of snapshot.phases) {
    assert.deepEqual(JSON.parse(checkpoint.results.find(r => r.stage === phase.id).locks), phase.locks);
  }
  const stage = 'sg26-playoffs';
  assert.deepEqual(JSON.parse(checkpoint.results.find(r=>r.stage===stage).locks), []);
  const closesAt = singaporePlayoffs.startsAt - 3600000;
  let now = closesAt - 60000;
  sqlite.function('unixepoch', () => Math.floor(now / 1000));
  const proof = {
    editionVersion: singaporePlayoffs.editionVersion, stage3Locks, approvedAt:now-1000, verifiedAt:now-2000,
    regulation:{version:'D1',url:'/regulamento.html',text:'Ensaio local',publishedAt:now-5000},
    notice:{version:'D1',closesAt,text:'Ensaio',channel:'Em memória',sentAt:now-4000,confirmedAt:now-3000,proofRef:'Simulação'}
  };
  const edition = publicPlayoffEdition(await applyPlayoffRelease(db, {
    PLAYOFF_RELEASE_JSON: JSON.stringify(proof), PLAYOFF_MODEL_JSON: JSON.stringify(checkpoint.study)
  },now,fetcher));
  assert.deepEqual(edition.quarters,singaporePlayoffs.quarters);
  assert.deepEqual(edition.models.at(-1), checkpoint.study);
  const api = (suffix,init) => cardsApi(new Request('https://restore.invalid/api/cards'+suffix+'?stage='+stage,init),db,now,fetcher);
  const old = sqlite.prepare('SELECT id,revision,settings FROM cards WHERE stage=? AND removed_at IS NULL').all(stage);
  assert.ok(old.length);
  async function compare(){
    for (const row of old) {
      const response = await api('/'+row.id);
      if (now < closesAt) {
        assert.equal(response.status,403);
        assert.equal((await response.json()).settings,undefined);
        continue;
      }
      assert.equal(response.status,200);
      const card = await response.json();
      assert.equal(card.id,row.id);
      assert.equal(card.revision,row.revision);
      assert.equal(JSON.stringify(card.settings),row.settings);
    }
  }
  await compare();
  const models = sqlite.prepare('SELECT stage,id FROM personal_models').all();
  for (const row of models) {
    const response = await cardsApi(new Request('https://restore.invalid/api/models/m-'+row.id+'?stage='+row.stage),db,now,fetcher);
    assert.equal(response.status,200);
    assert.equal((await response.json()).id,'m-'+row.id);
  }
  const model = edition.models[0];
  const fresh = {id:randomUUID(),nick:'Ensaio'+randomUUID().slice(0,6),participantId:null,
    state:{stage,model:model.id,modelVersion:model.version,picks:JSON.parse(old[0].settings).picks,
      editionVersion:edition.editionVersion,rulesVersion:'D1',acceptedRulesVersion:'D1'}};
  const key = randomUUID();
  const send = (data,token=key) => api('',{method:'POST',headers:{'Content-Type':'application/json','X-Card-Key':token},body:JSON.stringify(data)});
  now = closesAt-1;
  assert.equal((await send(fresh)).status,201);
  assert.equal((await send(fresh)).status,200);
  assert.equal((await send({...fresh,id:randomUUID()},randomUUID())).status,409);
  now = closesAt;
  assert.equal((await send({...fresh,nick:'TesteLimite',id:randomUUID()},randomUUID())).status,409);
  await compare();
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cards WHERE stage=? AND removed_at IS NULL').get(stage).n,old.length+1);
  return {links:old.length, modelLinks:models.length, beforeClose:201, retry:200, conflict:409, atClose:409, originalReceiptsIntact:true};
}
