// Run after scripts/build.js. Offline, no real cards or release environment.
import worker from '../../dist/server/index.js';
import {openDb} from '../../scripts/local-db.js';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {parseFutureAgenda} from '../../server/future-agenda.js';
import {singaporePlayoffs as draw} from '../../server/playoff-release.js';
const db=openDb(), pending=[];
const fetchBefore=globalThis.fetch;
globalThis.fetch=async()=>new Response(null,{status:503});
const load=path=>worker.fetch(new Request('https://example.invalid'+path),{DB:db},{waitUntil:job=>pending.push(job)});
try {
  for(const path of ['/','/partidas','/modelos','/ranking','/cartoes','/regulamento.html',
     '/playoff-axis.css','/js/playoff-axis.js','/assets/singapore-trophy-mark.svg']){
    const r=await load(path);
    assert.equal(r.status,200);
    if(/\.(css|js|svg)$/.test(path))assert(Buffer.from(await r.arrayBuffer()).equals(read('dist'+path)));
  }
  const catalog=await (await load('/api/stages')).json();
  while(pending.length)await Promise.all(pending.splice(0));
  assert.equal(catalog.stages.find(s=>s.id==='sg26-playoffs').picksOpen,false);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM stage_editions WHERE stage=?').get('sg26-playoffs').n,0);
  const {games,teams}=parseFutureAgenda('sg26-playoffs',JSON.parse(read(process.argv[2]||'preview/playoffs/fontes/pgl.json')));
  assert.deepEqual(games.map(g=>g.bo),[3,3,3,3,3,3,3,5]);
  assert.deepEqual(games.slice(0,4).map(g=>[teams[g.a].id,teams[g.b].id]),draw.quarters);
  assert.equal(Math.min(...games.map(g=>g.at))-3600000,Date.parse('2026-12-10T04:00:00-04:00'));
  console.log('Worker local, ativos, bloqueio sem comprovante e oito posições da PGL conferidos.');
} finally {
  await Promise.allSettled(pending);
  globalThis.fetch=fetchBefore;
  db.sqlite.close();
}
