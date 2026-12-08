import { downloadPoster } from './poster.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
function mark(logo) {
  const image = el('img');
  image.src = '/assets/' + logo;
  image.alt = '';
  return image;
}
function cardLink(card, text, description) {
  const a = el('a', 'bh-card', text);
  a.href = card.link;
  a.setAttribute('aria-label', description);
  a.title = description;
  return a;
}
function stageLinks(edition, person, showScores) {
  const links = el('div', 'bh-links');
  person.cards.forEach((card,i) => {
    const label = edition.phases[i];
    if (!card) {
      if (showScores) {
        const absent = el('span', '', label + ' —');
        absent.title = 'Cartão não enviado';
        absent.setAttribute('aria-label',label + ', cartão não enviado');
        links.append(absent);
      }
      return;
    }
    const description = 'Cartão de ' + person.nick + ' · ' + label + ' · ' + card.points + ' pontos · versão ' + card.revision;
    links.append(cardLink(card, label + (showScores ? ' · ' + card.points : ''), description));
  });
  return links;
}
function winnersHero(edition) {
  const winners = edition.rows.filter(r=>r.place===1);
  const root = el('section','bh-cup');
  const info = el('div','bh-copy');
  const names = new Intl.ListFormat('pt-BR').format(winners.map(p=>p.nick));
  info.append(el('div','bh-label',edition.edition + '  /  ' +
    (winners.length===1 ? 'Vitória no grupo' : 'Vitória compartilhada')),
    el('h2','', 'Parabéns, '+names+'!'));
  const numbers = el('div','bh-stats');
  const pts = el('strong','',String(winners[0].points));
  pts.append(el('small','',' / 45 pontos'));
  numbers.append(pts,el('span','',winners[0].challenges+' de 10 desafios'));
  info.append(numbers);
  const picks = el('div','bh-winner-cards');
  for (const person of winners) {
    const item = el('details');
    item.append(el('summary','','Cartões de '+person.nick),stageLinks(edition,person,false));
    picks.append(item);
  }
  const medal = el('div','bh-medal');
  medal.append(mark('champion-laurels.svg'),mark('singapore-trophy-mark.svg'));
  info.append(picks);
  root.append(info,medal);
  return root;
}

function positions(edition, phase) {
  const group = el('section','bh-group');
  const heading = el('h3','',phase===null ? 'Geral do Major' : edition.phases[phase]);
  heading.append(el('small','',phase===null ? '45 pontos' : phase===3?'15 pontos':'10 pontos'));
  group.append(heading);
  const entries = edition.rows.map(person=>({person, standing:phase===null?person:person.cards[phase]}))
    .filter(x=>x.standing?.place<=3).sort((a,b)=>a.standing.place-b.standing.place);
  if (!entries.length) group.append(el('p','hint','Sem cartões nesta fase.'));
  for (const {person,standing} of entries) {
    const line = phase===null ? el('div') : cardLink(standing,'',standing.place+'º · Ver cartão de '+person.nick+' · '+edition.phases[phase]+' · '+standing.points+' pontos');
    line.classList.add('bh-result');
    line.append(el('b','rank-place podium-'+standing.place,standing.place+'º'),
      el('span','',person.nick),el('strong','',standing.points));
    if (phase!==null) line.append(el('span','bh-arrow','›'));
    group.append(line);
  }
  return group;
}

function historyPanel(edition) {
  const panel = el('div','bh-record');
  const duo = el('div','bh-duo');
  const general=positions(edition,null);
  general.classList.add('panel');
  const sport = el('section','panel bh-sport');
  sport.append(el('div','bh-label','Equipe campeã do Major'),mark(edition.team.logo),el('h3','',edition.team.name));
  duo.append(general,sport);
  const podiums = el('section','panel');
  const grid = el('div','bh-grid');
  edition.phases.forEach((_,i)=>grid.append(positions(edition,i)));
  podiums.append(el('h3','','Pódios por fase'),grid);
  const all = el('section','panel bh-all');
  all.append(el('h3','','Classificação completa'),el('p','hint','Os desafios desempatam o Geral. Abra um nome para consultar os cartões.'));
  for (const person of edition.rows) {
    const row = el('details');
    const line=el('summary','bh-result');
    line.append(el('b','',person.place+'º'),el('span','',person.nick),
      el('strong','',person.points+' pts'),el('small','',person.challenges+'/10 desafios'));
    row.append(line,stageLinks(edition,person,true));
    all.append(row);
  }
  panel.append(duo,podiums,all);
  return panel;
}

function mount(container, entries) {
  const current = entries.at(-1);
  const hero = winnersHero(current);
  const hall = el('details','bh-history');
  const buttons = el('div','bh-action');
  const image = el('button','outline','Baixar imagem');
  const message = el('span','hint');
  message.setAttribute('role','status');
  image.type = 'button';
  image.onclick = async () => {
    image.disabled=true;
    message.textContent='Preparando a imagem…';
    try {
      const again = await downloadPoster(current);
      again.className='outline';
      again.textContent='Baixar novamente';
      image.replaceWith(again);
      message.textContent='Imagem pronta para compartilhar.';
    } catch {
      message.textContent='Não foi possível gerar a imagem. Tente novamente.';
    } finally { image.disabled=false; }
  };
  buttons.append(image,message);
  hall.append(el('summary','','Hall da Fama · '+current.edition),historyPanel(current),buttons);
  const notes = el('details','bh-versions');
  notes.append(el('summary','',current.revision===1?'Sobre o resultado':'Resultado corrigido · Ver histórico'));
  const date = new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Cuiaba'});
  for (const entry of entries.slice().reverse()) {
    const label = 'Versão '+entry.revision+' · '+date.format(Date.parse(entry.checkedAt))+' (Cuiabá)';
    if (entry===current) notes.append(el('p','hint',label+' · atual'));
    else {
      const version = el('details');
      version.append(el('summary','',label+' · anterior'));
      version.addEventListener('toggle',()=>{
        if (version.open && !version.querySelector('.bh-record')) version.append(historyPanel(entry));
      });
      notes.append(version);
    }
  }
  hall.append(notes);
  container.replaceChildren(hero,hall);
  container.classList.add('broxas-hall');
}

// Inert unless a verified PL-13 release was explicitly staged for this edition.
export function installHall(overall, entries) {
  if (!overall || !entries?.length ||
      !entries.every((e,i)=>e.status==='definitivo' && e.revision===i+1 && e.edition===entries[0].edition)) return false;
  const root = el('div');
  mount(root,entries);
  root.hidden=overall.hidden;
  overall.before(root);
  new MutationObserver(()=>{ root.hidden=overall.hidden; }).observe(overall,{attributes:true,attributeFilter:['hidden']});
  return true;
}

export function previewHall(root, entries) {
  if (!entries.length || entries.some(e=>e.status!=='ensaio')) throw Error('Somente dados de ensaio');
  mount(root,entries);
  root.prepend(el('p','bh-demo','Prévia local · Participantes e resultados fictícios'));
}
