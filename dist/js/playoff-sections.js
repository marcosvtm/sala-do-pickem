import { renderModelTiles, openModelGuide } from './pages.js';
import { editor, nextChoice, rememberChoice } from './playoff-editor.js';
import { savedModel, names, bases } from './playoff-models.js';
import { phaseAgenda } from './phase-agendas.js';
import { editKey, readReceipt, readTabDraft } from './card-access.js';
import { fixtureBrier } from './progress.js';
import { playoffModelIssue, playoffSeats, PLAYOFF_POSITIONS } from './playoffs.js';
import { teamMark } from './team-mark.js';

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
async function read(path,headers) {
  const r = await fetch(path, { headers, cache:'no-store', signal:AbortSignal.timeout(9000) });
  if (!r.ok) throw Error('Consulta indisponível');
  return r.json();
}
function modelsOf(edition) {
  return (edition.models ?? [edition.model]).filter(m => m && !playoffModelIssue(edition.quarters, m));
}

function modelComparison(edition,models) {
  const panel = el('section','','panel community-models');
  const details = el('details'), scores = el('div');
  details.id = 'modelComparison';
  scores.id = 'modelScores';
  scores.setAttribute('aria-live','polite');
  details.append(el('summary','Comparação dos modelos'),
    el('p','O índice de Brier compara a chance prevista para cada série com o resultado oficial. Quanto menor o índice, mais perto a previsão ficou do resultado. A comparação usa as referências congeladas, sem os ajustes pessoais.','lead'),scores);
  panel.append(details);
  let attempt = 0;
  details.ontoggle = async () => {
    const current = ++attempt;
    if (!details.open) return;
    scores.textContent = 'Consultando resultados…';
    try {
      const feed = await read('/api/results?stage=' + edition.id);
      if (attempt !== current) return;
      if (feed.editionVersion !== edition.editionVersion || !feed.winners || feed.stale)
        throw Error('Resultados em conferência');
      const games = [];
      for (const key of PLAYOFF_POSITIONS) {
        const winner = feed.winners[key];
        if (winner == null) continue;
        const [a,b] = playoffSeats(edition.quarters,feed.winners,key);
        if (!a || !b || (winner !== a && winner !== b)) throw Error('Chave incompleta');
        games.push({a,b,winner,bo:key==='final'?5:3});
      }
      if (!games.length) { scores.textContent = 'Aguardando partidas'; return; }
      scores.replaceChildren(el('p',games.length === 1 ? '1 série confirmada' : games.length+' séries confirmadas','hint'));
      for (const model of models) {
        const index = id => model.teamIds.indexOf(id);
        const score = fixtureBrier(model.probabilities,games.map(g=>({
          a:index(g.a),b:index(g.b),winner:index(g.winner),bo:g.bo,
        })));
        const row = el('div',model.name,'duel-row');
        row.append(el('b',score.toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3})));
        scores.append(row);
      }
    } catch {
      if (attempt === current) scores.textContent = 'Resultados em conferência. Reabra a seção para consultar novamente.';
    }
  };
  return panel;
}

