import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDb } from '../scripts/local-db.js';
import { cardsApi } from '../server/api.js';
import { findStage, stageCatalog, stageThreeEdition as edition } from '../server/stages.js';
import { availableGames } from '../dist/js/swiss.js';
import { defaults, newDraft } from '../dist/js/state.js';
import { makeMatrix } from '../dist/js/models.js';
import { futureAgendaConfig } from '../server/future-agenda.js';

const id = 'sg26-s3-v1';
const closesAt = Date.parse('2026-12-01T23:00:00-04:00');
const all = Array(33).fill(0);
const testNick = 'Ensaio S3';
const offline = async () => new Response(null, { status: 503 });

test('the frozen PGL draw, named models and submission window agree across detail, edition and cards', async () => {
  const db = openDb(), cardId = randomUUID(), receipt = randomUUID();
  let now = closesAt - 60000;
  db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
  const api = (path, options) => cardsApi(new Request('https://local.test' + path, options), db, now, offline);
  const cards = '/api/cards?stage=' + id;
  const write = (path, method, body) => api(path, { method, headers: {
    'content-type': 'application/json', 'X-Card-Key': receipt
  }, body: JSON.stringify(body) });
  try {
    const info = await (await api('/api/stage?stage=' + id)).json();
    const data = await (await api('/data/edition-s3.json')).json();
    assert.equal(info.picksOpen, true);
    assert.equal(info.editionVersion, data.editionVersion);
    assert.equal(info.closesAt, closesAt);
    assert.equal(info.opensNotBefore, Date.parse('2026-12-01T10:00:00-04:00'));
    assert.equal(info.startsAt, closesAt + 3600000);
    const ids = data.teams.map(t => t.id);
    assert.deepEqual(ids, ['mouz','vitality','furia','aurora_gaming','spirit','betboom_team','falcons','legacy',
      'fut_esports','g2_esports','ninjas_in_pyjamas','1win','astralis','nemiga','100_thieves','natus_vincere']);
    assert.deepEqual(data.games.slice(0,8).map(g => [ids[g.a],ids[g.b]]), [
      ['falcons','100_thieves'],['betboom_team','nemiga'],['spirit','astralis'],['mouz','fut_esports'],
      ['vitality','g2_esports'],['legacy','natus_vincere'],['furia','ninjas_in_pyjamas'],['aurora_gaming','1win']
    ]);
    assert.equal(data.games.filter(g => g.bo === 3).length, 33);
    const draft = newDraft(id, data.teams, data.modelStatus);
    draft.card = Array.from({ length:10 }, (_, i) => i);
    assert.equal(draft.weights.study, 0);
    for (const key of ['vrs', 'hltv', 'elo', 'neutral', 'custom']) {
      assert.equal(data.modelStatus[key], 'ready');
      const matrix = makeMatrix(data.teams, key, draft)[3];
      assert(matrix.every((row, i) => row.every((p, j) =>
        Number.isFinite(p) && p > 0 && p < 1 && Math.abs(1 - p - matrix[j][i]) < 1e-10)));
    }
    assert.equal(data.modelStatus.study, 'pending');
    assert.equal((await write(cards,'POST',{id:cardId, nick:testNick, state:{...draft,model:'study'}})).status,409);
    assert.equal((await write(cards,'POST',{id:cardId,nick:testNick,participantId:null,state:draft})).status,201);
    const cardPath = '/api/cards/' + cardId + '?stage=' + id;
    const stored = await (await api(cardPath)).json();
    assert.equal(stored.settings.editionVersion, data.editionVersion);
    assert.equal(stored.revision, 1);
    const revised = {...defaults([15, ...draft.card.slice(1)], id), model:'neutral'};
    assert.equal((await write(cardPath,'PUT',{nick:testNick,revision:1,state:revised})).status,200);
    assert.deepEqual((await (await api(cardPath)).json()).settings.card, revised.card);
    now = closesAt;
    assert.equal((await (await api('/api/stage?stage=' + id)).json()).picksOpen,false);
    assert.equal((await write(cardPath,'PUT',{nick:testNick,revision:2,state:draft})).status,409);
    assert.equal((await write(cards,'POST',{id:randomUUID(),nick:'Atrasado',state:draft})).status,409);
    assert.equal((await (await api(cardPath)).json()).revision,2);
    assert.equal(db.sqlite.prepare("SELECT count(*) AS total FROM cards WHERE stage<>?").get(id).total,0);
  } finally { db.sqlite.close(); }
});

test('an unseeded S3 preview cannot leak encounter-order IDs or short locks into active results', async () => {
  const db = openDb(), now = closesAt - 20000;
  try {
    const old = JSON.stringify({games: [{ a: 0, b: 1, round: 1 }], checked: now, teams:[{id:'falcons'}, {id:'100_thieves'}]});
    db.sqlite.prepare('INSERT INTO stage_results(stage,locks,checked,attempted,schedule) VALUES(?,?,?,?,?)')
      .run(id,'[]',now,now,old);
    const results = await findStage(id).readResults(db,now,offline,true);
    assert.deepEqual(results.locks, Array(33).fill(-1));
    assert.deepEqual(results.schedule.map(g => [g.a,g.b]), edition.games.map(g => [g.a,g.b]));
    assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM stage_results').get().n,1);
  } finally { db.sqlite.close(); }
});

test('official Stage 3 results settle all five rounds as MD3 using PGL aliases', async () => {
  const db = openDb();
  const schedule = futureAgendaConfig(id).rows;
  const aliases = { betboom_team:'bb_team', nemiga:'nemiga_gaming', '1win':'the_one' };
  const key = index => aliases[edition.teams[index].id] ?? edition.teams[index].id;
  const snapshot = availableGames(all,id).flat().map((game,i) => ({
    ...schedule[i], leftTeamKey:key(game.a), rightTeamKey:key(game.b), status:'end',
    leftScore:2, rightScore:0, maps:[]
  }));
  const fetcher = async url => url === edition.sources.schedule ? Response.json(snapshot) : offline();
  try {
    // End labels in the schedule cannot close an active Swiss phase before official locks settle.
    const pending = [...all];
    pending[32] = -1;
    const row = { stage: id, locks: JSON.stringify(pending), schedule: JSON.stringify({games:snapshot}) };
    const catalog = stageCatalog(Date.parse('2026-12-07T00:00:00Z'), [row]);
    assert.equal(catalog.stages.find(s => s.id === id).completed,false);
    const result = await findStage(id).readResults(db,Date.parse('2026-12-07T00:00:00Z'),fetcher,true);
    assert.deepEqual(result.locks,all);
    assert.equal(result.schedule.filter(g => g.status === 'end').length,33);
  } finally { db.sqlite.close(); }
});
