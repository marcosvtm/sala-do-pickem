import test from 'node:test';
import assert from 'node:assert/strict';
import { api, demonstration } from '../scripts/arquivo-major-ensaio.js';
import { cardsApi } from '../server/api.js';

const base = '/api/ranking/geral';
test('007 · estados pontuáveis, sem palpite, ausência, revisão e projeção pública mínima',async t=>{
  const {db}=demonstration();
  t.after(()=>db.sqlite.close());
  const {rows}=await api(db,base);
  for (const player of rows) {
    const cards=Object.values(player.phases);
    const path=base+'?miniaturas='+cards.map(c=>c.id).join(',');
    const mini=await api(db,path);
    assert.equal(mini.length,cards.length);
    for(const entry of mini){
      const c=player.phases[entry.stage];
      assert.deepEqual(Object.keys(entry).sort(),['badges','id','revision','stage']);
      assert.equal(entry.id,c.id);
      assert.equal(entry.revision,c.revision);
      assert.equal(entry.badges.length,entry.stage==='sg26-playoffs'?8:10);
      assert.equal(c.marks.length,entry.badges.length);
      assert.equal(c.marks.filter(m=>m==='hit').length,c.hits);
      for(const [i,badge] of entry.badges.entries()){
        if(c.marks[i]==='unpicked'){assert.equal(i,7);assert.equal(badge,null);}
        else assert(badge?.length===2 && badge.every(x=>typeof x==='string'&&x.length));
      }
    }
  }
  const winner=rows[0].phases['sg26-playoffs'];
  const url=base+'?miniaturas='+winner.id;
  db.sqlite.prepare('UPDATE cards SET revision=revision+1 WHERE id=?').run(winner.id);
  assert.equal((await api(db,url))[0].revision,winner.revision+1);
  db.sqlite.prepare('UPDATE cards SET removed_at=1 WHERE id=?').run(winner.id);
  assert.deepEqual(await api(db,url),[]);
});
test('007 · somente até quatro IDs válidos e distintos por consulta',async t=>{
  const {db,players}=demonstration();
  t.after(()=>db.sqlite.close());
  for(const text of ['', 'inválido', [players[0],players[0]].join(','),players.join(',')]){
    const r=await cardsApi(new Request('https://offline.invalid'+base+'?miniaturas='+encodeURIComponent(text)),db,
      Date.parse('2026-12-14T12:00:00Z'),async()=>new Response(null,{status:503}));
    assert.equal(r.status,400);
  }
});
