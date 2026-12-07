import { playoffModelIssue } from './playoffs.js';

export const names = { manual:'Escolha manual', neutral:'Neutro 50/50', vrs:'Ranking Valve', hltv:'Ranking HLTV', elo:'Forma recente', study:'Modelo IA', custom:'Modelo personalizado' };
export const bases = ['neutral','vrs','hltv','elo','study'];
const fields = ['vrs','hltv','elo'];
const logistic = x => 1/(1+Math.exp(-x));
const logit = p => Math.log(p/(1-p));
const best3 = p => p*p*(3-2*p);
const best5 = p => p*p*p*(10-15*p+6*p*p);

// VRS and form are series logits. Infer the equivalent map strength by monotone inversion.
export function seriesChance(key, delta, bo) {
  if (key === 'hltv') {
    const map = logistic(-0.306262*delta);
    return bo === 3 ? best3(map) : best5(map);
  }
  const series = logistic(delta/(key === 'vrs' ? 255 : 170));
  if (bo === 3 || series === .5) return series;
  let lo=0,hi=1;
  for (let n=0;n<52;n++) {
    const p=(lo+hi)/2;
    if (best3(p)<series) lo=p; else hi=p;
  }
  return best5((lo+hi)/2);
}

function matrices(ids, chance) {
  return Object.fromEntries([3,5].map(bo=>[bo,ids.map((_,i)=>ids.map((_,j)=>i === j ? .5 : chance(i,j,bo)))]));
}
export function references(edition, bundle) {
  const ids=edition.quarters.flat();
  if (edition.editionVersion!==bundle.editionVersion || bundle.cutoff>=edition.closesAt ||
    !ids.every((key,i)=>key===bundle.ratings[i]?.id)) return [];
  return fields.map(id=>{
    const values=bundle.ratings.map(t=>id==='hltv'?t.hltvRank:id==='elo'?t.formElo:t.vrs);
    const signal=id==='hltv'?values.map(Math.log):values;
    return {id,name:names[id],version:id+'.'+bundle.version,stage:edition.id,editionVersion:edition.editionVersion,
      teamIds:ids,configuration:{values},source:bundle.sources[id],cutoff:bundle.cutoff,
      probabilities:matrices(ids,(i,j,bo)=>seriesChance(id,signal[i]-signal[j],bo))};
  }).filter(m=>!playoffModelIssue(edition.quarters,m));
}
export function newMix(models) {
  return {weights:Object.fromEntries(bases.map(k=>[k,k!=='study' && models.some(m=>m.id===k)?20:0])),
    trust:Array(8).fill(100),bonus:Array(8).fill(0)};
}
const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const vector=(v,min,max)=>Array.isArray(v)&&v.length===8&&Array.from(v).every(x=>valid(x,min,max));
export function customModel(edition, models, config) {
  const {weights:w,trust,bonus}=config??{};
  if (!w || Object.keys(w).length!==bases.length || !bases.every(k=>valid(w[k],0,100)) ||
      !vector(trust,0,100) || !vector(bonus,-15,15)) return null;
  const ids=edition.quarters.flat(), used=bases.filter(k=>w[k]>0);
  const total=used.reduce((sum,k)=>sum+w[k],0);
  const parts=[],versions={};
  for (const k of used) {
    const m=models.find(x=>x.id===k);
    if (!m || playoffModelIssue(edition.quarters,m) || (config.versions && config.versions[k]!==m.version)) return null;
    versions[k]=m.version;
    if (k==='neutral') continue;
    const indices=ids.map(id=>m.teamIds.indexOf(id));
    const values=m.configuration?.values;
    const signals=k==='study'?null:indices.map(i=>k==='hltv'?Math.log(values[i]):values[i]);
    const mean=signals ? signals.reduce((s,v)=>s+v,0)/8 : 0;
    const adjusted=signals?.map((v,i)=>mean+(v-mean)*trust[i]/100);
    const strength={};
    if(k==='study') for(const bo of [3,5]) strength[bo]=m.probabilities[bo].map(row=>(row.reduce((s,v)=>s+v,0)-.5)/7);
    parts.push({weight:w[k]/total, chance(i,j,bo) {
      const a=indices[i],b=indices[j],ta=trust[i]/100,tb=trust[j]/100;
      let p=m.probabilities[bo][a][b];
      if(ta!==1 || tb!==1) p=signals?seriesChance(k,adjusted[i]-adjusted[j],bo):
        ta*tb*p+ta*(1-tb)*strength[bo][a]+(1-ta)*tb*(1-strength[bo][b])+(1-ta)*(1-tb)*.5;
      return bonus[i]===bonus[j]?p:logistic(logit(p)+logit(.5+bonus[i]/100)-logit(.5+bonus[j]/100));
    }});
  }
  const configuration={weights:Object.fromEntries(bases.map(k=>[k,w[k]])),trust:[...trust],bonus:[...bonus],versions};
  const probabilities=matrices(ids,(i,j,bo)=>parts.reduce((s,p)=>s+p.weight*(p.chance(i,j,bo)-.5),.5));
  const version='mix.v1.'+Object.values(versions).join('.');
  const result={id:'custom',name:names.custom,version,stage:edition.id,editionVersion:edition.editionVersion,
    teamIds:ids,probabilities,configuration,source:'/modelos?fase=playoffs',
    cutoff:Math.max(0,...models.filter(m=>used.includes(m.id)||m.id==='neutral').map(m=>m.cutoff))};
  return playoffModelIssue(edition.quarters,result)?null:result;
}
export function mixDescription(c) {
  const sum=bases.reduce((s,k)=>s+c.weights[k],0);
  return sum?bases.filter(k=>c.weights[k]).map(k=>names[k]+' '+(100*c.weights[k]/sum).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%').join(' · '):'Neutro 50/50';
}
export function savedModel(stage, s) {
  if (!s?.seriesModel || s.editionVersion!==stage.editionVersion || playoffModelIssue(stage.quarters,s.seriesModel)) return null;
  return {...s.seriesModel,id:s.model,version:s.modelVersion,name:names[s.model],configuration:s.configuration};
}
