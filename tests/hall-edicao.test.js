import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { examples } from '../encerramento/ensaio.mjs';
import { officialEditions, previewEdition } from '../scripts/hall-edicao.js';
import { stageHall } from '../scripts/hall-preparar.js';
import { singaporePlayoffs } from '../server/playoff-release.js';

const [shared,single] = await examples();
const sign=data=>({data,sha256:createHash('sha256').update(JSON.stringify(data)).digest('hex')});
const receipt=snapshot=>({snapshot,acceptance:{sha256:snapshot.sha256,status:'definitivo',acceptedAt:'2026-12-14T13:00:00Z',
  officialResults:true,noDisputes:true,standings:true,restoration:true,linksDesktop:true,linksMobile:true}});

test('SUG-07/08 · apuração preserva todos os empatados, edição anterior e as 15 ligações',()=>{
  const a=previewEdition(shared),b=previewEdition(single);
  assert.deepEqual(a.rows.filter(p=>p.place===1).map(p=>p.nick).sort(),['Alfa','Beta']);
  assert.deepEqual(b.rows.filter(p=>p.place===1).map(p=>p.nick),['Alfa']);
  assert.equal(b.rows.find(p=>p.nick==='Beta').points,44);
  assert.equal(a.team.name,'MOUZ');
  assert(a.rows.some(p=>p.cards.includes(null)));
  assert(a.rows.some(p=>p.cards.some(c=>c?.points===0)));
  for(const [i,row] of a.rows.entries()) {
    assert.deepEqual(row.cards.map(c=>c?.link),shared.data.participants[i].phases.map(p=>p?.link));
  }
  assert.equal(a.rows.flatMap(p=>p.cards.filter(Boolean)).length,15);
  assert.doesNotMatch(JSON.stringify(b),/settings|participant_id|submitted|picks|evidence|Demonstração privada|review|edit_hash/);
});
test('PL-13 · a demonstração, a modificação do arquivo e a sequência incompleta não ativam o Hall',async()=>{
  assert.throws(()=>officialEditions([]));
  await assert.rejects(stageHall([receipt(shared)]));
  const altered=structuredClone(shared);altered.data.participants[0].points=0;
  assert.throws(()=>previewEdition(altered),/modificado/);
  const partial=structuredClone(shared.data);
  partial.phases[3].games.at(-1).awaitingOfficial=true;
  assert.throws(()=>previewEdition(sign(partial)),/pendente/);
});

test('PL-13 · após aceite simulado, só a projeção pública sai na candidata',async t=>{
  t.mock.method(Date,'now',()=>Date.parse('2026-12-15T00:00:00Z'));
  // Synthetic exporter contract, not evidence of the official results.
  const source=structuredClone(shared.data);
  source.status='provisório';source.review={};
  const po=source.phases[3];
  const ids=new Map(po.quarters.flat().map((k,i)=>[k,singaporePlayoffs.quarters.flat()[i]]));
  po.edition=singaporePlayoffs.editionVersion;
  po.quarters=singaporePlayoffs.quarters;po.teams=po.quarters.flat();
  for(const game of po.games){game.a=ids.get(game.a);game.b=ids.get(game.b);}
  const entry=receipt(sign(source));
  assert.throws(()=>officialEditions([{snapshot:entry.snapshot}]),/conferência/);
  for(const k of Object.keys(entry.acceptance)) {
    const missing=structuredClone(entry);
    delete missing.acceptance[k];
    assert.throws(()=>officialEditions([missing]));
  }
  const early=sign({...source,checkedAt:'2026-12-11T12:00:00Z'});
  assert.throws(()=>officialEditions([receipt(early)]),/período/);
  const files=await stageHall([entry]);
  assert.equal(files.size,5);
  assert.match(files.get('ranking.html'),/hall\/ativar\.js/);
  assert.doesNotMatch(files.get('hall/ativar.js'),/settings|review|sha256|picks|evidence|arquivo-major|ensaio/i);
  const correction=sign({...source,checkedAt:'2026-12-14T12:30:00Z',revision:2,previous:entry.snapshot.sha256,correction:{reason:'Teste',evidence:'A'}});
  assert.equal(officialEditions([entry,receipt(correction)]).length,2);
  assert.throws(()=>officialEditions([receipt(correction)]));
  assert.throws(()=>officialEditions([entry,entry]));
});
