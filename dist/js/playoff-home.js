import { mixReview } from './config-review.js';
import { draftUndo } from './draft-undo.js';
import { comparePlayoffPicks } from './playoff-comparison.js';
import { readMix, nextChoice, rememberChoice } from './playoff-editor.js';
import { customModel, mixDescription } from './playoff-models.js';
import { PLAYOFF_POSITIONS, analyzePlayoffs, normalizePlayoffDraft, playoffSeats, validPlayoffCard, validQuarterfinals } from './playoffs.js';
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
  view.dashboard.classList.add('po-compact');
  board.classList.add('playoff-board');
  const $ = key => view.dashboard.querySelector('#' + key) || view.deadline.querySelector('#' + key);
  board.querySelector('[data-card-title]').textContent = 'Chave dos Playoffs';
  board.querySelector('[data-card-status]').textContent = 'Escolha o vencedor de cada confronto. O bronze é opcional.';
  sim.querySelector('[data-simulation-title]').textContent = 'Simulação dos Playoffs';
  sim.querySelector('[data-model-status]').textContent = 'Acerte ao menos duas quartas, uma semi e o campeão.';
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
  const optionsFor = data => data.simulationAvailable ? (data.models ?? [data.model]).filter(Boolean) : [];
  let models = optionsFor(stage);
  function addPersonal(available,prior) {
    if(!available.some(m=>m.id==='vrs'))return available;
    const mix=customModel(stage,available,prior || readMix(stage,available));
    return mix?[...available,mix]:available;
  }
  const requested = !editing && (view.entry.searchParams.get('modelo') || nextChoice(stage));
  models=addPersonal(models,initial?.model==='custom' && !requested ? initial.configuration : null);
  const byId = key => models.find(item => item.id === key);
  const selection = requested === 'manual' || byId(requested) ? requested : null;
  let selected = selection ?? initial?.model ?? models[0]?.id ?? 'manual';
  let version = !selection && initial ? initial.modelVersion ?? null : byId(selected)?.version ?? null;
  let refreshSave, closed = false;
  function state() {
    return { stage:id, rulesVersion:stage.rulesVersion, acceptedRulesVersion:stage.rulesVersion,
      editionVersion:stage.editionVersion, picks:{...picks}, model:selected, modelVersion:version,
      ...(selected==='custom' && {configuration:byId('custom')?.configuration ?? initial?.configuration}) };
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
    ['Campeão','Final MD5',['final']], ['Bronze','MD3',['bronze']],
  ];
  for (const [name, format, positions] of rounds) {
    const group = element('section','po-round po-' + positions[0]);
    const heading = element('h3');
    heading.append(name + ' ', element('small','',format));
    const list = element('div','po-list');
    for (const pos of positions) {
      const slot = element('div','po-slot tile');
      slot.dataset.pos = pos;
      const visual = element('div','po-pair');
      visual.setAttribute('aria-hidden','true');
      const select = element('select');
      select.onchange = () => choose(pos, select.value || null);
      slot.append(visual, select);
      slots.set(pos, {slot, visual, select});
      list.append(slot);
    }
    group.append(heading, list); tree.append(group);
  }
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
  const rankingLink = intro.querySelector('a');
  rankingLink.href = phasePath('/ranking',id);
  intro.replaceChildren('Seu nick aparece no ', rankingLink, '. ', intro.querySelector('[data-reveal-note]') || 'Após o fechamento, os palpites e a configuração ficam públicos.', ' Use este navegador para consultar e revisar seu cartão.');
  const rule = element('label','po-accept');
  const consent = element('input'); consent.type = 'checkbox';
  rule.append(consent,' Li e aceito o ');
  const ruleLink = element('a','','regulamento ' + stage.rulesVersion);
  ruleLink.href = '/regulamento.html'; ruleLink.target = '_blank'; ruleLink.rel = 'noopener';
  rule.append(ruleLink, '.'); $('confirmNickHint').after(rule);
  $('confirmCardStudy').textContent = 'O Modelo IA dos playoffs ainda está em preparação. Seu cartão manterá a opção escolhida agora.';

  const modelLabel = element('label','','Avaliar com');
  const selector = element('select'); selector.id = 'playoffsModel'; modelLabel.htmlFor = selector.id;
  const suggest = button('outline po-suggest','Sugerir cartão');
  const metric = element('div','big'), explanation = element('p','hint');
  const bronzeLine = element('div','po-metric'), bronzeValue = element('b');
  bronzeLine.append('Chance de acertar o 3º lugar',bronzeValue);
  const bracket = element('a','po-bracket-link','Ver chaveamento');
  bracket.href = phasePath('/partidas',id);
  const modelDetail=element('div','hint');
  sim.append(modelLabel, selector, modelDetail, suggest, metric, explanation, bronzeLine, bracket);
  let analysis, editionChanged = false;
  const undo = draftUndo(suggest,id,state,before => {
    refreshSave();
    if (closed) return;
    picks = before; persist(); render();
    announcement.textContent = 'Palpites anteriores restaurados no rascunho.';
  });
  function invalidateSuggestion() {
    undo.clear();
    if (dialog.open) dialog.close();
  }
  function renderSimulation() {
    selector.replaceChildren(new Option('Sem avaliação','manual'));
    for (const item of models) selector.add(new Option(item.name || 'Modelo dos playoffs', item.id));
    const model = models.find(item => item.id === selected && item.version === version);
    if (selected !== 'manual' && !model) {
      const historical = new Option('Edição salva · ' + version, 'saved');
      historical.disabled = true; selector.add(historical);
    }
    selector.value = selected === 'manual' || model ? selected : 'saved';
    selector.disabled = !models.length && selected === 'manual';
    modelDetail.hidden=model?.id!=='custom';
    modelDetail.replaceChildren();
    if (!modelDetail.hidden) modelDetail.append(mixDescription(model.configuration),
      mixReview(model.configuration,model.teamIds.map(key=>teams.get(key)),true));
    analysis = model ? analyzePlayoffs(stage.quarters,model,picks) : null;
    $('saveModel').textContent = 'Modelo do cartão · ' + selector.selectedOptions[0].textContent +
      (validPlayoffCard(stage.quarters,picks) ? '' : '. Complete as quartas, as semifinais e a final para salvar.');
    suggest.disabled = closed || editionChanged || !analysis?.recommendation;
    metric.hidden = !analysis?.card;
    metric.textContent = analysis?.card ? percent.format(analysis.card.jointProbability) : '';
    bronzeLine.hidden = !analysis?.card || !picks.bronze;
    bronzeValue.textContent = bronzeLine.hidden ? '' : percent.format(analysis.card.bronzeProbability);
    explanation.textContent = analysis?.card ? (closed ? 'Estimativa antes dos jogos, sem considerar resultados posteriores.' : 'Chance de cumprir os três desafios no mesmo torneio.')
      : analysis ? 'Complete a chave para calcular a chance do seu cartão.'
      : models.length ? 'Selecione o modelo para simular este cartão.' : 'As probabilidades aparecerão quando o estudo dos playoffs estiver disponível.';
  }
  function teamText(team) {
    const label = element('span','po-name');
    const compact = team.name.replace(/^Team | Esports$/g,'');
    label.append(element('span','',team.name),element('span','',compact.length > 9 ? team.short : compact));
    return label;
  }
  let picker;
  function renderSlot(pos) {
    const {slot, visual, select} = slots.get(pos);
    const sides = playoffSeats(stage.quarters,picks,pos).map(key => teams.get(key));
    const winner = teams.get(picks[pos]);
    const other = sides.find(t => t && t !== winner);
    const ready = sides.every(Boolean);
    const matchup = sides.map(t => t?.name || 'A definir').join(' × ');
    const prompt = pos === 'bronze' ? 'Sem palpite' : 'Escolha o vencedor';
    select.setAttribute('aria-label',names[pos] + ' · ' + matchup);
    select.disabled = closed || !ready;
    select.replaceChildren(new Option(prompt, ''));
    select.options[0].disabled = pos !== 'bronze';
    for (const team of sides) if (team) select.add(new Option(team.name, team.id));
    // A previous bronze pick may still be legal while a semifinal is being reselected.
    if (winner && !sides.includes(winner)) select.add(new Option(winner.name,winner.id));
    select.value = winner?.id || '';
    picker?.sync(select);
    slot.classList.toggle('po-pending', !ready);
    slot.classList.toggle('po-picked', Boolean(winner));
    visual.replaceChildren();
    if (winner) {
      const copy = element('div','po-selection');
      const opponent = element('small','','× ');
      opponent.append(other ? teamText(other) : 'A definir');
      copy.append(teamText(winner), opponent);
      visual.append(logo(winner),copy);
    } else if (sides.some(Boolean)) {
      for (const side of sides) {
        const line = element('div','po-side');
        if (side) line.append(logo(side),teamText(side));
        else line.textContent = 'A definir';
        visual.append(line);
      }
    } else {
      const waiting = {s1:'Quartas 1 e 2',s2:'Quartas 3 e 4',final:'Vencedores das semis',bronze:'Perdedores das semis'};
      visual.append(element('span','',waiting[pos]));
    }
  }
  const review = element('p','po-review');
  $('confirmNickHint').before(review);
  function render() {
    review.textContent = rounds.map(([round,,positions]) =>
      round + ' · ' + positions.map(pos => teams.get(picks[pos])?.name || 'Sem palpite').join(', ')
    ).join('\n');
    for (const key of PLAYOFF_POSITIONS) renderSlot(key);
    renderSimulation(); refreshSave?.();
  }
  function choose(pos,team) {
    if (closed) return;
    invalidateSuggestion();
    const before = picks;
    picks = normalizePlayoffDraft(stage.quarters, { ...picks, [pos]:team });
    const cleared = PLAYOFF_POSITIONS.filter(key => key !== pos && before[key] && !picks[key]);
    announcement.textContent = cleared.length ? 'Escolha novamente: ' + cleared.map(key => names[key]).join(' e ') + '.' : '';
    persist(); render();
  }
  selector.onchange = () => {
    invalidateSuggestion();
    if (selector.value==='custom') models=addPersonal(models.filter(m=>m.id!=='custom'));
    if (!editing) rememberChoice(stage,null);
    selected = selector.value; version = byId(selected)?.version ?? null;
    if (!closed) persist();
    render();
    announcement.textContent = Object.values(picks).some(Boolean)
      ? 'Palpites mantidos · ' + (selected === 'manual' ? 'sem avaliação' : 'avaliação por ' + byId(selected).name)
      : '';
  };
  suggest.onclick = () => {
    refreshSave();
    if (closed || !analysis?.recommendation) return;
    const snapshot = analysis, signature = JSON.stringify(state());
    title.textContent = 'Cartão sugerido';
    if (comparePlayoffPicks(options,snapshot,byId(selected),teams,picks,names)) {
      const apply = button('primary','Aplicar ao rascunho');
      apply.onclick = () => {
        refreshSave();
        if (!dialog.open || closed || snapshot !== analysis || signature !== JSON.stringify(state())) return;
        dialog.close();
        const previous = picks;
        picks = { ...snapshot.recommendation.picks }; persist(); render();
        announcement.textContent = 'Sugestão aplicada ao rascunho.';
        undo.offer(previous);
      };
      options.append(apply);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  render();
  // Keep the ballot usable even when the optional picker assets cannot load.
  const pickerCss = element('link');
  pickerCss.rel = 'stylesheet';
  pickerCss.href = '/playoff-picker.css';
  const stylesReady = new Promise((resolve, reject) => {
    pickerCss.onload = resolve;
    pickerCss.onerror = reject;
  });
  document.head.append(pickerCss);
  Promise.all([import('./playoff-picker.js'), stylesReady]).then(([module]) => {
    picker = module.mountPlayoffPicker(tree, teams);
  }).catch(() => pickerCss.remove());
  refreshSave = bindSaving(state,stage,receipt,nick => {
    summary.textContent = nick ? 'Registro de ' + nick : 'Salvar cartão';
  },editing,value => {
    closed = value; saveSection.hidden = closed;
    if (closed) invalidateSuggestion();
    if (closed) {
      const ranking = element('a','','Ranking Broxas');
      ranking.href = phasePath('/ranking',id);
      board.querySelector('[data-card-status]').replaceChildren('Prazo encerrado. Confira os cartões no ', ranking, '.');
    }
    render();
  },$,tabDraft?.revision,{
    hasPicks:draft => Object.values(draft.picks).some(Boolean),
    complete:draft => validPlayoffCard(stage.quarters,draft.picks),
    studyAvailable:() => models.some(item => item.id === 'study'),
    consent, onInvalidate:invalidateSuggestion,
    availableModel:(key,draft) => key === 'manual' ||
      models.some(item => item.id === key && item.version === draft.modelVersion),
  });
  if (selection && !closed) {
    persist();
    rememberChoice(stage,null);
    // 'Usar no cartão' is a one-time action. A later reload must respect the participant's next choice.
    const url = new URL(location.href);
    if (view.active() && url.searchParams.get('modelo') === selection) {
      url.searchParams.delete('modelo');
      history.replaceState(history.state, '', url);
    }
  }
  // Browser Back can restore the original dashboard without running startup again.
  window.addEventListener('pageshow', event => {
    if (!event.persisted || editing || !view.active()) return;
    const choice = nextChoice(stage);
    if (!byId(choice)) return;
    selector.value = choice;
    selector.onchange();
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key.includes(id)) invalidateSuggestion();
  });
  let loading = false;
  async function refreshModel() {
    if (models.some(item => item.id === 'study') || loading || closed || !view.active() || document.hidden) return;
    loading = true;
    try {
      const r = await fetch('/api/playoffs/edition',{cache:'no-store',signal:AbortSignal.timeout(8000)});
      const next = r.ok && await r.json();
      if (next?.editionVersion === stage.editionVersion && next.simulationAvailable && next.model) {
        const available = optionsFor(next);
        if (!available.some(item => !models.some(old => old.id === item.id && old.version === item.version))) return;
        invalidateSuggestion();
        models = addPersonal(available,byId('custom')?.configuration);
        renderSimulation(); refreshSave();
      }
    } catch {} finally { loading = false; }
  }
  document.addEventListener('phase-card-writes', ({detail}) => {
    if (detail.id !== id) return;
    if (detail.editionVersion && detail.editionVersion !== stage.editionVersion) {
      editionChanged = true;
      invalidateSuggestion();
      suggest.disabled = true;
      announcement.textContent = 'A edição mudou. Reabra a página antes de pedir uma sugestão.';
      return;
    }
    refreshModel();
  });
  return { pause() { picker?.close(false); invalidateSuggestion(); if ($('confirmCard').open) $('confirmCard').close(); },
    resume() { refreshSave(); refreshModel(); } };
}
