import { lockIcon, revealNote } from './card-privacy.js';
import { thumbnails } from './rank-thumbnails.js';
import { majorPhases as phases } from './major-phases.js';
import { loadStageBoard } from './wall.js';
import { playoffBoard } from './playoff-board.js';
import { modelName } from './models.js';
import { bindSectionNavigation, readStageCatalog } from './phase-picker.js';

const $ = (id) => document.getElementById(id);
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function link(text, href) {
  const a = element('a', text);
  a.href = href;
  return a;
}

const url = new URL(location.href);
if (/^\/cartoes(?:\/|\.html)?$/.test(url.pathname)) {
  url.pathname = '/ranking';
  url.searchParams.set('fase', 'stage-1');
  history.replaceState(history.state, '', url);
}
const phase = phases.find(p => p.key === url.searchParams.get('fase'));

function phaseState(stage, pick) {
  if (pick) return (pick.points ?? pick.hits)?.toString() ?? 'Em revisão';
  if (!stage || stage.status === 'preparing') return 'Futura';
  return 'Sem cartão';
}

function initOverall(active) {
  let indicator;
  function hideNote() {
    indicator?.classList.remove('show-note', 'note-below');
    indicator = null;
  }
  function absentScore(id) {
    const button = element('button', '—', 'rank-absent');
    button.type = 'button';
    button.id = id;
    button.setAttribute('aria-label', 'Cartão não enviado');
    function showNote() {
      hideNote();
      indicator = button;
      button.classList.toggle('note-below', button.getBoundingClientRect().top < 48);
      button.classList.add('show-note');
    }
    button.onpointerenter = e => { if (e.pointerType !== 'touch') showNote(); };
    button.onpointerleave = e => {
      if (e.pointerType !== 'touch' && indicator === button && !button.matches(':focus-visible')) hideNote();
    };
    button.onfocus = button.onclick = showNote;
    button.onblur = () => { if (indicator === button) hideNote(); };
    return button;
  }
  document.addEventListener('pointerdown', e => { if (e.target !== indicator) hideNote(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideNote(); });

  $('overallBoard').hidden = false;
  const mini = thumbnails($('standings').closest('table'));
  const previous = history.state?.overall || {};
  const expanded = new Set(previous.expanded);
  let page = previous.page || 0, signature, busy = false, restore = previous.scroll;
  function remember(link) {
    if (!active()) return;
    const overall = { page, expanded: [...expanded], scroll: scrollY, link };
    history.replaceState({ ...history.state, overall }, '');
  }
  function restoreLink() {
    const state = history.state?.overall;
    if (!active() || !state?.link) return;
    const target = $(state.link);
    if (!target?.hasAttribute('data-ranking-card')) return;
    target.focus({ preventScroll: true });
    window.scrollTo(0, state.scroll);
  }
  window.addEventListener('popstate', () => queueMicrotask(restoreLink));
  window.addEventListener('pagehide', () => remember(document.activeElement?.id));
  function render(data) {
    $('rankingStatus').textContent = data.rows.length
      ? 'Os pontos do Major definem a posição. Os desafios concluídos desempatam. Se o empate persistir, a posição é compartilhada.' +
        (data.stale ? ' Exibindo a última chave disponível.' : '')
      : 'Nenhum cartão registrado nesta página.';
    $('prevRank').hidden = !page;
    $('nextRank').hidden = !data.hasMore;
    const next = JSON.stringify([page, data.rows, data.stages]);
    if (next === signature) return;
    signature = next;
    const body = $('standings');
    const focused = body.contains(document.activeElement) ? document.activeElement.id : '';
    hideNote();
    mini.reset(data.rows);
    body.replaceChildren();
    for (const player of data.rows) {
      const row = body.insertRow();
      const place = element('b', player.place + 'º', 'rank-place');
      if (player.hits && player.place <= 3) place.classList.add('podium-' + player.place);
      row.insertCell().append(place);
      const nick = element('button', player.nick, 'rank-nick');
      nick.type = 'button';
      nick.id = 'nick-' + player.id;
      row.insertCell().append(nick);
      const detail = body.insertRow();
      detail.id = 'phases-' + player.id;
      nick.setAttribute('aria-controls', detail.id);
      const cell = detail.insertCell();
      cell.colSpan = 8;
      const items = [];
      const list = element('ul', undefined, 'phase-details mini-rails');
      cell.append(list);
      for (const p of phases) {
        const card = player.phases[p.id];
        const state = phaseState(data.stages.find(s => s.id === p.id), card);
        const score = row.insertCell();
        score.className = 'stage-score' + (card ? '' : ' unplayed');
        if (card?.sealed) {
          const lock = element('button',undefined,'rank-absent');
          lock.id = 'sealed-' + player.id + '-' + p.key;
          lock.append(lockIcon());
          mini.hint(lock,p.name+' · '+revealNote);
          score.append(lock);
          const mobile = element('span',undefined,'rank-lock-mobile');
          mobile.append(lockIcon());
          mobile.setAttribute('role','img');
          mobile.setAttribute('aria-label',p.name+' · '+revealNote);
          nick.append(mobile);
          const item = element('li',undefined,'mini-rail');
          const note = element('span','Sigiloso até o fechamento','mini-belt');
          note.prepend(lockIcon());
          item.append(element('b',p.name,'mini-name'),note);
          list.append(item);
          continue;
        }
        if (state === 'Sem cartão') score.append(absentScore('absent-' + player.id + '-' + p.key));
        else score.textContent = state;
        if (state === 'Futura') continue;
        const item = element('li',undefined,'mini-rail');
        const name = element(card && !card.review ? 'button':'b',p.name,'mini-name');
        const belt = element('div',undefined,'mini-belt');
        belt.setAttribute('role','group');
        belt.setAttribute('aria-label',player.nick + ' · ' + p.name);
        item.append(name,belt);
        if (card && !card.review) {
          const view = link('Ver cartão', '/ranking?fase=' + p.key + '#' + card.id);
          view.setAttribute('aria-label', 'Ver cartão de ' + player.nick + ' no ' + p.name);
          view.id = 'view-' + card.id;
          view.dataset.rankingCard = '';
          view.addEventListener('click', () => remember(view.id));
          const description = p.format === 'bracket' && card.model === 'manual' ? 'Escolha manual' : modelName(card.model, card.nick, card.formVersion) || 'Playoffs';
          view.className = 'mini-link';
          view.replaceChildren(element('strong',state === 'Em revisão' ? '?' : state),element('span','Ver cartão'),element('i','›'));
          view.setAttribute('aria-label',view.getAttribute('aria-label') + ', ' + (state==='Em revisão' ? state : state+' pontos'));
          item.append(view);
          items.push({belt,phase:p,card,key:card.id+':'+card.revision});
          const labels = { participation: 'Envio', five: '5+ acertos', quarters: 'Duas quartas', semis: 'Uma semi', champion: 'Campeão' };
          const statuses = { achieved: 'concluído', possible: 'possível', pending: 'pendente', failed: 'encerrado sem êxito', unknown: 'sem evidência' };
          const parts = Object.entries(card.challenges || {}).map(([k,v]) => labels[k] + ' ' + statuses[v]);
          name.id = 'summary-' + card.id;
          mini.hint(name,[p.name,description,...parts,card.provisional?'Provisório até o fechamento':''].filter(Boolean).join(' · '));
        } else belt.textContent = !card ? '— Cartão não enviado' : '? Em revisão';
        list.append(item);
      }
      row.insertCell().append(element('strong', String(player.hits), 'rank-total'));
      row.insertCell().textContent = String(player.credits ?? '—');
      function toggle(open) {
        detail.hidden = !open;
        if (open) mini.load(items);
        nick.setAttribute('aria-expanded', String(open));
      }
      toggle(expanded.has(player.id));
      nick.onclick = () => {
        if (detail.hidden) expanded.add(player.id); else expanded.delete(player.id);
        toggle(expanded.has(player.id));
        mini.update();
        remember();
      };
    }
    mini.update();
    if (active() && focused) queueMicrotask(()=> {
      if (active() && document.activeElement === document.body) $(focused)?.focus({ preventScroll: true });
    });
    if (active() && restore != null) {
      window.scrollTo(0, restore);
      restore = null;
      restoreLink();
    }
  }
  let transition;
  async function refresh() {
    if (busy) return;
    busy = true;
    const controls = [$('reloadRanking'), $('prevRank'), $('nextRank')];
    controls.forEach(button => { button.disabled = true; });
    try {
      const res = await fetch('/api/ranking/geral?page=' + page, { cache: 'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json();
      render(data);
      clearTimeout(transition);
      const left = Math.min(...data.stages.filter(s=>s.picksOpen || s.writesPaused).map(s=>s.closesAt-data.serverTime));
      if (left > 0 && left < 65000) transition = setTimeout(()=>{if(active() && !document.hidden) refresh();},left+150);
    } catch {
      $('rankingStatus').textContent = 'Não foi possível atualizar o ranking. Tente novamente.';
    } finally {
      busy = false;
      controls.forEach(button => { button.disabled = false; });
    }
  }
  $('prevRank').onclick = () => { if (page) page--; refresh(); };
  $('nextRank').onclick = () => { page++; refresh(); };
  $('reloadRanking').onclick = refresh;
  setInterval(() => { if (!document.hidden && active()) refresh(); }, 60000);
  window.addEventListener('pageshow',e=>{if(e.persisted && active()) refresh();});
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active()) refresh(); });
  return refresh;
}

