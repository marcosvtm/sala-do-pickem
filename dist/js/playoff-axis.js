// Partidas only. The scenario is local to this view. No card/receipt or scheduled result is written here.
import { PLAYOFF_POSITIONS as keys, advancePlayoffTeam, normalizePlayoffDraft, playoffSeats,
  validQuarterfinals, validPlayoffCard, playoffModelIssue } from './playoffs.js';
import { bindPlayoffDrag } from './playoff-drag.js';
import { teamMark } from './team-mark.js';

const names = { q1:'Quartas 1', q2:'Quartas 2', q3:'Quartas 3', q4:'Quartas 4',
  s1:'Semifinal 1', s2:'Semifinal 2', final:'Grande Final', bronze:'Disputa de 3º lugar',
  champion:'Campeão', third:'3º lugar' };
const halves = ['s1', 's2'];
const edges = [['q1','s1'],['q2','s1'],['q3','s2'],['q4','s2'],['s1','final'],['s2','final'],
  ['s1','bronze'],['s2','bronze']];
const awards = {champion:'final', third:'bronze'};
const distinct = (a,b) => keys.some(k => a[k] !== b[k]);
const isBronze = key => key === 'bronze' || key === 'third';
const known = obj => keys.filter(k => obj?.[k]);
const statusNames = { official:'Oficial', fixed:'Fixado', choice:'Hipótese', projected:'Projeção', future:'A definir' };
const stamp = new Intl.DateTimeFormat('pt-BR', { timeZone:'America/Cuiaba', hour:'2-digit', minute:'2-digit',
  day:'2-digit', month:'2-digit' });

// A dragged semifinal defeat can be known before its opponent. Keep this intent separately
// until the shared engine can express it as a winner, without inventing the other quarter.
export function axisState(pairs, results = {}, state = {}) {
  const official = {};
  for (const key of keys) {
    if (results?.[key] && playoffSeats(pairs, official, key).every(Boolean) &&
        playoffSeats(pairs, official, key).includes(results[key])) official[key] = results[key];
  }
  const choices = {...state.picks};
  // A feed correction cannot turn an old official result into a user prediction.
  for (const k of known(state.official)) if (!official[k]) delete choices[k];
  Object.assign(choices,official);
  const losses = {};
  for (const semi of halves) {
    const loser = state.losses?.[semi];
    const seats = playoffSeats(pairs, choices, semi);
    if (!loser || !seats.includes(loser) || official[semi]) continue;
    const other = seats.find(team => team && team !== loser);
    choices[semi] = other || null;
    if (!other) {
      losses[semi] = loser;
      if (choices.final === loser) choices.final = null;
    }
  }
  const picks = normalizePlayoffDraft(pairs, choices);
  // A surviving bronze pick identifies one semifinal loser even if a changed quarter
  // just made the identity of the semifinal winner uncertain.
  if (picks.bronze) {
    const semi = halves[pairs.findIndex(pair => pair.includes(picks.bronze)) >> 1];
    if (!picks[semi] && playoffSeats(pairs,picks,semi).includes(picks.bronze)) losses[semi] = picks.bronze;
  }
  const surviving = map => Object.fromEntries(known(map).filter(k => !official[k] && picks[k] === map[k])
    .map(k => [k, picks[k]]));
  return { picks, official, losses, fixed:surviving(state.fixed), projected:surviving(state.projected) };
}

export function axisSeats(pairs, state, key) {
  const seats = playoffSeats(pairs, state.picks, key);
  return key === 'bronze' ? seats.map((team,i) => team || state.losses[halves[i]] || null) : seats;
}

