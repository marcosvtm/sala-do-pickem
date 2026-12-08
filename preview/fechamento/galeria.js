'use strict';
const $ = id => document.getElementById(id);
const root = '../../dist/assets/';
const fixtures = amostra.snapshots;
const phases = ['Stage 1','Stage 2','Stage 3','Playoffs'];
const scenarios = { tres:'3 fases', abertura:'Abertura', parcial:'4 fases', evidencia:'Lacuna', final:'Definitivo', corrigido:'Corrigido' };
const titles = { geral:'007-A · Expansão do Geral', seletor:'Inicial · Seletor de vencedores', celebracao:'SUG-07 · Celebração', hall:'SUG-08 · Hall da Fama', imagem:'SUG-09 · Imagem da edição' };
const states = {hit:['✓','Acertou'],miss:['×','Errou'],possible:['◌','Ainda possível'],pending:['…','Pendente'],unpicked:['−','Sem palpite opcional'],unknown:['?','Sem evidência']};
const status = { tres:'Três fases concluídas. Playoffs ainda indisponíveis.', abertura:'Playoffs sem resultados confirmados.', provisorio:'Resultado provisório · Quartas encerradas', parcial:'Quartas encerradas. Semifinais ainda em aberto.', evidencia:'O detalhe do Stage 2 de Lótus está indisponível. A pontuação registrada foi mantida.', final:'Resultado definitivo · Revisão 1', corrigido:'Resultado corrigido · Revisão 2' };
const expanded = new Set(['p0','p1']);
let area,mode='parcial', revision='final', snap, anchored;
function logo(id){return id ? `<img class="crest" src="${root}${amostra.teams[id].logo}" alt="">` : ''}
function pickInfo([id,result],phase,i){
  const category = phase===3 ? ['Quartas 1','Quartas 2','Quartas 3','Quartas 4','Semifinal 1','Semifinal 2','Grande Final','3º lugar opcional'][i] : i<2?'3–0':i<8?'3–1 ou 3–2':'0–3';
  const club = id ? amostra.teams[id].name : '';
  return {category,club, label:[category,club,states[result][1]].filter(Boolean).join(' · ')};
}
function strip(phase,card,player){
  const ident=`${player.nick} · ${phases[phase]}`;
  const lack = mode==='evidencia' && card?.id==='f1p0';
  let i=0;
  const pieces = !card ? '<span class="empty">— &nbsp; Cartão não enviado</span>' : lack ?
    '<span class="empty">? &nbsp; Sem evidência dos palpites</span>' :
    (phase===3 ? [4,2,1,1] : [2,6,2]).map((n,g)=>`<div class="cluster c${g}">${Array.from({length:n},()=>{
      const entry=snap.details[card.id][i], [id,result]=entry;
      const {label}=pickInfo(entry,phase,i++);
      return `<button class="pick ${result}" aria-label="${label}" data-tip="${label}">${logo(id)}<span aria-hidden="true">${states[result][0]}</span></button>`;
    }).join('')}</div>`).join('');
  const count = card?.points ?? card?.hits;
  return `<div class="rail"><b>${phases[phase]}</b><div class="belt" role="group" aria-label="${ident}">${pieces}</div>${card?`<button class="open-card" data-person="${player.id}" data-stage="${phase}" aria-label="Ver cartão de ${ident}, ${count} pontos"><strong>${count}</strong><span>Ver cartão</span><i aria-hidden="true">›</i></button>`:''}</div>`;
}
function geral(){
 const total=snap.podiums.length;
 const rows = snap.rows.map(r=>{
   const opened = expanded.has(r.id);
   return `<tr><td><b class="rank-place podium-${r.place}">${r.place}º</b></td><td><button class="rank-nick" data-person-toggle="${r.id}" aria-controls="row-${r.id}" aria-expanded="${opened}">${r.nick}</button></td>${phases.map((name,i)=>`<td class="stage-score">${i>=total?'<span class="unplayed">A seguir</span>':r.phases[i]?.points??r.phases[i]?.hits??'<button class="absent" data-tip="Cartão não enviado" aria-label="Cartão não enviado">—</button>'}</td>`).join('')}<td><strong class="rank-total">${r.hits}</strong></td><td>${r.credits}</td></tr>
    <tr id="row-${r.id}" ${opened?'':'hidden'}><td colspan="8" class="expanded"><div class="rails">${phases.slice(0,total).map((_,i)=>strip(i,r.phases[i],r)).join('')}</div></td></tr>`;
 }).join('');
 return `<section class="panel" id="overallBoard"><div class="panel-title"><h2>Geral do Major</h2><div class="actions"><a href="../../dist/regulamento.html#historico" target="_blank" rel="noopener">Saiba mais</a><button id="refresh" class="outline">Atualizar</button></div></div>
 <p class="hint" id="feedback" role="status">${status[mode]}</p>
 <table class="broxas-table" aria-label="Geral do Major, ensaio"><thead><tr><th scope="col"><span class="desktop-only">Posição</span><span class="mobile-only">Pos.</span></th><th scope="col">Nick</th>${phases.map(name=>`<th class="stage-score" scope="col">${name}</th>`).join('')}<th scope="col">Pontos</th><th scope="col">Desafios</th></tr></thead><tbody>${rows}</tbody></table>
 <div class="key">${Object.entries(states).map(([k,[sign,s]])=>`<span class="${k}"><b>${sign}</b> ${s}</span>`).join('')}</div></section>`;
}
function openCard(id,idx){
 const row = snap.rows.find(r=>r.id===id);
 const card = row.phases[idx];
 $('cardTitle').textContent=row.nick+' · '+phases[idx];
 const labels = {participation:'Envio',five:'5+ acertos',quarters:'Duas quartas',semis:'Uma semifinal',champion:'Campeão'};
 const attrs = {true:'concluído',false:'sem êxito',achieved:'concluído',failed:'sem êxito',possible:'possível',pending:'pendente',unknown:'sem evidência'};
 const challenge = Object.entries(card.challenges).map(([key,v])=>labels[key]+' ('+attrs[v]+')').join(' · ');
 const missing=mode==='evidencia' && card.id==='f1p0';
 $('receipts').innerHTML=`<div class="receiptTabs">${phases.map((stage,i)=>row.phases[i]?`<button data-person="${id}" data-stage="${i}" aria-pressed="${i===idx}">${stage}</button>`:'').join('')}</div>
 <p class="hint">${card.points??card.hits} pontos · Modelo Neutro 50/50 · Cartão de ensaio${card.revision?" · Revisão "+card.revision:""}</p>
 <p class="hint">${challenge}</p>
 ${missing?'<p>Sem evidência para exibir os palpites desta fase.</p>':snap.details[card.id].map((entry,i)=>{
 const {category,club}=pickInfo(entry,idx,i),[team,k]=entry;
 return `<div class="receipt-pick"><span>${category}</span>${logo(team)}<strong>${club}</strong><span class="${k}">${states[k][1]}</span></div>`;
 }).join('')}`;
 if(!$('card').open) $('card').showModal();
 else $('receipts').querySelector('[aria-pressed=true]').focus();
}
function selector(){
 return `<section class="panel"><h2>Escolher vencedor</h2><p class="hint">Recomendo A. A lista mantém o nome ao lado do escudo e acomoda melhor nomes longos no celular.</p>
 <div class="options">${['A','B'].map((k,i)=>`<div><h3>${k} · ${i?'Lado a lado':'Lista com escudos'}</h3>
 <a href="../playoffs/seletor/${k}-1440.png"><img src="../playoffs/seletor/${k}-1440.png" alt="Computador · ${k}"></a>
 <a href="../playoffs/seletor/${k}-390.png"><img class="small-screen" src="../playoffs/seletor/${k}-390.png" alt="Celular · ${k}"></a></div>`).join('')}</div></section>`;
}
function winners(){return snap.rows.filter(r=>r.place===1)}
function headline(){
 const leaders = winners();
 return `${!snap.team?'Liderança provisória':area==='celebracao'?'Parabéns, '+leaders.map(r=>r.nick).join(' e ')+'!':leaders.map(r=>r.nick).join(' e ')}`;
}
const medal=`<div class="medal" aria-hidden="true"><img src="${root}champion-laurels.svg" alt=""><img src="${root}singapore-trophy-mark.svg" alt=""></div>`;
function hero(){
 const leaders=winners();
 const title = !snap.team ? 'Disputa em andamento' : leaders.length>1?'Vitória compartilhada':'Vitória no grupo';
 return `<section class="cup ${snap.team?'':'provisional'}">
 <div class="editorial"><div class="overline">Singapura 2026 &nbsp; / &nbsp; ${title}</div>
 <h2>${headline()}</h2><div class="numbers"><strong>${leaders[0].hits} <small>/ 45 pontos</small></strong><span>${leaders[0].credits} de 10 desafios</span></div>
 ${area==='imagem'?'':`<div class="links">${leaders.map(r=>`<button data-person="${r.id}" data-stage="3">${snap.team?'Cartões de ':''}${r.nick} <span aria-hidden="true">↗</span></button>`).join('')}</div>`}
 </div>${snap.team?medal:''}</section>`;
}
function review(){
 return `<div class="audit"><strong>${status[mode]}</strong>${mode==='corrigido'?' <span>A revisão 3 de Beta não inclui palpite de 3º lugar.</span><button data-mode="final">Ver revisão 1</button>':''}</div>`;
}
function hall(){
 const club=amostra.teams[snap.team];
 return `${review()}<div class="duo">${hero()}<section class="panel sport"><div class="overline">Torneio · CS2</div>${club?logo(snap.team):''}<h3>${club?.name??'Em disputa'}</h3><span class="hint">${club?'Equipe campeã do Major':'Campeão ainda indefinido'}</span></section></div>
 <section class="panel history"><div class="panel-title"><h2>Pódios por fase</h2><span class="hint">${snap.team?'Pontos da fase':'Resultados parciais'}</span></div><div class="podiums">${snap.podiums.map((pod,i)=>`<div><h3>${phases[i]} <small>${i===3?'até 15':'até 10'}</small></h3>
 ${pod.map(c=>`<button class="standing" data-person="${c.id}" data-stage="${i}"><span class="rank-place podium-${c.place}">${c.place}º</span><span>${snap.rows.find(r=>r.id===c.id).nick}</span><b>${c.points}</b><i aria-hidden="true">›</i></button>`).join('')}</div>`).join('')}</div></section>
 <div class="guide"><h3>Como ler esta edição</h3><p>Três fases suíças de 10 pontos e playoffs de 15. Desafios desempatam o Geral. Participantes empatados nos dois critérios dividem a posição.</p><p>Compare cartões da mesma fase. A dificuldade e as oportunidades de pontuar mudam entre formatos e edições.</p></div>`;
}
function poster(){
 return `<section class="poster"><div class="stamp"><img width="32" height="37" src="${root}singapore-lion.svg" alt="">Pick’em dos Broxinhas</div>
 ${hero()}<div class="results">${winners().map(r=>`<div><b>${r.nick}</b>${phases.map((p,i)=>`<div><small>${i===3?'Playoffs':'S'+(i+1)}</small><strong>${r.phases[i].points??r.phases[i].hits}</strong></div>`).join('')}</div>`).join('')}</div>
 <div class="stamp">${status[mode]} · D1</div><div class="demo">DEMONSTRAÇÃO · DADOS FICTÍCIOS</div></section>`;
}
function display(){
 hideTip();
 snap=fixtures[mode==='evidencia'?'parcial':mode];
 $('title').textContent=titles[area];
 const keys=area==='geral'?['tres','abertura','parcial','evidencia']:area==='seletor'?[]:['provisorio','final','corrigido'];
 $('modes').innerHTML=keys.map(k=>`<button data-mode="${k}" aria-pressed="${mode===k}">${area!=='geral'&&k==='provisorio'?'Provisório':scenarios[k]}</button>`).join('');
 $('content').innerHTML=area==='geral'?geral():area==='seletor'?selector():area==='celebracao'?hero()+geral():area==='hall'?hall():poster();
 $('note').textContent={geral:'Toque ou foque um escudo para conferir a equipe, a categoria e o resultado. Abra o cartão pelo valor à direita.',seletor:'Prévias originais. Abra cada imagem para conferir em tamanho real.',celebracao:'A celebração aparece após a apuração. O estado provisório identifica apenas a liderança.',hall:'Ensaio da edição de Singapura. Abra um nome para consultar os cartões daquela revisão.',imagem:'Exemplo derivado da revisão selecionada. Sem envio externo.'}[area];
}
function route(){
 area=Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'geral';
 document.querySelectorAll('.sections a').forEach(a=>{if(a.hash==='#'+area)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 mode=area==='geral'?'parcial':revision;
 display();
 window.scrollTo(0,0);
}
function hideTip(){anchored=null;$('tip').hidden=true}
function showTip(el){
 const tip=$('tip');
 tip.textContent=el.dataset.tip;
 tip.hidden=false;
 anchored=el;
 const r=el.getBoundingClientRect();
 const w=tip.offsetWidth,h=tip.offsetHeight;
 tip.style.left=Math.max(6,Math.min(innerWidth-w-7,r.left+(r.width-w)/2))+'px';
 tip.style.top=(r.top>h+10?r.top-h-7:r.bottom+7)+'px';
}
document.addEventListener('pointerover',e=>{const b=e.target.closest('[data-tip]');if(b&&e.pointerType!=='touch')showTip(b)});
document.addEventListener('pointerout',e=>{if(anchored && !anchored.contains(e.relatedTarget) && e.pointerType!=='touch')hideTip()});
document.addEventListener('focusin',e=>{hideTip();if(e.target.dataset.tip)showTip(e.target)});
document.addEventListener('focusout',hideTip);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});
document.addEventListener('scroll',hideTip,true);
window.addEventListener('resize',hideTip);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 hideTip();
 if(!b)return;
 const {mode:choice,personToggle:id,person,stage,tip}=b.dataset;
 if(tip)showTip(b);
 if(id){
   expanded.has(id)?expanded.delete(id):expanded.add(id);
   $('row-'+id).hidden=!expanded.has(id);
   b.setAttribute('aria-expanded',expanded.has(id));
 }
 if(person)openCard(person,+stage);
 if(choice){
   mode=choice;
   if(area!=='geral')revision=choice;
   display();
   $('modes').querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 if(b.id==='refresh')$('feedback').textContent='Ensaio atualizado · '+status[mode];
});
window.addEventListener('hashchange',route);
route();
