import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cardsApi } from '../server/api.js';
import { homeFixture } from '../preview/playoffs/home-fixture.mjs';
import { storeFixture } from './fixtures/playoff-edition.js';
import { customModel, newMix } from '../dist/js/playoff-models.js';
import { defaults } from '../dist/js/state.js';

function fixture(t) {
  const {db,edition,picks,now} = homeFixture();
  t.after(()=>db.sqlite.close());
  const clock = {now,db:now};
  db.sqlite.function('unixepoch',()=>Math.floor(clock.db/1000));
  storeFixture(db,{...edition,neutral:true});
  const scope='?stage='+edition.id, key=randomUUID(), other=randomUUID(), id=randomUUID();
  const card='/cards/'+id+scope;
  async function api(path,secret,method='GET',body) {
    const reply=await cardsApi(new Request('https://example.invalid/api'+path,{
      method,headers:{'Content-Type':'application/json',...(secret && {'X-Card-Key':secret})},
      body:JSON.stringify(body)
    }),db,clock.now,async()=>new Response(null,{status:503}),undefined,clock.pause);
    assert.match(reply.headers.get('Cache-Control'),/no-store/);
    return {status:reply.status,data:await reply.json()};
  }
  const record={id,nick:'Ensaio',participantId:null,state:{stage:edition.id,picks,model:'manual',
    rulesVersion:'D1',acceptedRulesVersion:'D1',editionVersion:edition.editionVersion}};
  const submit=(body=record,secret=key)=>api('/cards'+scope,secret,'POST',body);
  return {db,edition,clock,scope,key,other,id,card,api,record,submit};
}

test('P1 · somente o recibo correto lê o conteúdo e uma revisão não altera nenhuma projeção pública',async t=>{
  const {db,edition,clock,scope,key,other,id,card,api,record,submit}=fixture(t);
  const e=(await api('/playoffs/edition')).data;
  const mix=newMix(e.models);
  mix.bonus[0]=7;
  const m=customModel(e,e.models,mix);
  Object.assign(record.state,{model:'custom',configuration:mix,modelVersion:m.version});
  assert.equal((await submit(record,id)).status,403);
  assert.equal((await submit()).status,201);
  const second={...record,id:randomUUID(),nick:'Visitante'};
  assert.equal((await submit(second,other)).status,201);
  const old=randomUUID(),swiss=defaults(Array.from({length:10},(_,i)=>i));
  db.sqlite.prepare('INSERT INTO cards(id,nick,nick_key,stage,submitted,settings) VALUES(?,?,?,?,?,?)')
    .run(old,'Histórico','histórico',swiss.stage,1000,JSON.stringify(swiss));
  const solo=await api('/models'+scope,null,'POST',{id:randomUUID(),nick:'Avulso',settings:{
    editionVersion:e.editionVersion,configuration:mix,modelVersion:m.version}});
  assert.equal(solo.status,200);
  assert.equal((await api('/models/'+solo.data.id+scope)).data.model,'custom');
  assert.equal((await api('/cards/'+old)).data.settings.card.length,10);
  for (const secret of [undefined,other,id,second.id,'invalid']) {
    const denied=await api(card+'&owner=true&key='+key,secret);
    assert.equal(denied.status,403);
    assert.deepEqual(Object.keys(denied.data),['message']);
    assert.equal((await api('/models/'+id+scope,secret)).status,403);
  }
  assert.equal((await api(card,key)).data.settings.configuration.bonus[0],7);
  const snapshots=async()=>{
    const pages=[];
    for(const path of ['/cards'+scope+'&focus='+id,'/ranking'+scope,'/ranking/geral','/stage/cards'+scope,
      '/models'+scope,'/ranking/geral?miniaturas='+id+','+old,'/stage/participants'+scope]) {
      const result=await api(path,other);
      assert.equal(result.status,200);
      pages.push(result.data);
    }
    const [cards,rank,overall,follow,models,mini,participants]=pages;
    assert.deepEqual(cards.cards,rank.rows);
    assert.deepEqual(cards.cards[0],{id,nick:record.nick,sealed:true});
    assert.deepEqual(overall.rows.find(x=>x.id===id).phases[e.id],{sealed:true});
    assert.equal(overall.rows.find(x=>x.id===id).credits,1);
    assert.deepEqual(follow.cards,[]);
    assert.deepEqual(models.models.map(x=>x.id),[solo.data.id]);
    assert.deepEqual(mini.map(x=>x.id),[old]);
    assert(participants.participants.every(p=>Object.keys(p).sort().join()==='cardId,id,nick'));
    return pages;
  };
  const before=await snapshots();
  const update={...record,revision:1,state:{...record.state,model:'manual',picks:{...record.state.picks,bronze:null}}};
  assert.equal((await api(card,other,'PUT',update)).status,403);
  assert.equal((await submit(record,other)).status,409);
  assert.equal((await api(card,key,'PUT',update)).status,200);
  assert.equal((await api(card,key)).data.revision,2);
  assert.deepEqual(await snapshots(),before);
  clock.pause=edition.id;
  assert.equal((await api(card)).status,403);
  assert.equal((await api(card,key)).status,200);
  assert.equal((await api(card,key,'PUT',{...update,revision:2})).status,409);
  assert.equal((await api('/ranking/geral?miniaturas='+id)).data.length,0);
  db.sqlite.prepare("UPDATE stage_editions SET edition='{}' WHERE stage=?").run(edition.id);
  assert.equal((await api(card)).status,409);
  assert.deepEqual((await api('/ranking/geral?miniaturas='+id)).data,[]);
});

test('P1 · último milissegundo, relógios desencontrados e liberação simultânea sem republicação',async t=>{
  const {edition,clock,scope,key,id,card,api,record,submit}=fixture(t);
  clock.now=clock.db=edition.closesAt-1;
  assert.equal((await submit()).status,201);
  const revision={...record,revision:1,state:{...record.state,picks:{...record.state.picks,bronze:null}}};
  assert.equal((await api(card,key,'PUT',revision)).status,200);
  clock.now++;
  assert.equal((await api(card)).status,403);
  assert.equal((await api('/ranking/geral?miniaturas='+id)).data.length,0);
  clock.now--;clock.db++;
  assert.equal((await api(card,key,'PUT',{...record,revision:2})).status,409);
  assert.equal((await api(card)).status,403);
  clock.now++;
  assert.equal((await api(card,key,'PUT',{...record,revision:2})).status,409);
  assert.equal((await api(card,key,'DELETE',{revision:2})).status,409);
  assert.equal((await submit({...record,id:randomUUID(),nick:'Tarde'})).status,409);
  assert.equal((await api(card)).data.revision,2);
  assert.deepEqual((await api('/cards'+scope)).data.cards[0].settings.picks,revision.state.picks);
  assert.equal((await api('/ranking'+scope)).data.rows[0].points,0);
  assert.equal((await api('/ranking/geral')).data.rows[0].phases[edition.id].marks.length,8);
  assert.equal((await api('/ranking/geral?miniaturas='+id)).data[0].badges.length,8);
  assert.equal((await api('/models/'+id+scope)).data.model,'manual');
  assert.equal((await api('/models'+scope)).data.models[0].id,id);
  assert.equal((await api('/stage/cards'+scope)).data.cards[0].id,id);
});