export function axisMove(pairs, state, team, from, to, pin = false) {
  if (!keys.includes(from) || !team || !axisSeats(pairs,state,from).includes(team) || state.official[from]) return null;
  const i = pairs.findIndex(p => p.includes(team));
  const semi = halves[i >> 1], quarter = keys[i];
  const bronze = isBronze(to);
  const path = [quarter,semi,bronze ? 'bronze' : 'final',bronze ? 'third' : 'champion'];
  if (!path.includes(from) || path.indexOf(to) <= path.indexOf(from)) return null;
  const steps = path.slice(0,path.indexOf(to));
  const losses = {...state.losses}, fixed = {...state.fixed}, projected = {...state.projected};
  let picks;
  if (bronze) {
    const rival = state.picks[keys[i ^ 1]];
    if (rival) {
      picks = advancePlayoffTeam(pairs,state.picks,team,'bronze');
      if (to === 'bronze') picks.bronze = state.picks.bronze;
      delete losses[semi];
    } else {
      picks = {...state.picks, [quarter]:team, [semi]:null};
      losses[semi] = team;
      if (to === 'third') picks.bronze = team;
    }
  } else {
    picks = advancePlayoffTeam(pairs,state.picks,team,to);
    if (steps.includes(semi)) delete losses[semi];
  }
  for (const k of steps) {
    if (pin || path.indexOf(k) >= path.indexOf(from)) delete projected[k];
    if (pin && picks[k] && !state.official[k]) fixed[k] = picks[k];
  }
  const next = axisState(pairs,state.official,{picks,losses,fixed,projected});
  if (known(state.official).some(k => next.picks[k] !== state.official[k]) ||
      known(state.fixed).some(k => next.picks[k] !== state.fixed[k] && !(pin && k === from))) return null;
  if (steps.some(k => bronze && k === semi ?
      !axisSeats(pairs,next,'bronze').includes(team) : next.picks[k] !== team)) return null;
  const replaced = known(state.picks).filter(k => state.picks[k] !== next.picks[k]);
  return { next, steps, replaced, from, to, team, loss: bronze ? semi : null };
}

const nextWin = {q1:'s1',q2:'s1',q3:'s2',q4:'s2',s1:'final',s2:'final',final:'champion',bronze:'third'};
export function axisPick(pairs,state,key,team,pin = false) {
  if (!keys.includes(key) || state.official[key]) return null;
  if (state.fixed[key] === team && pin) {
    const fixed = {...state.fixed};
    delete fixed[key];
    return {...state, fixed};
  }
  return axisMove(pairs,state,team,key,nextWin[key],pin)?.next ?? null;
}

// An optional view of the favorite in each series. A 50/50 tie stays undecided.
export function axisProjection(pairs, state, model) {
  if (playoffModelIssue(pairs,model)) return state;
  const {teamIds,probabilities} = model;
  let next = state;
  for (const key of keys) {
    if (next.picks[key]) continue;
    const [a,b] = axisSeats(pairs,next,key);
    if (!a || !b) continue;
    const p = probabilities[key === 'final' ? 5 : 3][teamIds.indexOf(a)][teamIds.indexOf(b)];
    if (p === .5) continue;
    const proposed = axisPick(pairs,next,key,p > .5 ? a : b);
    if (proposed) next = {...proposed, projected:{...next.projected,[key]:proposed.picks[key]}};
  }
  return next;
}

const node = (tag,cls,label) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (label != null) el.textContent = label;
  return el;
};
function button(cls,label) {
  const b = node('button',cls,label);
  b.type = 'button';
  return b;
}
function logo(team) {
  const el = node('img','pa-logo');
  el.src = teamMark(team.logo);
  el.alt = '';
  el.draggable = false;
  return el;
}
function laurel() {
  const leaf = node('span','pa-laurel');
  leaf.setAttribute('aria-hidden','true');
  leaf.innerHTML = '<svg viewBox="0 0 30 52"><path d="M25 49C3 39 3 15 19 3" stroke="#d6bf82" fill="none" stroke-width="1.5"/>' +
    [[17,7,-25],[11,15,-45],[8,24,-70],[9,33,-100],[15,41,-130]].map(([x,y,r]) =>
      '<g transform="translate('+x+' '+y+') rotate('+r+')"><ellipse cx="-4" cy="-3" rx="3" ry="6" fill="#c5aa70"/><ellipse cx="4" cy="-3" rx="2.5" ry="5" fill="#e4ce95"/></g>').join('')+'</svg>';
  return leaf;
}

