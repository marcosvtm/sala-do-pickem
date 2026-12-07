import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { stageOneTeams } from '../server/stage2-field.js';
import { valvePoints } from '../server/stage2-ratings.js';
import { pglTeamId } from '../server/agenda.js';
const hashes = {};
function input(file) {
  const data = readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  hashes[file] = createHash('sha256').update(data).digest('hex');
  return JSON.parse(data);
}
const folder = 'preview/playoffs/fontes/';
const ranks = input('research/playoff-rankings-20261207.json');
const results = input(folder+'suicos.json');
const s2 = input(folder+'s2.json'), s3 = input('dist/data/edition-s3.json');
const teamIds = input(folder+'pgl.json').slice(0,4).flatMap(m=>[m.leftTeamKey,m.rightTeamKey].map(pglTeamId));
assert.equal(new Set(teamIds).size,8);
const rosterJs = readFileSync(process.argv[2] || '../../event/pgl-stage.js','utf8');
const rosters = Object.fromEntries(teamIds.map(id=>{
  const names = new RegExp('(?:^|[^\\w])"?' + id + '"?:\\{players:(\\[[^\\]]+\\])').exec(rosterJs);
  return [id,{roster:JSON.parse(names[1]).map(n=>n.toLowerCase().replace(/[^a-z0-9]/g,''))}];
}));
const points = valvePoints(ranks.top,teamIds,ranks.date,rosters);
assert.ok(points);
const games = [stageOneTeams,s2.teams,s3.teams].flatMap((teams,i)=>{
  const stage = results['sg26-s'+(i+1)+'-v1'];
  assert.equal(stage.games.length,33);
  assert.equal(new Set(stage.games.map(g=>g.round+'-'+g.slot)).size,33);
  return stage.games.map(g=>{
    assert.ok(g.status==='end' && [1,3].includes(g.bo) && Math.max(...g.series)===(g.bo+1)/2 && g.series[0]!==g.series[1]);
    return {at:g.at/1000,bo:g.bo,a:teams[g.a].id,b:teams[g.b].id,winA:Number(g.series[0]>g.series[1])};
  });
}).sort((a,b)=>a.at-b.at);
function replay(n,cutoff) {
  const py = process.env.STAGE2_PYTHON || 'python3';
  const result = spawnSync(py,['scripts/calibrate-form.py',n===66?'--stage3':'--playoffs'],
    {encoding:'utf8',input:JSON.stringify({games:games.slice(0,n),cutoff:Date.parse(cutoff)/1000})});
  if(result.status!==0) throw Error(result.stderr || result.error);
  return JSON.parse(result.stdout);
}
const before = replay(66,s3.cutoff);
for(const t of s3.teams) assert.equal(before[t.id].formElo,t.formElo,t.id);
const form = replay(99,ranks.cutoff);
const ratings = teamIds.map(id=>({id,vrs:points[id],hltvRank:ranks.positions[id],formElo:form[id].formElo}));
assert.equal(new Set(ratings.map(t=>t.hltvRank)).size,8);
for(const t of ratings) assert.ok(t.hltvRank>0 && t.vrs>0 && Number.isFinite(t.formElo));
const payload = {version:'refs.20261207.1',editionVersion:'sg26-playoffs.v1',cutoff:Date.parse(ranks.cutoff),
  sources:{vrs:ranks.vrs,hltv:ranks.hltv,elo:'https://news.pglesports.com/api/groupStageEndpoint?stage=3'},
  ratings,hashes};
writeFileSync('server/playoff-ratings.json',JSON.stringify(payload,null,2)+'\n');
console.table(ratings);
