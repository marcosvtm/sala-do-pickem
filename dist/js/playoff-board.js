import { mixReview } from './config-review.js';
import { lockedRow, ownEntries, nextRead } from './card-privacy.js';
import { names as modelNames, mixDescription } from './playoff-models.js';
import { editKey } from './card-access.js';
import { teamMark } from './team-mark.js';

const names = {q1:'Quarta 1',q2:'Quarta 2',q3:'Quarta 3',q4:'Quarta 4',s1:'Semi 1',s2:'Semi 2',final:'Final',bronze:'3º lugar'};
const states = {pending:'Em aberto',possible:'Vivo',hit:'Acertou',miss:'Errou',unknown:'Em revisão',unpicked:'Sem pick'};
function el(tag,text,cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

export function playoffBoard(phase,root,active) {
  if (!document.querySelector('link[href="/playoff-sections.css"]')) {
    const css = el('link'); css.rel = 'stylesheet'; css.href = '/playoff-sections.css'; document.head.append(css);
  }
  root.className = 'panel po-standings';
  const heading = el('div','','panel-title'), refresh = el('button','Atualizar','outline');
  heading.append(el('h2','Classificação dos Playoffs'),refresh);
  const info = el('p','','hint'), list = el('div'), pages = el('div','','po-actions');
  info.role = 'status';
  const prev = el('button','Anterior','outline'), next = el('button','Próxima','outline');
  prev.hidden = next.hidden = true;
  pages.append(prev,next);
  root.replaceChildren(heading,info,list,pages);
  let controller, timer, page = 0, signature, focus;
  const opened = new Set();
  function pause() { clearTimeout(timer); controller?.abort(); }
  function row(card,teams,canEdit) {
    if (card.sealed) {
      const entry = lockedRow(card);
      entry.open = opened.has(card.id) || card.id === focus;
      entry.ontoggle = () => entry.open ? opened.add(card.id) : opened.delete(card.id);
      return entry;
    }
    const entry = el('details'), summary = el('summary');
    entry.id = card.id;
    entry.open = opened.has(card.id) || card.id === focus;
    entry.ontoggle = () => entry.open ? opened.add(card.id) : opened.delete(card.id);
    summary.append(el('b',card.place ? card.place+'º' : '—'),el('strong',card.nick),
      el('b',card.owner ? 'Seu cartão' : card.points == null ? 'Em revisão' : card.points+' / 15 pts'));
    entry.append(summary);
    const grid = el('div','','po-pick-grid');
    for (const [key,label] of Object.entries(names)) {
      const pick = card.settings?.picks?.[key], team = teams.get(pick);
      const item = el('div'), state = card.score?.positions?.[key] ?? (card.owner ? (pick ? 'pending' : 'unpicked') : 'unknown');
      const mark = el('span');
      if (team) {
        const img = new Image(26,26); img.src = teamMark(team.logo); img.alt = '';
        mark.append(img,el('strong',team.short)); mark.title = team.name;
      } else mark.textContent = '—';
      item.dataset.status = state;
      item.append(el('small',label),mark,el('small',states[state])); grid.append(item);
    }
    const actions = el('div','','po-actions');
    const source = modelNames[card.settings?.model] ?? 'Modelo em revisão';
    if(card.settings?.model==='custom') actions.append(el('span',mixDescription(card.settings.configuration),'hint'),
      mixReview(card.settings.configuration,(card.settings.seriesModel?.teamIds ?? [...teams.keys()]).map(id=>teams.get(id)),true));
    actions.append(el('span',source+' · Revisão '+card.revision,'hint'));
    const shared = el('a','Link do cartão');
    shared.href = '/ranking?fase=playoffs#'+encodeURIComponent(card.id);
    actions.append(shared);
    if (canEdit && editKey(phase,card.id)) {
      const edit = el('a','Editar cartão'); edit.href = '/?fase=playoffs&editar='+encodeURIComponent(card.id);
      actions.append(edit);
    }
    entry.append(grid,actions);
    return entry;
  }
  async function load() {
    pause();
    const req = controller = new AbortController();
    refresh.disabled = true;
    let delay = 60000;
    try {
      const query = focus ? 'focus='+encodeURIComponent(focus) : 'page='+page;
      const get = async path => {
        const r = await fetch(path,{cache:'no-store',signal:AbortSignal.any([req.signal,AbortSignal.timeout(10000)])});
        if (!r.ok) throw Error();
        return r.json();
      };
      const [data,edition] = await Promise.all([get('/api/cards?stage='+phase.id+'&'+query),get('/api/playoffs/edition')]);
      await ownEntries(phase,data,req.signal);
      delay = nextRead(data);
      if (!active() || req.signal.aborted) return;
      if (data.editionVersion !== edition.editionVersion) throw Error();
      const teams = new Map(edition.teams.map(t=>[t.id,t]));
      page = data.page;
      prev.hidden = !page; next.hidden = !data.hasMore;
      const editable = data.serverTime < data.closesAt && !data.writesPaused;
      info.textContent = data.sealed ? (data.writesPaused ? 'Envio pausado. ' : '') + 'Os palpites serão revelados após o fechamento das inscrições.' : (data.finished ?? 0)+' de 8 resultados oficiais · 2 pontos por acerto nas quartas, semis e final. O bronze vale 1 ponto.' +
        (data.stale ? ' Última leitura disponível.' : '') + (editable ? ' Inscrições abertas.' : '');
      const sig = JSON.stringify([data.cards.map(c=>[c.id,c.nick,c.sealed,c.owner,c.revision,c.place,c.points,c.score]),editable]);
      if (signature !== sig) {
        list.replaceChildren(...data.cards.map(c=>row(c,teams,editable)));
        if (!data.cards.length) list.append(el('p','Ainda não há cartões registrados nos playoffs.'));
        signature = sig;
      }
      if (focus) {
        const target = document.getElementById(focus);
        if (target && list.contains(target)) { target.open = true; target.scrollIntoView({block:'nearest'}); }
        else info.textContent += ' Cartão não encontrado.';
        focus = null;
      }
    } catch {
      if (!req.signal.aborted) info.textContent = 'Falha ao atualizar os cartões. Tente novamente.';
    } finally {
      if (req === controller && active() && !req.signal.aborted) {
        refresh.disabled = false;
        timer = setTimeout(()=>{ if (!document.hidden) load(); },delay);
      }
    }
  }
  window.addEventListener('pageshow',e=>{if(e.persisted && active()) load();});
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden && active()) load(); });
  refresh.onclick = load;
  prev.onclick = () => { if (page > 0) { page--; load(); } };
  next.onclick = () => { page++; load(); };
  return {pause,show(id){ focus = id; load(); }};
}