function draw(board, svg, panels, state, plan, pairs) {
  const bounds = board.getBoundingClientRect();
  const boxes = {};
  for (const key of keys) {
    const el = panels[key], r = el.getBoundingClientRect();
    const rows = [...el.querySelectorAll('[data-slot]')].map(row => {
      const rect = row.getBoundingClientRect();
      return rect.top + rect.height/2 - bounds.top;
    });
    boxes[key] = { left:r.left-bounds.left, right:r.right-bounds.left, top:r.top-bounds.top,
      bottom:r.bottom-bounds.top, rows, mid:(rows[0]+rows[1])/2 };
  }
  const mobile = Math.abs(boxes.q1.left-boxes.s1.left)<1;
  const effective = plan?.next ?? state;
  const route = plan ? [...plan.steps,plan.to] : [];
  svg.replaceChildren(...edges.map(([from,to]) => {
    const a = boxes[from], b = boxes[to], warm = to === 'bronze';
    const quarter = from.startsWith('q');
    const left = (quarter ? to : from) === 's1', sign = left ? 1 : -1;
    const slot = quarter ? (Number(from[1])-1)%2 : left ? 0 : 1;
    const id = axisSeats(pairs,effective,to)[slot];
    const index = id ? axisSeats(pairs,effective,from).indexOf(id) : -1;
    const defined = index >= 0;
    const width = a.right-a.left, outer = left ? a.left : a.right;
    const start = left ? a.right : a.left, end = left ? b.left : b.right;
    let points;
    if (mobile && quarter) {
      // One exterior rail per column. The adjacent quarter takes the short gap.
      const rail = outer-sign*7, stem = outer+sign*width*.25;
      points = slot ? [[stem,a.bottom],[stem,b.top]] :
        [[outer,a.mid],[rail,a.mid],[rail,b.mid],[outer,b.mid]];
    } else if (mobile || warm) {
      // The v70 lower exits keep third place separate from the title.
      const x = mobile ? outer+sign*width*(warm ? .04 : .12) : start-sign*width*.25;
      points = [[x,a.bottom],[x,b.rows[slot]],[end,b.rows[slot]]];
    } else {
      const y = defined ? a.rows[index] : a.mid;
      const target = defined ? b.rows[slot] : b.mid+(quarter ? (slot ? 4 : -4) : 0);
      const mid = (start+end)/2, level = (y+target)/2;
      // A horizontal stroke fits inside both rows for small offsets.
      points = Math.abs(y-target)<=18 ? [[start,level],[end,level]] :
        [[start,y],[mid,y],[mid,target],[end,target]];
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const active = route.includes(from) && route[route.indexOf(from)+1] === to;
    path.setAttribute('class',[warm?'pa-warm':'',defined?'pa-done':'',active?'pa-route':
      plan?.replaced.includes(from)?'pa-broken':''].join(' '));
    path.setAttribute('d','M'+points.join('L'));
    path.dataset.edge = from+'-'+to;
    return path;
  }));
}

export function mountPlayoffAxis(root, data) {
  let options = {...data};
  const pairs = data.edition.quarters;
  if (!validQuarterfinals(pairs)) throw Error('Confrontos ainda não confirmados.');
  if (!document.querySelector('link[href="/playoff-axis.css"]')) {
    const css = node('link');
    css.href = '/playoff-axis.css'; css.rel = 'stylesheet';
    document.head.append(css);
  }
  const teams = new Map((data.teams || data.edition.teams).map(t => [t.id,t]));
  const history = [], panels = {};
  let state = axisState(pairs,options.results), plan, source, tap, gesture, draggingTeam;
  const panel = node('section','pa-axis');
  const head = node('div','pa-heading'), tools = node('div','pa-tools'), summary = node('div');
  const undo = button('text-btn','Desfazer'), clear = button('text-btn','Limpar cenário');
  const project = button('text-btn','Projetar favoritos'), progress = node('div','pa-progress');
  summary.append(node('h2',null,'Chaveamento dos Playoffs'),progress);
  tools.append(project,undo,clear);
  head.append(summary,tools);
  const board = node('div','pa-board');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','pa-links');
  board.append(svg);
  for (const [i,title] of ['Quartas · A','Semifinal','Semifinal','Quartas · B'].entries()) {
    const label = node('div','pa-step pa-step-'+i,title);
    label.setAttribute('aria-hidden','true');
    board.append(label);
  }
  const podium = node('div','pa-podium'), runner = node('div','pa-award pa-runner');
  podium.role = 'group';
  podium.setAttribute('aria-label','Pódio do cenário');
  runner.role = 'img';
  podium.append(runner);
  for (const key of Object.keys(names)) {
    const item = node('div','pa-node pa-'+key+(awards[key]?' pa-award':''));
    item.dataset.destination = key;
    item.role = 'group';
    item.setAttribute('aria-label', names[key]);
    panels[key] = item;
    (awards[key] ? podium : board).append(item);
  }
  board.append(podium);
  const legend = node('div','pa-legend');
  legend.innerHTML = '<span><i></i>Título</span><span><i class="pa-dash"></i>Bronze</span>'+
    '<span class="pa-official">◆ Oficial</span><span class="pa-choice">✓ Hipótese</span>'+
    '<span class="pa-fixed">● Fixado</span><span class="pa-projected">◇ Projeção</span>';
  const info = node('div','pa-info'), status = node('div','pa-status'), guide = node('div','pa-guide');
  status.role = 'status';
  guide.append(node('strong',null,'Explorar cenário'),status);
  const move = node('div','pa-move'), origin = node('select'), destination = node('select');
  origin.setAttribute('aria-label','Equipe de origem');
  destination.setAttribute('aria-label','Destino');
  const apply = button('outline','Aplicar'), cancel = button('text-btn','Cancelar');
  const moveBox = node('details','pa-manual');
  moveBox.append(node('summary',null,'Mover sem arrastar'),move);
  move.append(origin,destination,apply,cancel);
  const cardBox = node('details','pa-card');
  info.append(guide,moveBox);
  panel.append(head,board,legend,info,cardBox);
  root.replaceChildren(panel);

  function name(id) { return teams.get(id)?.name || 'A definir'; }
  function style(key) {
    return state.official[key] ? 'official' : state.fixed[key] ? 'fixed' :
      state.projected[key] ? 'projected' : state.picks[key] ? 'choice' : 'future';
  }
  function place(el,rank,id,source) {
    const kind = id ? style(source) : 'future';
    el.title = rank+'º lugar · '+name(id)+(id ? ' · '+statusNames[kind] : '');
    el.setAttribute('aria-label',el.title);
    const row = node('div','pa-achievement');
    row.setAttribute('aria-hidden','true');
    if (rank === 1 && id) row.append(laurel());
    row.append(id ? logo(teams.get(id)) : node('span','pa-placeholder','–'));
    if (rank === 1 && id) row.append(laurel());
    el.replaceChildren(row,node('span','pa-number',String(rank)));
  }

  function award(el,key) {
    const position = awards[key], id = state.picks[position];
    place(el,key==='champion'?1:3,id,position);
    if (key === 'champion') {
      // Second place is derived, never an extra pick or a drop target.
      const other = id && axisSeats(pairs,state,'final').find(team=>team && team!==id);
      place(runner,2,other,position);
    }
  }

  function game(el,key) {
    const match = options.matches?.find(g => g.position === key);
    const seats = axisSeats(pairs,state,key), outcome = style(key);
    const settled = outcome === 'official';
    const same = seats.every(id => id && match?.teamIds?.includes(id));
    const live = same && match.status === 'live' && !settled;
    const score = (settled || live) && same && match.series?.length === 2 &&
      match.series.every(n => Number.isInteger(n) && n>=0) ? match.series : null;
    const caption = node('div','pa-caption');
    const time = match?.at ? stamp.format(match.at).replace(',','') : '';
    const hint = settled ? 'Oficial' : live ? 'LIVE' : match?.awaitingOfficial ? 'Aguarda' : time;
    const title = node('span',null,names[key]);
    const badge = node('span',settled?'pa-official':live?'pa-live':'pa-time',hint);
    if (time) badge.title = time + ' (Cuiabá)';
    if (key === 'final') {
      const trophy = node('img','pa-trophy');
      trophy.src = '/assets/singapore-trophy-mark.svg';
      trophy.alt = '';
      title.prepend(trophy);
    }
    caption.append(title,badge,node('small',null,key==='final'?'MD5':'MD3'));
    el.replaceChildren(caption);
    el.dataset.kind = outcome;
    seats.forEach((id,index) => {
      const picked = id && state.picks[key] === id;
      const label = name(id);
      const b = button('po-team pa-team');
      const status = picked ? statusNames[outcome] : state.picks[key] ? settled ? 'Derrota oficial' : 'Derrota no cenário' : '';
      b.disabled = !id || settled;
      b.dataset.slot = index;
      b.dataset.match = key;
      if (id) {
        b.dataset.team = id;
        b.append(logo(teams.get(id)));
        b.setAttribute('aria-pressed',String(Boolean(picked)));
      } else b.append(node('span','pa-placeholder','–'));
      const marker = picked ? { choice:'✓', fixed:'●', official:'◆', projected:'◇' }[outcome] :
        state.picks[key] ? '–' : id ? '⠿' : '';
      b.append(node('span','pa-name',label));
      if (score) b.append(node('b','pa-score',String(score[match.teamIds.indexOf(id)])));
      b.append(node('span','pa-mark',marker));
      b.title = [names[key],label,status,score ? score[match.teamIds.indexOf(id)]+' mapas' : '',hint].filter(Boolean).join(' · ');
      b.setAttribute('aria-label',b.title);
      el.append(b);
    });
  }

  function hint() {
    return known(state.official).length === 8 ? 'Todas as séries têm resultado oficial.' :
      'Um toque escolhe. Dois toques ou Shift + Enter fixam ou soltam. Arraste para avançar. Seu cartão fica intacto.';
  }

  function paint(message,notify = true) {
    const focus = document.activeElement;
    const slot = focus?.dataset.slot, match = focus?.dataset.match;
    removePreview();
    for (const [key,el] of Object.entries(panels)) {
      if (awards[key]) award(el,key); else game(el,key);
    }
    if (match && panels[match]) panels[match].querySelector('[data-slot="'+slot+'"]')?.focus({preventScroll:true});
    const count = known(state.official).length;
    const fixedCount = known(state.fixed).length;
    progress.textContent = count+' de 8 oficiais · '+fixedCount+(fixedCount === 1 ? ' fixado' : ' fixados');
    undo.disabled = !history.length;
    clear.disabled = !known(state.picks).some(k => !state.official[k]) && !Object.keys(state.losses).length;
    project.hidden = !options.model || options.model.id === 'neutral' || count === 8 ||
      Boolean(playoffModelIssue(pairs,options.model));
    if (!project.hidden) project.title = 'Favoritos por confronto · '+options.model.name;
    const card = options.card;
    cardBox.hidden = !validPlayoffCard(pairs,card?.picks);
    if (!cardBox.hidden) {
      const grid = node('div','pa-card-grid');
      for (const key of keys) grid.append(node('div',null,names[key]+' · '+(card.picks[key]?name(card.picks[key]):'Sem pick')));
      cardBox.replaceChildren(node('summary',null,'Cartão registrado · '+(card.nick || 'Ver picks')),grid);
    }
    resetMove();
    status.textContent = message || hint();
    draw(board,svg,panels,state,null,pairs);
    if (notify) options.onChange?.({...state.picks},{...state.fixed});
  }

  function commit(next,message) {
    if (!next) {
      status.textContent = 'Movimento indisponível. Confira os resultados oficiais e solte as escolhas fixadas que bloqueiam o caminho.';
      return;
    }
    if (distinct(state.picks,next.picks) || distinct(state.fixed,next.fixed) ||
        distinct(state.projected,next.projected) || distinct(state.losses,next.losses)) {
      history.push(state);
      if (history.length>64) history.shift();
    }
    state = next;
    paint(message);
  }
  function resetMove() {
    origin.replaceChildren(new Option('Equipe de origem',''));
    for (const key of keys) {
      if (state.official[key]) continue;
      axisSeats(pairs,state,key).forEach((id,i) => {
        if (id) origin.add(new Option(name(id)+' · '+names[key],key+':'+i));
      });
    }
    destination.replaceChildren(new Option('Destino',''));
    destination.disabled = apply.disabled = true;
    moveBox.hidden = origin.options.length === 1;
  }
  function routes(from,team) {
    const plans = new Map();
    for (const to of Object.keys(names)) {
      const result = axisMove(pairs,state,team,from,to);
      if (result) plans.set(to,result);
    }
    return plans;
  }
  function removePreview() {
    plan = null;
    board.querySelectorAll('.pa-note,.pa-mask').forEach(n => n.remove());
    board.querySelectorAll('.pa-path,.pa-loss,.pa-replace,.pa-dest,.pa-source').forEach(n =>
      n.classList.remove('pa-path','pa-loss','pa-replace','pa-dest','pa-source'));
  }
  function preview(next) {
    removePreview();
    plan = next;
    if (plan) {
      const {team,from,to,loss,steps,replaced} = plan;
      const subject = name(team);
      const row = [...panels[from].querySelectorAll('[data-team]')].find(b => b.dataset.team===team);
      row?.classList.add('pa-source');
      for (const k of [...new Set([...steps,to,...replaced])]) {
        const el = panels[k];
        el.classList.add(k===to?'pa-dest':k===loss?'pa-loss':steps.includes(k)?'pa-path':'pa-replace');
        const note = k===to ? 'Destino · '+subject : k===loss ? 'Derrota · '+subject :
          steps.includes(k) ? 'Vitória · '+subject : 'Escolha substituída';
        el.append(node('span','pa-note',awards[k] ? names[k] : note));
      }
      for (const k of keys) {
        const current = axisSeats(pairs,state,k);
        axisSeats(pairs,plan.next,k).forEach((id,i) => {
          if (current[i]!==id) panels[k].querySelector('[data-slot="'+i+'"]').append(node('span','pa-mask',name(id)+' · prévia'));
        });
      }
      status.textContent = 'Prévia · '+subject+' → '+names[to]+'. '+steps.map(k => names[k]+(k===loss?' (derrota)':' (vitória)')).join(' → ')+
        (replaced.length?'. Muda '+replaced.map(k => names[k]).join(', ')+'.':'.');
    } else status.textContent = hint();
    draw(board,svg,panels,state,plan,pairs);
  }
  function selectSource() {
    preview(null);
    const [from,slot] = origin.value.split(':');
    source = from ? routes(from,axisSeats(pairs,state,from)[slot]) : new Map();
    destination.replaceChildren(new Option('Destino',''));
    for (const key of source.keys()) destination.add(new Option(names[key],key));
    destination.disabled = !source.size;
    apply.disabled = true;
  }
  origin.onchange = selectSource;
  destination.onchange = () => {
    preview(source.get(destination.value));
    apply.disabled = !plan;
  };
  apply.onclick = () => { if (plan) commit(plan.next); };
  cancel.onclick = () => { resetMove(); preview(null); origin.focus({preventScroll:true}); };
  moveBox.ontoggle = () => {
    if (!moveBox.open && plan && !board.classList.contains('po-dragging')) { resetMove(); preview(null); }
  };
  undo.onclick = () => {
    if (history.length) {
      state = axisState(pairs,options.results,history.pop());
      paint('Última alteração desfeita. Os resultados oficiais continuam valendo.');
    }
  };
  clear.onclick = () => commit(axisState(pairs,options.results));
  project.onclick = () => {
    const next = axisProjection(pairs,state,options.model);
    commit(next,distinct(next.picks,state.picks) ? 'Projeção por confronto · '+options.model.name+'. Empates de 50/50 ficam em aberto.' :
      'Sem novos favoritos. Confrontos de 50/50 ficam em aberto.');
  };
  board.onclick = e => {
    const b = e.target.closest('[data-team]');
    if (!b || b.disabled) return;
    const {team,match} = b.dataset, now = performance.now();
    const pin = e.shiftKey || (tap?.team===team && tap.match===match && now-tap.at<520);
    tap = pin?null:{team,match,at:now};
    commit(axisPick(pairs,state,match,team,pin));
  };
  board.onkeydown = e => {
    const b = e.target.closest('[data-team]');
    if (!b || b.disabled) return;
    if (e.key==='Enter' && e.shiftKey) {
      e.preventDefault(); tap = null;
      commit(axisPick(pairs,state,b.dataset.match,b.dataset.team,true));
    } else if (e.key.toLowerCase()==='m' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault(); moveBox.open = true;
      origin.value = b.dataset.match+':'+b.dataset.slot;
      selectSource(); destination.focus();
    }
  };
  panel.onkeydown = e => { if (e.key==='Escape' && plan) { resetMove(); preview(null); } };
  board.addEventListener('pointerdown',e => {
    const row = e.target.closest('[data-team]');
    if (row && !row.disabled) gesture = row.dataset.match;
  },true);
  const stopDrag = bindPlayoffDrag(board,{
    enabled:()=>panel.isConnected,
    routes:team => { draggingTeam = team; resetMove(); return routes(gesture,team); },
    drop:(team,to) => commit(axisMove(pairs,state,team,gesture,to)?.next),
  });
  let previous;
  const dragObserver = new MutationObserver(() => {
    const hovered = board.querySelector('.po-over');
    const active = board.classList.contains('po-dragging');
    const id = active ? hovered?.dataset.destination || 'drag' : '';
    if (id===previous) return;
    previous = id;
    if (active || draggingTeam) preview(hovered && draggingTeam ? axisMove(pairs,state,draggingTeam,gesture,id) : null);
    if (!active) draggingTeam = null;
  });
  dragObserver.observe(board,{attributes:true,subtree:true,attributeFilter:['class']});
  const resize = new ResizeObserver(() => draw(board,svg,panels,state,plan,pairs));
  resize.observe(board);
  for (const k of keys) resize.observe(panels[k]);
  paint(null,false);
  return {
    update(patch) {
      const old = options;
      options = {...options,...patch};
      const modelChanged = old.model?.version !== options.model?.version || old.model?.id !== options.model?.id;
      // A projection belongs to its original model. Preserve explicit decisions on refresh.
      if (modelChanged) {
        const picks = {...state.picks};
        for (const key of known(state.projected)) delete picks[key];
        state = {...state,picks,projected:{}};
        history.length = 0;
      }
      const next = axisState(pairs,options.results,state);
      const cardChanged = old.card?.nick !== options.card?.nick ||
        distinct(old.card?.picks || {},options.card?.picks || {});
      const officialChanged = distinct(state.official,next.official);
      if (!officialChanged && !cardChanged && !modelChanged) {
        if (!patch.matches) return;
        for (const key of keys) {
          if (plan || board.classList.contains('po-dragging')) break;
          if (panels[key].contains(document.activeElement)) continue;
          const visible = obj => {
            const m = obj.matches?.find(match => match.position===key);
            return [m?.at,m?.status,m?.awaitingOfficial,...(m?.teamIds || []),...(m?.series || [])].join('/');
          };
          if (visible(old)!==visible(options)) game(panels[key],key);
        }
        return;
      }
      stopDrag(); state = next; tap = null;
      paint(officialChanged?'Resultados atualizados. As escolhas compatíveis foram preservadas.':null);
    },
    destroy() {
      stopDrag(); resize.disconnect(); dragObserver.disconnect(); panel.remove();
    },
  };
}
