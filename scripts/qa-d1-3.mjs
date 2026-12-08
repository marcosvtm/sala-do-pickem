// Independent oracle. Exact for the delivered matrices. Reject a new file or insufficient scale.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {homeFixture} from '../preview/playoffs/home-fixture.mjs';
import {playoffModels} from '../server/playoff-edition.js';
import {customModel,newMix} from '../dist/js/playoff-models.js';
import {analyzePlayoffs} from '../dist/js/playoffs.js';

const file=readFileSync(process.env.STUDY_JSON||new URL('../../../Playoffs/entrega/estudo-playoffs.json',import.meta.url));
assert.equal(createHash('sha256').update(file).digest('hex'),'19cfb856e1d954230d4b20085f936c951a1fc4fc4e0cec835320bb1970c15fa6');
const model=JSON.parse(file);
const {db,edition}=homeFixture();
db.sqlite.close();
Object.assign(edition,{editionVersion:'sg26-playoffs.v1',neutral:true,model});
const models=playoffModels(edition);
assert.deepEqual(models.map(m=>m.id),['neutral','vrs','hltv','elo','study']);
assert.deepEqual(model.teamIds,edition.quarters.flat());
const unit=2n**80n;
function outcomes(m){
  function series([a,b],bo=3){
    const p=m.probabilities[bo][m.teamIds.indexOf(a)][m.teamIds.indexOf(b)];
    const n=BigInt(p*2**80);
    return [[a,b,n],[b,a,unit-n]];
  }
  const [a,b,c,d]=edition.quarters.map(pair=>series(pair));
  const result=[];
  for(const [q1,,p1] of a)for(const [q2,,p2] of b)
    for(const [q3,,p3] of c)for(const [q4,,p4] of d)
      for(const [s1,l1,p5] of series([q1,q2]))for(const [s2,l2,p6] of series([q3,q4]))
        for(const [final,,p7] of series([s1,s2],5))for(const [bronze,,p8] of series([l1,l2]))
          result.push({picks:{q1,q2,q3,q4,s1,s2,final,bronze},mass:p1*p2*p3*p4*p5*p6*p7*p8});
  assert.equal(result.length,256);
  assert.equal(result.reduce((s,r)=>s+r.mass,0n),unit**8n);
  return result;
}
const mix=newMix(models);
mix.trust[0]=0;mix.weights.study=80;mix.bonus[0]=15;
const custom=customModel(edition,models,mix);
mix.bonus[0]=-15;
for(const m of [...models,custom,customModel(edition,models,mix)]) {
  const all=outcomes(m);
  for(const x of all) {
    const a=x.picks;
    x.joint=x.third=x.points=0n;
    for(const {picks:b,mass} of all) {
      const q=+(a.q1===b.q1)+(a.q2===b.q2)+(a.q3===b.q3)+(a.q4===b.q4);
      const s=+(a.s1===b.s1)+(a.s2===b.s2);
      const f=+(a.final===b.final);
      if(q>=2 && s>=1 && f)x.joint+=mass;
      if(a.bronze===b.bronze)x.third+=mass;
      x.points+=mass*BigInt(2*(q+s+f)+(a.bronze===b.bronze));
    }
  }
  let best=all;
  for(const key of ['joint','third','points']) {
    const max=best.reduce((v,r)=>r[key]>v?r[key]:v,0n);
    best=best.filter(r=>r[key]===max);
    if(m.id==='study' && key==='third') {
      assert.equal(best.length,2);
      const g=best.find(r=>r.picks.s1==='g2_esports'),n=best.find(r=>r.picks.s1==='natus_vincere');
      assert(g.joint===n.joint && g.third===n.third && n.points>g.points);
      for(const r of [g,n]) console.log(r.picks.s1,analyzePlayoffs(edition.quarters,m,r.picks).card);
    }
  }
  const winner=analyzePlayoffs(edition.quarters,m).recommendation;
  assert(best.some(r=>Object.keys(r.picks).every(k=>winner.picks[k]===r.picks[k])));
  for(const [key,value] of [['joint','jointProbability'],['third','bronzeProbability'],['points','expectedPoints']])
    assert(Math.abs(Number(best[0][key])/2**640-winner[value])<1e-13);
  console.log(m.id,m.configuration?.bonus?.[0]??'',best.length,'ótimo(s) · OK');
}