async function start() {
  const catalog = await readStageCatalog();
  const overall = $('overallBoard');
  const template = document.createElement('div');
  template.append($('stageBoard'), $('removeCard'));
  const host = document.createElement('div');
  overall.after(host);
  $('futureBoard').remove();
  const boards = new Map();
  let selected, refreshOverall;
  const hero = document.querySelector('.hero');
  const subtitle = hero.querySelector('p');
  const overallText = subtitle.textContent.trim();
  bindSectionNavigation([hero.querySelector('.phase-picker')], catalog, phase || null, (next, entry) => {
    if (selected !== next) boards.get(selected)?.pause();
    selected = next;
    overall.hidden = Boolean(next);
    host.hidden = !next;
    for (const link of document.querySelectorAll('header a:not([aria-current]), footer a'))
      if (['/', '/modelos', '/partidas'].includes(link.pathname)) link.search = next ? '?fase=' + next.key : '';
    hero.querySelector('.kicker').lastChild.textContent = next ? next.name + ' · SINGAPURA 2026' : 'PGL MAJOR · SINGAPURA 2026';
    subtitle.textContent = next ? 'Abra um cartão para ver os picks, os acertos e o modelo usado no ' + next.name + '.' : overallText;
    if (next?.format === 'bracket') subtitle.textContent = 'Veja os palpites, os pontos e os desafios dos playoffs.';
    document.title = 'Ranking Broxas · ' + (next?.name || 'Geral') + " · Pick'em dos Broxinhas";
    if (!next) {
      host.replaceChildren();
      refreshOverall ??= initOverall(() => !selected);
      refreshOverall();
      return;
    }
    let board = boards.get(next);
    if (!board) {
      const root = next.format === 'bracket' ? document.createElement('section') : template.cloneNode(true);
      if (next.format !== 'bracket') {
        root.querySelector('#stageBoard').hidden = false;
        root.querySelector('h2').textContent = 'Classificação do ' + next.name;
      }
      board = { root, ...(next.format === 'bracket' ? playoffBoard : loadStageBoard)(next, root, () => selected === next) };
      boards.set(next, board);
    }
    host.replaceChildren(board.root);
    board.show(entry.hash.slice(1));
  });
}
start();
