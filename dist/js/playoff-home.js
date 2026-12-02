import { PLAYOFF_POSITIONS, advancePlayoffTeam, analyzePlayoffs, normalizePlayoffDraft, playoffSeats, validPlayoffCard, validQuarterfinals } from './playoffs.js';
import { bindPlayoffDrag } from './playoff-drag.js';
import { phasePath } from './major-phases.js';
import { bindSaving } from './save-card.js';
import { editKey, readReceipt, readTabDraft } from './card-access.js';

const id = 'sg26-playoffs';
const names = { q1:'Quarta 1', q2:'Quarta 2', q3:'Quarta 3', q4:'Quarta 4',
  s1:'Semifinal 1', s2:'Semifinal 2', final:'Final', bronze:'3º Lugar' };
const percent = new Intl.NumberFormat('pt-BR', { style:'percent', maximumFractionDigits:1 });

function element(tag, cls, label) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (label) el.textContent = label;
  return el;
}
function button(cls, label) {
  const el = element('button', cls, label);
  el.type = 'button';
  return el;
}
function logo(team) {
  const image = element('img');
  image.dataset.crest = team.id;
  image.alt = '';
  image.draggable = false;
  image.src = '/assets/' + encodeURIComponent(team.logo);
  return image;
}
function readDraft(key, storage) {
  try { return JSON.parse(storage.getItem(key)); } catch { return null; }
}

