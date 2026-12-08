// Somente dados de demonstração. Reutiliza os avaliadores D1, sem ler cartões.
import { readFileSync, writeFileSync } from 'node:fs';
import { scorePlayoffCard, PLAYOFF_POSITIONS as positions } from '../../dist/js/playoffs.js';
import { progress, pickStatus } from '../../dist/js/progress.js';
import { overallStandings, swissChallenges, swissBuckets } from '../../server/standings.js';
import { score } from '../../dist/js/swiss.js';
import { demonstration, rankings } from '../../scripts/arquivo-major-ensaio.js';
import { archiveMajor, verifyArchive } from '../../scripts/arquivo-major.js';
import assert from 'node:assert/strict';
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const stages = ['../../dist/data/stage.json','../playoffs/fontes/s2.json','../../dist/data/edition-s3.json'].map(read);
const locks = read('../playoffs/fontes/suicos.json');
const teams = {};
const pools = stages.map(s => s.teams.map(({name, short, logo}) => {
  const id = logo.split('.')[0];
  teams[id] = {name,short,logo};
  return id;
}));
let seed = 271;
function random(n) { seed = seed*16807%2147483647; return seed%n }
const pairs = [['g2_esports','ninjas_in_pyjamas'],['fut_esports','natus_vincere'],['vitality','1win'],['furia','spirit']];
const [g,n,f,v,t,u,p,s] = pairs.flat();
const choices = [
  ['Lótus',[6,5,4],[g,v,t,p,g,p,p,null]],
  ['Nilo',[5,4,6],[g,v,t,p,g,p,p,v]],
  ['Vento',[7,4,4],[g,v,t,p,g,p,g,null]],
  ['Maré',[3,6,4],[g,v,u,p,v,p,v,null]],
  ['Neblina',[0,null,5],[n,f,u,s,n,s,s,null]],
  ['Cacto',[4,3,null],null]
];