function showModels(root, edition) {
  const models = modelsOf(edition);
  const ready = models.some(m => m.id === 'vrs');
  const study = models.find(m => m.id === 'study');
  const descriptions = {
    neutral:'Cada equipe tem 50% de chance de vencer a série, tanto em MD3 quanto em MD5.',
    vrs:'Compara os pontos das oito equipes no ranking global da Valve de 7 de dezembro.',
    hltv:'Compara as posições no ranking mundial da HLTV. A vantagem do favorito cresce em séries mais longas.',
    elo:'Atualiza a força das equipes com as 99 séries suíças. Resultados recentes pesam mais.',
    study:study ? 'Combina o ranking da Valve com a forma recente e considera a frequência dos confrontos entre regiões.' : 'O estudo dos playoffs ainda está em preparação.',
    custom:'Combine as previsões dos modelos e ajuste a força de cada uma das oito equipes.',
  };
  const equivalent = 'Para projetar a final MD5, buscamos a chance por mapa que reproduz a previsão da MD3. Assumimos mapas independentes, com a mesma chance em cada mapa, sem prever vetos.';
  const guides = {
    neutral:['Como funciona o Neutro 50/50',
      'Cada equipe tem a mesma chance em qualquer confronto. Você pode usar este modelo para comparar o efeito das outras previsões sobre o seu cartão.',
      'Para ganhar uma MD3 é preciso vencer dois mapas. Na Grande Final, em MD5, são três. Com equipes de força igual, a chance de vencer a série continua em 50% nos dois formatos.'],
    vrs:['Como os pontos da Valve viram chances de vitória',
      'O modelo usa a diferença de pontos no ranking global de 7 de dezembro. Equipes empatadas têm chances iguais. Uma vantagem de 100 pontos corresponde a 59,7% de chance de vencer uma MD3.',
      'A curva logística usa a diferença de pontos dividida por 255 para a série MD3. ' + equivalent],
    hltv:['Como o Ranking HLTV estima quem vence',
      'O modelo usa as posições mundiais de 7 de dezembro. A distância entre o 1º e o 2º pesa mais que a distância entre o 11º e o 12º, porque o cálculo considera a proporção entre as posições.',
      'Para a equipe A contra B, aplicamos a curva logística a 0,306262 vezes o logaritmo natural da posição de B dividida pela posição de A. Essa é a chance por mapa. O cálculo considera dois mapas vencidos em até três ou, na final, três em até cinco, mantendo a mesma chance em mapas independentes.'],
    elo:['Como a Forma recente mede a força das equipes',
      'O Elo parte do histórico congelado antes do Major e incorpora as 33 séries de cada um dos três Stages. A força anterior perde metade do peso a cada 160 dias. Reencontros e jogos em circuitos com pouco contato entre regiões têm menos influência.',
      'Para a MD3, a curva logística usa a diferença de Elo dividida por 170. ' + equivalent],
    study:['Como o Modelo IA estima quem vence', ...(study ? [
      'O estudo regional combina os pontos da Valve com o Elo ajustado por recência e reencontros. Quando há pouca evidência entre as regiões, a estimativa se aproxima de 50%.',
      'O estudo entrega uma chance de vitória na série para cada um dos 28 pares de equipes em cada formato. A projeção da MD5 parte de uma chance equivalente por mapa. O simulador usa a matriz da série diretamente, sem outra conversão.',
      'A estimativa depende dessas hipóteses. Outros modelos podem apontar favoritos diferentes.'] : [descriptions.study])],
    custom:['Como personalizar seu modelo',
      'A mistura usa as chances de vitória na série de cada modelo para o formato escolhido. Ao abrir uma equipe, você pode ajustar a confiança e dar uma vantagem ou desvantagem sem mudar o peso do Neutro.'],
  };
  const list = el('div','','po-model-list catalog');
  const details = el('section');
  details.setAttribute('aria-label','Detalhes dos modelos');
  const note = el('p','','hint');
  note.hidden = true;
  note.role = 'status';
  const entries = [...bases, ...(ready ? ['custom'] : [])].map(id => ({
    id, label:names[id], text:descriptions[id],
    disabled:id !== 'custom' && !models.some(m => m.id === id),
  }));
  const panels = new Map();
  for (const {id,label,disabled} of entries) {
    const panel = el('details','','model-guide');
    panel.id = 'guide-' + id;
    panels.set(id,panel);
    const [heading,...paragraphs] = guides[id];
    panel.append(el('summary',heading));
    for (const text of disabled && id !== 'study' ? ['Dados em atualização.'] : paragraphs)
      panel.append(el('p',text));
    const model = models.find(m => m.id === id);
    if (model && /^https:\/\//.test(model.source)) {
      const link = el('a',id === 'study' ? 'Leia o estudo dos playoffs' : id === 'elo' ? 'Resultados do Stage 3 na PGL' : 'Consultar ' + label);
      link.href = model.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const line = el('p','','hint');
      const cutoff = new Date(model.cutoff).toLocaleString('pt-BR',{timeZone:'America/Cuiaba',dateStyle:'short',timeStyle:'short'});
      line.append(link,' · Dados até ' + cutoff + ' (Cuiabá) · ' + model.version);
      panel.append(line);
    }
    details.append(panel);
  }
  function activeChoice() {
    const draft = readTabDraft(edition,readReceipt(edition)?.token)?.settings;
    let stored = draft;
    try { stored ??= JSON.parse(localStorage.getItem(edition.id)); } catch {}
    const model = nextChoice(edition) || (stored?.editionVersion === edition.editionVersion ? stored.model : null) || models[0]?.id;
    return entries.some(m => !m.disabled && m.id === model) ? model : null;
  }
  let mix, selected = activeChoice();
  function remember(id) {
    note.hidden = rememberChoice(edition,id);
    if (!note.hidden) note.textContent = 'Não foi possível guardar a seleção nesta aba. Selecione o modelo também na Inicial.';
  }
  function choose(id) {
    remember(id);
    selected = id;
    paint(true);
  }
  function paint(reopen) {
    renderModelTiles(list, entries, selected, choose);
    if (selected) openModelGuide(list, panels.get(selected), selected, reopen);
    if (mix) mix.link.textContent = selected === 'custom' ? 'Em uso no cartão' : 'Usar no cartão';
  }
  const info = el('section','','panel');
  info.append(el('h2','Como funciona a sugestão'),
    el('p','A sugestão procura a maior chance de acertar, no mesmo torneio, pelo menos duas quartas, uma semifinal e o campeão. Entre escolhas empatadas, prioriza a chance de acertar o terceiro lugar. Se o empate persistir, prefere a maior média esperada de pontos. O bronze é opcional e vale um ponto no ranking.'));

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
    mix=editor(edition,models,(m,changed)=>{
      personal=m;
      if (changed && selected==='custom') remember('custom');
      compare();
    },()=>choose('custom'));
    panels.get('custom').append(mix.panel);
    void mix.load();
  }
  root.replaceChildren(list,note,details,...(models.length ? [duel,info] : []),...(mix ? [mix.community] : []),
    ...(models.length ? [modelComparison(edition,models)] : []));
  paint(true);
  return info => {
    if (info) { mix?.updateAccess(info); return; }
    const active = activeChoice();
    if (active !== selected) { selected = active; paint(true); }
  };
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
  let syncCatalog;
  window.addEventListener('pageshow',event=>{
    if (event.persisted && view.active() && !models.hidden) syncCatalog?.();
  });
  document.addEventListener('card-receipt-changed',()=>{syncCatalog=null;});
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
      const key = editKey(phase,token);
      const saved = await read('/api/cards/' + encodeURIComponent(token) + '?stage=' + phase.id,key ? {'X-Card-Key':key} : {});
      const s = saved.settings;
      card = s?.editionVersion === edition.editionVersion ? { nick:saved.nick, picks:s.picks, frozen:savedModel(edition,s), model:s.model, modelVersion:s.modelVersion } : null;
    } catch { card = null; }
    axis?.update({card, model:data().model});
  }
  async function resume() {
    paused = false;
    matches.hidden = view.path !== '/partidas'; models.hidden = !matches.hidden;
    if (matches.hidden) { if (!syncCatalog) syncCatalog=showModels(models,edition); else syncCatalog(); return; }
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
    syncCatalog?.(detail);
    if (modelsOf(edition).some(m => m.id === 'study') && detail.editionVersion === edition.editionVersion) return;
    refreshing = true;
    try {
      const next = await read('/api/playoffs/edition');
      if (next.editionVersion === edition.editionVersion && JSON.stringify(next.models) !== JSON.stringify(edition.models)) {
        edition = next; syncCatalog=null; if(!models.hidden) syncCatalog=showModels(models,edition); axis?.update(data());
      }
    } catch { /* preserve the last valid edition */ }
    finally { refreshing = false; }
  }
  document.addEventListener('phase-card-writes',refresh);
  await resume();
  return { pause(){paused = true;}, resume };
}