// Mounted only for a reviewed, released edition. The home owns the banner and phase navigation.
export async function startPlayoffHome(view, swissTemplate) {
  const response = await fetch('/api/playoffs/edition', { cache:'no-store', signal:AbortSignal.timeout(12000) });
  if (!response.ok) throw Error('Chave indisponível.');
  const stage = await response.json();
  const teams = new Map(stage.teams?.map(team => [team.id, team]));
  if (stage.id !== id || stage.status === 'preparing' || !validQuarterfinals(stage.quarters) ||
      !stage.quarters.flat().every(team => teams.has(team))) throw Error('Edição indisponível.');
  if (!document.querySelector('link[href="/playoff-home.css"]')) {
    const link = element('link');
    link.rel = 'stylesheet'; link.href = '/playoff-home.css';
    document.head.append(link);
  }
  const board = view.dashboard.querySelector('.board'), sim = view.dashboard.querySelector('.evaluation');
  board.classList.add('playoff-board');
  const $ = key => view.dashboard.querySelector('#' + key) || view.deadline.querySelector('#' + key);
  board.querySelector('[data-card-title]').textContent = 'Chave dos Playoffs';
  board.querySelector('[data-card-status]').textContent = 'Toque no vencedor ou arraste o escudo até a fase desejada.';
  sim.querySelector('[data-simulation-title]').textContent = 'Simulação dos Playoffs';
  sim.querySelector('[data-model-status]').textContent = 'Acerte duas quartas, uma semifinal e o campeão.';
  const receipt = readReceipt(stage);
  const editId = view.entry.searchParams.get('editar');
  let editing;
  if (editId) {
    if (!editKey(stage, editId)) throw Error('Use o navegador que registrou este cartão.');
    const res = await fetch(phasePath('/api/cards/' + encodeURIComponent(editId), id),
      { cache:'no-store', headers:{'X-Card-Key':editKey(stage, editId)} });
    if (!res.ok) throw Error('Cartão indisponível.');
    editing = await res.json();
    if (!editing.owner || editing.settings?.stage !== id) throw Error('Cartão incompatível.');
  }
  const draftKey = editing ? 'edit-draft:' + id + ':' + editId : id;
  const tabDraft = !editing && readTabDraft(stage, receipt?.token);
  const editDraft = editing && readDraft(draftKey,sessionStorage);
  const stored = editing ? (editDraft?.revision === editing.revision ? editDraft.settings : editing.settings)
    : tabDraft?.settings ?? readDraft(draftKey,localStorage);
  const initial = stored?.editionVersion === stage.editionVersion ? stored : null;
  let picks = normalizePlayoffDraft(stage.quarters, initial?.picks);
  let model = stage.simulationAvailable ? stage.model : null;
  let selected = initial?.model ?? model?.id ?? 'manual';
  let version = initial ? initial.modelVersion ?? null : model?.version ?? null;
  let refreshSave, closed = false;
  function state() {
    return { stage:id, rulesVersion:stage.rulesVersion, acceptedRulesVersion:stage.rulesVersion,
      editionVersion:stage.editionVersion, picks:{...picks}, model:selected, modelVersion:version };
  }
  function persist() {
    try {
      if (editing) sessionStorage.setItem(draftKey,JSON.stringify({revision:editing.revision,settings:state()}));
      else localStorage.setItem(draftKey, JSON.stringify(state()));
    } catch {}
  }

  const tree = element('div','po-tree'), slots = new Map();
  const rounds = [
    ['Quartas','MD3',['q1','q2','q3','q4']], ['Semifinais','MD3',['s1','s2']],
    [names.final,'MD5',['final']], [names.bronze,'MD3',['bronze']],
  ];
  for (const [name, format, positions] of rounds) {
    const group = element('section','po-round po-' + positions[0]);
    const heading = element('h3');
    if (positions[0] === 'final') {
      const trophy = element('span','po-trophy');
      trophy.setAttribute('aria-hidden','true');
      heading.append(trophy);
      heading.dataset.destination = 'champion';
      heading.title = 'Arraste um escudo até a taça para escolher o campeão';
    }
    heading.append(name + ' ', element('small','',format));
    const list = element('div','po-list');
    for (const pos of positions) {
      const slot = element('div','po-slot');
      slot.dataset.pos = pos;
      if (pos !== 'final') slot.dataset.destination = pos;
      slots.set(pos, slot); list.append(slot);
    }
    group.append(heading, list); tree.append(group);
    if (positions.length > 1) {
      const mirror = heading.cloneNode(true);
      mirror.className = 'po-mirror-heading'; mirror.setAttribute('aria-hidden','true');
      group.append(mirror);
    }
    if (positions[0] === 'final') group.dataset.destination = 'final';
  }
  const champion = element('section','po-champion');
  champion.dataset.destination = 'champion';
  champion.setAttribute('aria-label','Campeão escolhido');
  const wreath = element('div','po-wreath'), championName = element('b');
  champion.append(element('h3','','Seu campeão'),wreath,championName);
  tree.querySelector('.po-bronze').before(champion);
  const announcement = element('p','hint po-feedback');
  announcement.setAttribute('role','status');
  const dialog = element('dialog','save-confirm po-choose');
  dialog.setAttribute('aria-labelledby','poChoiceTitle');
  const title = element('h3'); title.id = 'poChoiceTitle';
  const options = element('div','po-options');
  const cancel = button('text-btn','Voltar');
  cancel.onclick = () => dialog.close();
  dialog.append(title,options,cancel);
  board.append(tree,announcement,dialog);
  for (const key of ['saveCard','saveMessage','checkCardReceipt','confirmCard'])
    board.append(swissTemplate.querySelector('#'+key).cloneNode(true));
  const saveSection = element('details','po-save');
  const summary = element('summary','','Salvar cartão');
  $('saveCard').before(saveSection);
  saveSection.append(summary,$('saveCard'));
  const intro = $('saveCard').querySelector('p');
  intro.replaceChildren('Seu nick e suas escolhas ficam públicos no ', intro.querySelector('a'), '.');
  const rule = element('label','po-accept');
  const consent = element('input'); consent.type = 'checkbox';
  rule.append(consent,' Li e aceito o ');
  const ruleLink = element('a','','regulamento ' + stage.rulesVersion);
  ruleLink.href = '/regulamento.html'; ruleLink.target = '_blank'; ruleLink.rel = 'noopener';
  rule.append(ruleLink, '.'); $('confirmNickHint').after(rule);
  $('confirmCardStudy').textContent = 'O estudo dos playoffs ainda está em preparação. Suas escolhas serão registradas como manuais.';

  const modelLabel = element('label','','Modelo em destaque');
  const selector = element('select'); selector.id = 'playoffsModel'; modelLabel.htmlFor = selector.id;
  const suggest = button('outline po-suggest','Sugerir cartão');
  const metric = element('div','big'), explanation = element('p','hint');
  const bronzeLine = element('div','po-metric'), bronzeValue = element('b');
  bronzeLine.append('Chance de acertar o 3º lugar',bronzeValue);
  sim.append(modelLabel, selector, suggest, metric, explanation, bronzeLine);
  let recommendation;
  function renderSimulation() {
    selector.replaceChildren(new Option('Escolha manual','manual'));
    if (model) selector.add(new Option(model.name || 'Modelo dos playoffs', model.id));
    if (selected !== 'manual' && (model?.id !== selected || model.version !== version)) {
      const historical = new Option('Edição salva · ' + version, 'saved');
      historical.disabled = true; selector.add(historical);
    }
    selector.value = selected === 'manual' ? selected : model?.id === selected && model.version === version ? selected : 'saved';
    selector.disabled = !model && selected === 'manual';
    const analysis = selector.value !== 'manual' && selector.value !== 'saved' && model
      ? analyzePlayoffs(stage.quarters,model,picks) : null;
    recommendation = analysis?.recommendation;
    suggest.disabled = closed || !recommendation;
    metric.hidden = !analysis?.card;
    metric.textContent = analysis?.card ? percent.format(analysis.card.jointProbability) : '';
    bronzeLine.hidden = !analysis?.card || !picks.bronze;
    bronzeValue.textContent = bronzeLine.hidden ? '' : percent.format(analysis.card.bronzeProbability);
    explanation.textContent = analysis?.card ? 'Chance de cumprir os três desafios no mesmo torneio.'
      : analysis ? 'Complete a chave para calcular a chance do seu cartão.'
      : model ? 'Selecione o modelo para simular este cartão.' : 'As probabilidades aparecerão quando o estudo dos playoffs estiver disponível.';
  }
  function renderSlot(pos) {
    const slot = slots.get(pos), candidates = playoffSeats(stage.quarters,picks,pos);
    const match = element('div','po-match');
    match.setAttribute('role','group'); match.setAttribute('aria-label',names[pos]);
    for (const team of candidates) {
      const row = button('po-team');
      row.disabled = closed || !team;
      if (team) {
        row.dataset.team = team;
        row.append(logo(teams.get(team)),element('span','po-team-name',teams.get(team).name));
        row.setAttribute('aria-pressed',String(team === picks[pos]));
        row.onclick = () => {
          choose(pos, pos === 'bronze' && team === picks.bronze ? null : team);
          slot.querySelector('[data-team="' + CSS.escape(team) + '"]')?.focus();
        };
      } else row.append(element('span','','A definir'));
      match.append(row);
    }
    slot.replaceChildren(match);
  }
  function render() {
    for (const key of PLAYOFF_POSITIONS) renderSlot(key);
    const winner = teams.get(picks.final);
    wreath.replaceChildren(...(winner ? [logo(winner)] : []));
    championName.textContent = winner?.name || 'A definir';
    renderSimulation(); refreshSave?.();
  }
  function choose(pos,team) {
    if (closed) return;
    updateDraft(normalizePlayoffDraft(stage.quarters, { ...picks, [pos]:team }), pos, '');
  }
  function updateDraft(next, pos, message) {
    const before = picks;
    picks = next;
    const cleared = PLAYOFF_POSITIONS.filter(key => key !== pos && before[key] && !picks[key]);
    announcement.textContent = [message, cleared.length ? 'Escolha novamente: ' + cleared.map(key => names[key]).join(' e ') + '.' : ''].filter(Boolean).join(' ');
    persist(); render();
  }
  const cancelDrag = bindPlayoffDrag(tree, {
    enabled: () => !closed && view.active(),
    routes: team => new Map([...PLAYOFF_POSITIONS,'champion'].map(pos =>
      [pos, advancePlayoffTeam(stage.quarters,picks,team,pos)])),
    drop(team,pos) {
      const next = advancePlayoffTeam(stage.quarters,picks,team,pos);
      if (!next) return;
      const destination = pos === 'champion' ? 'campeão' : names[pos];
      updateDraft(next,pos,teams.get(team).name + ' · ' + destination + '.');
    },
  });
  selector.onchange = () => {
    selected = selector.value; version = selected === 'manual' ? null : model.version;
    if (!closed) persist();
    render();
  };
  suggest.onclick = () => {
    if (closed || !recommendation) return;
    const proposed = { ...recommendation.picks };
    title.textContent = 'Cartão sugerido'; options.replaceChildren();
    for (const [round,,positions] of rounds) {
      const detail = element('p');
      detail.append(element('b','',round), ' · ' + positions.map(pos => teams.get(proposed[pos]).name).join(', '));
      options.append(detail);
    }
    const apply = button('primary','Aplicar ao rascunho');
    apply.onclick = () => {
      dialog.close();
      if (closed) return;
      picks = proposed; persist(); render();
      announcement.textContent = 'Sugestão aplicada ao rascunho.';
    };
    options.append(apply); dialog.showModal();
  };
  render();
  refreshSave = bindSaving(state,stage,receipt,nick => {
    summary.textContent = nick ? 'Registro de ' + nick : 'Salvar cartão';
  },editing,value => {
    closed = value; saveSection.hidden = closed;
    if (closed) { cancelDrag(); if (dialog.open) dialog.close(); }
    render();
  },$,tabDraft?.revision,{
    hasPicks:draft => Object.values(draft.picks).some(Boolean),
    complete:draft => validPlayoffCard(stage.quarters,draft.picks),
    studyAvailable:() => Boolean(model),
    consent,
    availableModel:(key,draft) => key === 'manual' ||
      Boolean(model && key === model.id && draft.modelVersion === model.version),
  });
  let loading = false;
  async function refreshModel() {
    if (model || loading || closed || !view.active() || document.hidden) return;
    loading = true;
    try {
      const r = await fetch('/api/playoffs/edition',{cache:'no-store',signal:AbortSignal.timeout(8000)});
      const next = r.ok && await r.json();
      if (next?.editionVersion === stage.editionVersion && next.simulationAvailable && next.model) {
        model = next.model; render();
      }
    } catch {} finally { loading = false; }
  }
  document.addEventListener('phase-card-writes', e => { if (e.detail.id === id) refreshModel(); });
  return { pause() { cancelDrag(); if (dialog.open) dialog.close(); if ($('confirmCard').open) $('confirmCard').close(); },
    resume() { refreshSave(); refreshModel(); } };
}