const order = a => Object.fromEntries(positions.slice(0,a.length).map((k,i)=>[k,a[i]]));
const base = [g,v,t,p,g,p,p,t];
const modes = { tres:null, abertura:[], parcial:base.slice(0,4) };
const reference = stages.map(({id})=>({teams:progress(locks[id].locks,id).teams, buckets:JSON.parse(swissBuckets(locks[id].locks,id))}));
const swiss = choices.flatMap(([nick,targets],j)=> targets.flatMap((target,i)=>{
  if(target===null) return [];
  const {teams,buckets} = reference[i];
  for(let trial=0;trial<100000;trial++){
    const source = pools[i].map((_,k)=>k);
    const card = Array.from({length:10},()=>source.splice(random(source.length),1)[0]);
    const hits = score(card,buckets);
    if(hits!==target)continue;
    const picks = card.map((id,k)=>[pools[i][id],pickStatus(k,teams[id])]);
    assert.equal(picks.filter(x=>x[1]==='hit').length,target);
    return [{id:'f'+i+'p'+j,participantId:'p'+j, nick,stage:i,hits,
      challenges:swissChallenges(card,1,2000,teams,false),picks}];
  }
  throw Error('Amostra inválida');
}));
const snapshots = {};
for(const [mode,results] of Object.entries(modes)){
  const cards = [...swiss];
  if(results) choices.forEach(([nick,_,card],j)=>{
    if(!card)return;
    const result = scorePlayoffCard(pairs,order(card),order(results));
    assert.equal(result.participation,'achieved');
    const {hits,points,participation,challenges} = result;
    const picks = positions.map((key,i)=>[card[i],result.positions[key]]);
    cards.push({id:'f3p'+j,participantId:'p'+j,nick,stage:3,points,hits,picks,challenges:{participation,...challenges}});
  });
  const rows = overallStandings(cards);
  const podiums = Array.from({length:results?4:3},(_,i)=>{
    const scores = cards.filter(c=>c.stage===i).map(c=>({id:c.participantId,points:c.points??c.hits}));
    return scores.map(c=>({...c,place:1+scores.filter(p=>p.points>c.points).length}))
      .filter(c=>c.place<=3).sort((a,b)=>a.place-b.place);
  });
  snapshots[mode] = {rows, podiums, team:results?.[6]??null, details:Object.fromEntries(cards.map(c=>[c.id,c.picks]))};
}
// Hall, celebração e imagem são projeções do cenário PL-13. Não exportar UUID ou link de inscrição.
const {db,phases,meta,players} = demonstration();
try {
 const query = rankings(db);
 const first = await archiveMajor(db,phases,query,meta);
 const original = verifyArchive(first);
 assert.equal(original.review.demonstration,true);
 const id = original.participants.find(p=>p.player===players[1]).phases[3].id;
 db.sqlite.prepare("UPDATE cards SET settings=json_set(settings,'$.picks.bronze',NULL),revision=revision+1 WHERE id=?").run(id);
 const second = await archiveMajor(db,phases,query,{...meta,previous:first,
  checkedAt:new Date(Date.parse(meta.checkedAt)+60000).toISOString(),correction:{reason:'Ensaio de revisão omitida',evidence:'CASO-DEMO-2'}});
 const corrected=verifyArchive(second);
 assert.equal(corrected.previous, first.sha256);
 function projection(archive,partial=false){
   const podiums = [[],[],[],[]], details={}, cards=[];
   const rows = [...archive.participants].sort((a,b)=>a.place-b.place || a.phases[0].nick.localeCompare(b.phases[0].nick,'pt-BR')).map(person=>{
     const id='p'+players.indexOf(person.player), nick=person.phases.find(Boolean).nick;
     const row={id,nick,hits:person.points,credits:person.challenges,place:person.place,phases:{}};
     person.phases.forEach((card,i)=>{
       if(!card)return;
       const key = 's'+i+id;
       const info=row.phases[i]={id:key,points:card.points,revision:card.revision,challenges:card.challenges};
       const data=card.evidence;
       const challenges=Object.fromEntries(Object.entries(card.challenges).map(([k,v])=>[k,v?'achieved':'failed']));
       if(partial&&i===3) {
         const played=Object.fromEntries(data.filter(x=>x.key.startsWith('q')).map(x=>[x.key,x.winner]));
         const status=scorePlayoffCard(archive.phases[i].quarters,card.settings.picks,played);
         info.points=status.points;
         Object.assign(challenges,status.challenges);
         details[key]=data.map(x=>[x.team,status.positions[x.key]]);
       } else details[key]=data.map(x=>[x.team,x.team==null?'unpicked':x.points?'hit':'miss']);
       details[key].forEach(([team])=>assert.ok(team==null || teams[team],String(team)));
       cards.push({...info,challenges,participantId:id,nick,stage:i,hits:info.points});
       podiums[i].push({id,points:info.points,place:card.place});
     });
     return row;
   });
   if(partial) for(const pod of podiums) for(const r of pod) r.place=1+pod.filter(other=>other.points>r.points).length;
   const team = archive.participants[0].phases[3].evidence.find(x=>x.key==='final').winner;
   const result=partial?overallStandings(cards):rows;
   if(!partial)assert.equal(result.filter(r=>r.place===1).length, archive.winners.general.length);
   return {rows:result,podiums:podiums.map(p=>p.filter(r=>r.place<=3).sort((a,b)=>a.place-b.place)),team:partial?null:team,details};
 }
 snapshots.provisorio=projection(original,true);
 snapshots.final=projection(original);
 snapshots.corrigido=projection(corrected);
 assert.equal(snapshots.final.rows.filter(r=>r.place===1).length,2);
 assert.equal(snapshots.corrigido.rows[1].hits,44);
} finally { db.sqlite.close() }
writeFileSync(new URL('dados.js',import.meta.url),'// Ensaio local. Regenerar com node gerar.mjs.\nconst amostra = '+JSON.stringify({teams,snapshots})+';\n');
