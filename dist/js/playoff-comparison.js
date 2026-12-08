import { PLAYOFF_POSITIONS, SUGGESTION_POLICY } from './playoffs.js';
import { mixReview } from './config-review.js';
import { teamMark } from './team-mark.js';

const pct = value => value.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1});
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

export function comparePlayoffPicks(root, analysis, model, teams, picks, labels) {
  const {card, recommendation: next} = analysis;
  const changed = PLAYOFF_POSITIONS.filter(key => picks[key] !== next.picks[key]);
  const same = PLAYOFF_POSITIONS.filter(key => picks[key] === next.picks[key]);
  const subtitle = el('p',model.name + ' · Playoffs','hint');
  const edition = el('details',null,'mix-review hint');
  edition.append(el('summary','Edição da avaliação'),el('div',model.editionVersion + ' · ' + model.version + ' · sugestão ' + SUGGESTION_POLICY));
  root.replaceChildren(subtitle,edition);
  if (model.id === 'custom') root.append(mixReview(model.configuration,model.teamIds.map(id=>teams.get(id))));
  const chance = el('div',null,'suggest-chance');
  chance.append(el('small','Chance de acertar 2+ quartas, 1+ semifinal e o campeão'));
  if (card) chance.append(pct(card.jointProbability) + ' → ');
  chance.append(el('strong',pct(next.jointProbability)));
  if (card && changed.length) {
    const delta = 100 * (next.jointProbability - card.jointProbability);
    const diff = delta === 0 ? 'Mesma chance conjunta' : Math.abs(delta) < .1
      ? 'Variação inferior a 0,1 p.p.'
      : delta.toLocaleString('pt-BR',{maximumFractionDigits:1,signDisplay:'always'}) + ' p.p.';
    chance.append(el('small',diff));
  }
  root.append(chance);
  if (!card) root.append(el('p','Estimativa da sugestão. Complete seu cartão para comparar.','hint'));
  if (!changed.length) root.append(el('strong','Seu rascunho já coincide com a sugestão.'));
  const team = id => {
    const t = teams.get(id);
    if (!t) return el('span','Sem palpite','hint');
    const box = el('span'), img = new Image(23,23);
    img.src = teamMark(t.logo); img.alt = '';
    box.append(img, t.short || t.name);
    box.title = t.name;
    return box;
  };
  const row = key => {
    const line = el('div',null,'suggest-pick');
    line.append(el('small',labels[key]));
    if (picks[key] !== next.picks[key] && (picks[key] || card))
      line.append(team(picks[key]),el('span','→'));
    line.append(team(next.picks[key]));
    return line;
  };
  for (const key of changed) root.append(row(key));
  if (same.length) {
    const kept = el('details',null,'mix-review');
    kept.append(el('summary',same.length === 1 ? '1 escolha mantida' : same.length + ' escolhas mantidas'),...same.map(row));
    root.append(kept);
  }
  root.append(el('p','Acertar o bronze · ' + (card && picks.bronze ? pct(card.bronzeProbability)+' → ' : '') +
    pct(next.bronzeProbability) + ' · vale 1 ponto à parte','hint'));
  if (model.id === 'neutral') root.append(el('p','No Neutro 50/50, todas as chaves completas têm a mesma chance conjunta.','hint'));
  if (changed.length) root.append(el('p','Aplicar muda apenas o rascunho.','hint'));
  return changed.length > 0;
}
