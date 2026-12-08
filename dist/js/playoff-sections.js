import { editor } from './playoff-editor.js';
import { savedModel, names } from './playoff-models.js';
import { phaseAgenda } from './phase-agendas.js';
import { readReceipt } from './card-access.js';
import { playoffModelIssue } from './playoffs.js';
import { teamMark } from './team-mark.js';

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
async function read(path) {
  const r = await fetch(path, { cache:'no-store', signal:AbortSignal.timeout(9000) });
  if (!r.ok) throw Error('Consulta indisponível');
  return r.json();
}
function modelsOf(edition) {
  return (edition.models ?? [edition.model]).filter(m => m && !playoffModelIssue(edition.quarters, m));
}

function showModels(root, edition) {
  const models = modelsOf(edition);
  const descriptions={
    neutral:'Cada equipe tem 50% de chance de vencer a série em MD3 e MD5.',
    vrs:'Compara os pontos das oito equipes no ranking global da Valve de 07/12.',
    hltv:'Usa a distância relativa entre posições no ranking mundial da HLTV de 07/12.',
    elo:'Atualiza a força das equipes com as 99 séries suíças. Reencontros e circuitos isolados pesam menos.'
  };
  const list = el('div', '', 'po-model-list');
  for (const model of models) {
    const tile = el('a', '', 'model-tile');
    tile.href = '/?fase=playoffs&modelo=' + encodeURIComponent(model.id);
    tile.append(el('strong', model.name), el('span',descriptions[model.id] ?? 'Usa as previsões de série do estudo dos playoffs em MD3 e MD5.'),
      el('small','Usar no cartão'));
    list.append(tile);
  }
  if (!models.some(m => m.id === 'study')) {
    const pending = el('div', '', 'model-tile');
    pending.setAttribute('aria-disabled','true');
    pending.append(el('strong','Modelo IA'),el('span','O estudo dos playoffs ainda não foi integrado. Você já pode preencher o cartão manualmente.'),el('small','Em preparação'));
    list.append(pending);
  }
  const ready=models.some(m=>m.id==='vrs');
  if(ready) {
    const tile=el('a','','model-tile');
    tile.href='/?fase=playoffs&modelo=custom';
    tile.append(el('strong',names.custom),el('span','Combine modelos e ajuste a força das oito equipes no painel abaixo.'),el('small','Usar no cartão'));
    list.append(tile);
  }
  const info = el('section','','panel');
  info.append(el('h2','Como funciona a sugestão'),
    el('p','A sugestão procura a maior chance de acertar, no mesmo torneio, pelo menos duas quartas, uma semifinal e o campeão. O bronze é calculado à parte e vale um ponto no ranking.'));
  if(ready) {
    const details=el('details');
    details.append(el('summary','Como estimamos MD3 e MD5'),
      el('p','Quartas, semifinais e terceiro lugar são MD3. A final é MD5. Para a Valve e a Forma recente, calculamos a chance por mapa que reproduz a MD3. Na HLTV, usamos diretamente a estimativa por mapa.'),
      el('p','A projeção supõe mapas independentes com uma chance constante. Não considera os vetos nem foi calibrada separadamente em finais MD5. A mistura combina as chances da série já calculadas para cada formato.'));
    for(const m of models.filter(m=>descriptions[m.id] && m.id!=='neutral')) {
      const a=el('a',m.name+' ↗');a.href=m.source;a.target='_blank';a.rel='noopener noreferrer';
      const line=el('p','','hint');line.append(a,' · '+m.version);details.append(line);
    }
    info.append(details);
  }
  const study = models.find(m => m.id === 'study');
  if (study && /^https:\/\//.test(study.source)) {
    const link = el('a','Leia o estudo dos playoffs');
    link.href = study.source; link.target = '_blank'; link.rel = 'noopener noreferrer';
    info.append(link);
  }
  const duel = el('section','','panel');
  duel.append(el('h2','Compare duas equipes'));
  const fields = el('div','','po-duel');
  const controls = ['Equipe 1','Equipe 2','Formato'].map((name,i) => {
    const label = el('label',name), select = el('select');
    if (i === 2) select.append(new Option('MD3','3'),new Option('MD5','5'));
    else for (const t of edition.teams) select.add(new Option(t.name,t.id));
    select.selectedIndex = i === 1 ? 1 : 0;
    label.append(select); fields.append(label); return select;
  });
  const chances = el('div');
  chances.setAttribute('aria-live','polite');
  let personal;
  function compare() {
    const [a,b,format] = controls.map(c => c.value);
    chances.replaceChildren();
    if (a === b) return chances.append(el('p','Selecione duas equipes diferentes.'));
    for (const model of personal?[...models,personal]:models) {
      const ids = model.teamIds, pair = el('div','','po-duel-result');
      const summary = ['MD' + format];
      pair.append(el('strong',model.name));
      for (const [x,y] of [[a,b],[b,a]]) {
        const t = edition.teams.find(team => team.id === x), mark = new Image(24,24);
        mark.alt = ''; mark.src = teamMark(t.logo);
        const p = model.probabilities[format][ids.indexOf(x)][ids.indexOf(y)];
        const team = el('span');
        const value = p.toLocaleString('pt-BR',{ style:'percent',maximumFractionDigits:1 });
        summary.push(t.name);
        team.append(mark, el('span',t.short),el('b',value));
        pair.append(team);
      }
      pair.setAttribute('role','group');
      pair.setAttribute('aria-label',summary.join(' · '));
      chances.append(pair);
    }
  }
  fields.onchange = compare;
  compare();
  duel.append(fields,chances);
  if(ready) {
    const mix=editor(edition,models,m=>{personal=m;compare();});
    root.replaceChildren(list,mix.panel,duel,info,mix.community);
    void mix.load();
  } else root.replaceChildren(list,...(models.length ? [duel,info] : []));
}

