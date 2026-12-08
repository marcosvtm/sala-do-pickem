import { modelName, describeBase, mixPercentages, PRESETS } from './models.js';

export function originLabel(source, nick) {
  if (source === 'card') return 'Configuração do cartão de ' + nick;
  if (source === 'model') return 'Modelo salvo separadamente · ' + nick;
  return 'Configuração · ' + nick;
}

export function adjustments(config, teams) {
  return teams.flatMap((team,i) => {
    const trust = config.trust?.[i] ?? 100, bonus = config.bonus?.[i] ?? 0;
    if (trust === 100 && bonus === 0) return [];
    return [(team?.name || 'Equipe ' + (i+1)) + ' · confiança ' + trust +
      '% · ajuste ' + (bonus > 0 ? '+' : '') + bonus + ' p.p.'];
  });
}

function line(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

export function mixReview(config, teams, onlyChanges = false) {
  const changes = adjustments(config, teams);
  const box = document.createElement('details');
  box.className = 'mix-review config-details hint';
  const count = changes.length === 1 ? '1 equipe ajustada' : changes.length + ' equipes ajustadas';
  box.hidden = onlyChanges && !changes.length;
  box.append(line('summary', onlyChanges ? count : 'Conferir configuração' + (changes.length ? ' · ' + count : '')));
  if (!onlyChanges) {
    if (config.weights) {
      const shares = mixPercentages(config.weights);
      for (const key of PRESETS) {
        if (!(key in config.weights)) continue;
        box.append(line('div',modelName(key) + ' · ' + config.weights[key] + ' pts · ' +
          shares[key].toLocaleString('pt-BR') + '%'));
      }
    } else box.append(line('div',describeBase(config)));
  }
  for (const text of changes) box.append(line('div',text));
  return box;
}

export function confirmReview(draft, teams, notice) {
  const section = document.createElement('section');
  section.className = 'confirm-review';
  if (draft.card) {
    for (const [name,start,end] of [['3–0',0,2],['3–1 / 3–2',2,8],['0–3',8,10]]) {
      section.append(line('div',name+' · '+draft.card.slice(start,end).map(i=>teams[i].name).join(', ')));
    }
  }
  const label = draft.model === 'manual' ? 'Sem avaliação' : modelName(draft.model,null,draft.formVersion);
  section.append(line('strong','Avaliação do cartão · ' + (label || 'Edição salva')));
  if (draft.model === 'custom') section.append(mixReview(draft.configuration ?? draft, teams));
  else if (draft.card) {
    const storedMix = mixReview(draft,teams);
    storedMix.querySelector('summary').textContent = 'Mistura anexada ao cartão, fora desta avaliação';
    section.append(storedMix);
  }
  section.append(line('p',draft.model === 'manual'
    ? 'Seus palpites serão revelados publicamente após o fechamento das inscrições.'
    : notice || 'Após o fechamento, os palpites e a configuração do cartão ficam públicos.'));
  return section;
}
