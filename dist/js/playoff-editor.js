import { mixReview, originLabel } from './config-review.js';
import { customModel, newMix, bases, names, mixDescription } from './playoff-models.js';
import { teamMark } from './team-mark.js';

const storageKey=e=>'mix:'+e.editionVersion;
export function readMix(e,models) {
  try {
    const config=JSON.parse(localStorage.getItem(storageKey(e)));
    if(config && customModel(e,models,config)) return config;
  } catch {}
  return newMix(models);
}
function el(tag,text,cls) {
  const n=document.createElement(tag);
  if(text) n.textContent=text;
  if(cls) n.className=cls;
  return n;
}
// A choice is a one-time instruction for this tab, never an edit to a receipt.
const choiceKey = e => 'next-model:' + e.editionVersion;
export function nextChoice(e) {
  try { return sessionStorage.getItem(choiceKey(e)); } catch { return null; }
}
export function rememberChoice(e, id) {
  try {
    if (id) sessionStorage.setItem(choiceKey(e), id);
    else sessionStorage.removeItem(choiceKey(e));
    return true;
  } catch { return false; }
}

export function editor(e,models,onChange,onUse) {
  let config=readMix(e,models), current, attempt;
  const panel=el('section','','panel po-editor options'), community=el('section','','panel po-community');
  const title=el('div','','panel-title'), reset=el('button','Restaurar padrão','outline');
  title.append(el('h2','Pesos da mistura'),reset);
  const bar=el('div','','mix-bar'), sliders=[], teams=[], msg=el('p','','hint');
  msg.role='status';
  panel.append(title,el('p','Distribua até 100 pontos por modelo. A participação é proporcional ao total. Sem pontos, vale o Neutro.','hint'),bar);
  const link=el('button','Usar no cartão','primary');
  link.type='button';
  function store() {
    current=customModel(e,models,config);
    if(!current) throw Error('Mistura inválida.');
    try { localStorage.setItem(storageKey(e),JSON.stringify(current.configuration)); return true; }
    catch { msg.textContent='Não foi possível guardar o ajuste neste navegador.'; return false; }
  }
  link.onclick=()=>{if(store()) onUse();};
  let changes=el('div');
  function update(write=true) {
    delete config.versions;
    msg.textContent='';
    if(write) store(); else current=customModel(e,models,config);
    const sum=bases.reduce((s,k)=>s+config.weights[k],0);
    for(const {key,input,value,share,stripe} of sliders) {
      const pts=config.weights[key];
      input.value=value.value=pts;
      const fraction=sum?pts/sum:Number(key==='neutral');
      stripe.style.flexGrow=fraction;
      share.textContent=fraction.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1});
    }
    for(const {i,output,controls} of teams) {
      const strength=bo=>(current.probabilities[bo][i].reduce((a,b)=>a+b,0)-.5)/7;
      const fmt=bo=>strength(bo).toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1});
      output.textContent='MD3 '+fmt(3)+' · MD5 '+fmt(5);
      for(const {key,range,val} of controls) {
        range.value=config[key][i];
        val.textContent=range.value+(key==='trust'?'%':' p.p.');
      }
    }
    const review=mixReview(config,e.teams,true);
    review.open = changes.querySelector('details')?.open && !review.hidden;
    changes.replaceChildren(...(review.hidden ? [] : [review]));
    onChange(current,write);
  }
  for(const key of bases) {
    const row=el('div','','mix-row mix-'+key), stripe=el('span','','mix-'+key);
    bar.append(stripe);
    const available=models.some(m=>m.id===key);
    const label=el('label',names[key]+(available?'':' · Em preparação')),input=el('input'),entry=el('div','','mix-entry'),value=el('input'),share=el('span','','mix-share');
    input.type='range'; value.type='number'; label.htmlFor=input.id='po-weight-'+key;
    for(const field of [input,value]) {
      field.min=0; field.max=100; field.step=1; field.disabled=!available;
      field.setAttribute('aria-label',names[key]+(field===input?' · peso':' · pontos'));
      field.oninput=()=>{
        if(!field.value || !field.validity.valid)return;
        config.weights[key]=Number(field.value); update();
      };
      field.onchange=()=>{field.value=config.weights[key];};
    }
    entry.append(value,el('small','pts'));
    row.append(label,input,entry,share); panel.append(row);
    sliders.push({key,input,value,share,stripe});
  }
  panel.append(el('h3','Força por equipe'),el('p','Média contra as outras sete equipes. Abra um time para ajustar a confiança e o desempenho. A confiança em 0% usa a média do grupo. O ajuste atua nos modelos competitivos e preserva a parcela neutra.','hint'));
  panel.append(changes);
  for(const [i,t] of e.teams.entries()) {
    const item=el('details'),summary=el('summary'),img=new Image(28,28),output=el('span','','hint'), controls=[];
    img.src=teamMark(t.logo);img.alt='';
    summary.append(img,el('strong',t.name),output); item.append(summary);
    for(const [key,name,lo,hi] of [['trust','Confiança',0,100],['bonus','Ajuste',-15,15]]) {
      const label=el('label',name),range=el('input'),val=el('b');
      range.type='range';range.min=lo;range.max=hi;
      range.setAttribute('aria-label',t.name+' · '+name);
      range.oninput=()=>{config[key][i]=Number(range.value);update();};
      label.append(range,val);item.append(label);controls.push({key,range,val});
    }
    teams.push({i,output,controls});panel.append(item);
  }
  reset.onclick=()=>{config=newMix(models);update();};
  const form=el('form','','po-actions'),nick=el('input'),save=el('button','Salvar modelo','outline');
  nick.required=true;nick.placeholder='Seu nick';nick.maxLength=32;nick.setAttribute('aria-label','Nick do modelo');
  form.append(nick,save,link);panel.append(form,msg);
  const dlg=el('dialog','','save-confirm'),confirm=el('button','Confirmar e salvar','primary'),cancel=el('button','Voltar','outline'),question=el('h3');
  dlg.setAttribute('aria-label','Confirmar modelo');
  dlg.append(question,el('p',models.some(m=>m.id==='study')?'Este modelo avulso ficará público imediatamente.':'O Modelo IA ainda está em preparação. Este modelo avulso ficará público imediatamente e manterá a IA com peso zero.'),cancel,confirm);
  if (!e.picksOpen) {save.disabled=true;save.textContent='Envio fechado';}
  panel.append(dlg);cancel.onclick=()=>dlg.close();
  form.onsubmit=ev=>{
    ev.preventDefault();
    if(!nick.value.trim() || save.disabled)return;
    question.textContent='Salvar o modelo como “'+nick.value.trim()+'”?';dlg.showModal();cancel.focus();
  };
  const api='/api/models',phase='?stage='+e.id;
  confirm.onclick=async()=>{
    if(!dlg.open || save.disabled)return;
    dlg.close();save.disabled=true;msg.textContent='Conferindo o registro…';
    const settings={editionVersion:e.editionVersion,configuration:current.configuration,modelVersion:current.version};
    const signature=JSON.stringify([nick.value.trim(),settings]);
    if(attempt?.signature!==signature)attempt={id:crypto.randomUUID(),signature};
    try {
      const r=await fetch(api+phase,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),
        body:JSON.stringify({id:attempt.id,nick:nick.value.trim(),settings})});
      const data=await r.json();if(!r.ok)throw Error(data.message);
      const saved=await read(data.id);
      if(saved.modelVersion!==settings.modelVersion || JSON.stringify(saved.configuration)!==JSON.stringify(settings.configuration)) throw Error('Registro não confirmado.');
      msg.textContent='Modelo de '+saved.nick+' salvo e conferido.';await load();
    } catch(err){msg.textContent='Não foi possível confirmar o modelo. '+err.message;}
    finally {save.disabled=false;}
  };
  async function read(id) {
    const res=await fetch(api+'/'+encodeURIComponent(id)+phase,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!res.ok)throw Error('Consulta indisponível.');
    return res.json();
  }
  let page=0, sequence=0;
  function updateAccess(info) {
    save.disabled = !info.picksOpen;
    save.textContent = info.picksOpen ? 'Salvar modelo' : 'Envio fechado';
    if (community.dataset.sealed === 'true' && info.status === 'locked') void load();
  }
  async function load(n=0) {
    const token=++sequence;
    const title=el('h2','Modelos da galera');
    community.replaceChildren(title,el('p','Modelos avulsos são públicos desde o envio. Os modelos dos cartões aparecem após o fechamento da fase.','hint'));
    try {
      const res=await fetch(api+phase+'&page='+n,{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!res.ok)throw Error();
      const data=await res.json();
      if (token!==sequence) return;
      community.dataset.sealed=String(data.sealed);page=n;
      if(!data.models.length)community.append(el('p','Ainda não há modelos registrados nos playoffs.','hint'));
      for(const item of data.models) {
        const row=el('details'),summary=el('summary',originLabel(item.source,item.nick)),body=el('div');
        row.append(summary,body);community.append(row);
        row.ontoggle=async()=>{
          if(!row.open || body.childNodes.length)return;
          body.textContent='Carregando…';
          try {
            const saved=await read(item.id),c=saved.configuration;
            body.replaceChildren(el('p',(names[saved.model]||'Modelo')+' · '+(saved.modelVersion||'Sem previsão'),'hint'));
            if(saved.model!=='custom')return;
            body.append(el('p',mixDescription(c)),mixReview(c,saved.seriesModel.teamIds.map(id=>e.teams.find(t=>t.id===id)),true));
            if(saved.editionVersion!==e.editionVersion || customModel(e,models,c)?.version!==saved.modelVersion)return;
            const copy=el('button','Copiar para o meu rascunho','outline');
            copy.onclick=()=>{config=structuredClone(c);update();panel.closest('.model-guide').open=true;panel.scrollIntoView({block:'start'});};
            body.append(copy);
          }catch {body.textContent='Não foi possível consultar o modelo.';}
        };
      }
      for(const [text,delta] of [['Anterior',-1],['Próxima',1]])if(delta<0?page>0:data.hasMore){
        const b=el('button',text,'outline');b.onclick=()=>load(page+delta);community.append(b);
      }
    } catch {community.append(el('p','Consulta indisponível. Reabra a aba para tentar novamente.'));}
  }
  update(false);
  return {panel,community,load,link,updateAccess};
}