export async function startPlayoffSections(phase, view) {
  let edition = await read('/api/playoffs/edition');
  if (edition.id !== phase.id || edition.quarters?.length !== 4) throw Error('Chave ainda indisponível');
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/playoff-sections.css';
  if (!document.querySelector('link[href="/playoff-sections.css"]')) document.head.append(css);
  const models = el('div','','po-models'), matches = el('div','','po-matches');
  models.dataset.page = '/modelos'; matches.dataset.page = '/partidas';
  view.root.replaceChildren(models,matches);
  let rendered=false;
  document.addEventListener('card-receipt-changed',()=>{rendered=false;});
  const board = el('div');
  const msg = el('p','','hint');
  msg.hidden = true;
  let axis, pending, feed, card, paused = false, refreshing = false;
  function data() {
    const keys = ['q1','q2','q3','q4','s1','s2','bronze','final'];
    const games = feed?.schedule || [];
    const order = g => g.round === 1 ? g.slot - 1 : g.round === 2 ? 3 + g.slot : g.round + 3;
    const teamId = i => i == null ? null : feed.teams?.[i]?.id;
    const matches = games.map(g => ({ ...g, position:keys[order(g)], teamIds:[teamId(g.a),teamId(g.b)] }));
    const available = modelsOf(edition);
    const model = card ? card.frozen : (available.find(m=>m.id==='study') || available[0] || null);
    return { edition, teams:edition.teams, matches, results:feed?.winners || {}, model, card:card || null };
  }
  const agenda = phaseAgenda(phase, { expanded:true, follow:()=> !paused && !matches.hidden, onFeed(next) {
    if (next.editionVersion !== edition.editionVersion) throw Error('Edição incompatível');
    if (!next.winners || Object.entries(feed?.winners || {}).some(([key,team]) => next.winners[key] !== team)) {
      msg.hidden = false; msg.textContent = 'Resultados em conferência. A última chave confirmada foi preservada.';
      throw Error('Aguardando confirmação da chave.');
    }
    feed = next;
    msg.hidden = !next.stale;
    msg.textContent = 'Última agenda conhecida. Aguardando nova leitura da PGL.';
    const {matches, results} = data();
    axis?.update({matches,results});
  }});
  matches.append(board,msg,agenda);
  async function checkCard() {
    const token = readReceipt(phase)?.token;
    if (!token) { card = null; axis?.update({card:null,model:data().model}); return; }
    try {
      const saved = await read('/api/cards/' + encodeURIComponent(token) + '?stage=' + phase.id);
      const s = saved.settings;
      card = s?.editionVersion === edition.editionVersion ? { nick:saved.nick, picks:s.picks, frozen:savedModel(edition,s), model:s.model, modelVersion:s.modelVersion } : null;
    } catch { card = null; }
    axis?.update({card, model:data().model});
  }
  async function resume() {
    paused = false;
    matches.hidden = view.path !== '/partidas'; models.hidden = !matches.hidden;
    if (matches.hidden) { if(!rendered){showModels(models,edition);rendered=true;} return; }
    if (!axis) {
      pending ??= import('./playoff-axis.js');
      const { mountPlayoffAxis } = await pending;
      if (paused || matches.hidden || axis) return;
      axis = mountPlayoffAxis(board, data());
    }
    // Render the bracket immediately, even when the public feed or the receipt is slow.
    void agenda.refreshAgenda();
    void checkCard();
  }
  async function refresh({detail}) {
    if (paused || refreshing || detail?.id !== phase.id) return;
    if (modelsOf(edition).some(m => m.id === 'study') && detail.editionVersion === edition.editionVersion) return;
    refreshing = true;
    try {
      const next = await read('/api/playoffs/edition');
      if (next.editionVersion === edition.editionVersion && JSON.stringify(next.models) !== JSON.stringify(edition.models)) {
        edition = next; rendered=false; if(!models.hidden){showModels(models,edition);rendered=true;} axis?.update(data());
      }
    } catch { /* preserve the last valid edition */ }
    finally { refreshing = false; }
  }
  document.addEventListener('phase-card-writes',refresh);
  await resume();
  return { pause(){paused = true;}, resume };
}
