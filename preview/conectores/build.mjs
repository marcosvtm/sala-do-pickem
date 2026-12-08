// Gera um único HTML offline com a chave pública, sem cartões, API ou armazenamento.
import {readFileSync,writeFileSync} from 'node:fs';
import {homeFixture} from '../playoffs/home-fixture.mjs';
import {playoffModelIssue} from '../../dist/js/playoffs.js';
const read = path=>readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n');
const {edition:{teams,quarters,calendar},db} = homeFixture();
db.sqlite.close();
const {id,name,version,teamIds,probabilities} = JSON.parse(read('../../../../Playoffs/entrega/estudo-playoffs.json'));
const model = {id,name,version,teamIds,probabilities};
if(playoffModelIssue(quarters,model)) throw Error('Modelo incompatível');
const order = ['q1','q2','q3','q4','s1','s2','bronze','final'];
const matches = calendar.games.map(g=>({at:g.at,position:order[g.round===1?g.slot-1:g.round===2?3+g.slot:g.round+3]}));
const marks = Object.fromEntries([...teams.map(t=>t.logo),'singapore-trophy-mark.svg'].map(file=>{
  const bin=readFileSync(new URL('../../dist/assets/'+file,import.meta.url));
  return [file,'data:image/'+(file.endsWith('.svg')?'svg+xml':'webp')+';base64,'+bin.toString('base64')+'#/'+file];
}));
const js = file=>read('../../dist/js/'+file+'.js').replaceAll('export ','');
const axis = js('playoff-axis')
  .replace(/import \{ PLAYOFF_POSITIONS[\s\S]*?from '.\/team-mark.js';/,'const keys=PLAYOFF_POSITIONS;')
  .replace(/function connection\([\s\S]*?(?=function mountPlayoffAxis)/,read('geometry.js')+'\n')
  .replace('resize.observe(board);','resize.observe(board); for (const k of keys) resize.observe(panels[k]);')
  .replaceAll('draw(board,svg,panels,state,null);','draw(board,svg,panels,state,null,pairs);')
  .replaceAll('draw(board,svg,panels,state,plan)', 'draw(board,svg,panels,state,plan,pairs)')
  .replace(/  if \(!document.querySelector\('link[\s\S]*?\n  }/,'')
  .replace("trophy.src = '/assets/singapore-trophy-mark.svg';","trophy.src = teamMark('singapore-trophy-mark.svg');");
if(axis.includes("css.href")||axis.includes('function connection('))throw Error('Fonte divergente');
const styles = ['style','playoff-axis'].map(file=>read('../../dist/'+file+'.css')).join('\n');
const html = read('shell.html').replace('/*BASE*/',()=>styles)
  .replace('/*MODULES*/',()=>[
    'const demo='+JSON.stringify({edition:{quarters,teams},matches,model})+';',
    'const teamMark = file => ('+JSON.stringify(marks)+')[file];',
    js('playoffs'),js('playoff-drag'),axis,read('scenarios.js')
  ].join('\n'));
writeFileSync(new URL('revisada.html',import.meta.url),html);
