import {
  normalizePlayoffDraft,
  validPlayoffCard,
  analyzePlayoffs,
} from '../../dist/js/playoffs.js';
import {
  teams,
  teamById as demoTeamById,
  keys,
  names,
  quarters as demoQuarters,
  sample as demoSample,
  stages,
  players,
  standings,
  record,
} from './fixture.js';

// The standalone document uses the local receipt. Only the loopback rehearsal
// installs a repository, verified edition and real (isolated) API receipts.
const repository = window.previewPlayoffRepository;
const quarters = repository?.edition.quarters ?? demoQuarters;
const teamById = { ...demoTeamById, ...repository?.teamById };
const sample = repository?.sample ?? demoSample;
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const storeKey = 'pickem:preview:playoffs-d1:';
const cache = {};
function get(key) {
  try {
    return JSON.parse(localStorage.getItem(storeKey + key));
  } catch {
    return cache[key] ?? null;
  }
}
function put(key, value) {
  cache[key] = value;
  try {
    localStorage.setItem(storeKey + key, JSON.stringify(value));
  } catch {
    /* The open preview can still be reviewed in this browser session. */
  }
}
const asset = (name) =>
  window.previewAssets?.[name] ?? '../../dist/assets/' + name;
const crest = (id) =>
  id
    ? '<img alt="" class="' +
      (id === 'spirit' ? 'light-crest' : '') +
      '" src="' +
      asset(teamById[id][2]) +
      '">'
    : '';
const label = (id) => teamById[id]?.[1] ?? 'A definir';
const fmt = (n) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(n);
const checked = () => validPlayoffCard(quarters, picks);
const statuses = { hit: 'Acertou', miss: 'Errou', open: 'Em aberto' };
const dialog = $('dialog');
let picks = normalizePlayoffDraft(quarters, get('draft')?.picks),
  nick = get('draft')?.nick || 'Mira',
  receipt = repository ? repository.initialReceipt : get('receipt');
if (repository && receipt) {
  picks = normalizePlayoffDraft(quarters, receipt.picks);
  nick = receipt.nick;
}
let editBase = receipt;
let modelKey = get('draft')?.model || 'example',
  memo = '',
  recommendation = false,
  analysis = null,
  when = 'final',
  notice = '',
  active = '',
  returnFocus = null;
const expanded = new Set(['mira', 'eco']);
const rankHref = (id, phase) => '#ranking/' + id + '/' + phase;
function saveDraft() {
  put('draft', { picks, nick, model: modelKey });
}
function say(text) {
  $('announce').textContent = text;
}
function tab() {
  const key = location.hash.slice(1).split('/')[0];
  return ['cartao', 'simulacao', 'ranking', 'recibo'].includes(key)
    ? key
    : 'cartao';
}
function action(name, text, cls = 'outline', more = '') {
  return (
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    name +
    '" ' +
    more +
    '>' +
    text +
    '</button>'
  );
}
function help(label, topic) {
  return action(topic, '?', 'hint-link', 'aria-label="' + esc(label) + '"');
}
function modal(title, body, footer) {
  returnFocus = document.activeElement;
  dialog.innerHTML =
    '<h2 id="dialog-title">' +
    esc(title) +
    '</h2>' +
    body +
    '<div class="dialog-foot">' +
    (footer ?? action('close', 'Fechar', 'outline', 'autofocus')) +
    '</div>';
  if (!dialog.open) dialog.showModal();
}
function closeModal() {
  if (dialog.open) dialog.close();
}
dialog.addEventListener('close', () => {
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  if (location.hash.startsWith('#ranking/'))
    history.replaceState(null, '', '#ranking');
});
function contestants(key) {
  if (key[0] === 'q') return quarters[Number(key[1]) - 1];
  if (key === 's1') return [picks.q1, picks.q2];
  if (key === 's2') return [picks.q3, picks.q4];
  if (key === 'final') return [picks.s1, picks.s2];
  const loser = (a, b, s) => (a && b && s ? (a === s ? b : a) : null);
  return [
    loser(picks.q1, picks.q2, picks.s1),
    loser(picks.q3, picks.q4, picks.s2),
  ];
}
function match(key) {
  const index = keys.indexOf(key),
    group = key === 'final' ? 'gold' : key === 'bronze' ? 'bronze' : '';
  const pair = contestants(key);
  return (
    '<div class="po-fixture ' +
    group +
    '"><div class="match-title"><span>' +
    ['Q1', 'Q2', 'Q3', 'Q4', 'Semi 1', 'Semi 2', 'Campeão', 'Bronze'][index] +
    '</span><small>' +
    (key === 'bronze' ? '1 ponto' : key === 'final' ? '2 pontos' : 'MD3') +
    '</small></div><div class="pair" role="group" aria-label="' +
    names[index] +
    '">' +
    pair
      .map((id, i) => {
        const wait =
          key === 'bronze'
            ? 'Perdedor S' + (i + 1)
            : key === 'final'
              ? 'Vencedor S' + (i + 1)
              : 'Vencedor Q' + (key === 's2' ? i + 3 : i + 1);
        if (!id)
          return '<button class="team-choice" disabled>' + wait + '</button>';
        return (
          '<button class="team-choice" data-key="' +
          key +
          '" data-team="' +
          id +
          '" aria-label="' +
          names[index] +
          ', ' +
          label(id) +
          '" aria-pressed="' +
          (picks[key] === id) +
          '">' +
          crest(id) +
          '<span>' +
          label(id) +
          '</span></button>'
        );
      })
      .join('') +
    '</div></div>'
  );
}
function sectionRound(cls, title, sub, slots) {
  return (
    '<section class="round-col ' +
    cls +
    '"><div class="round-title">' +
    title +
    ' <small>' +
    sub +
    '</small></div><div class="round-list">' +
    slots.map(match).join('') +
    '</div></section>'
  );
}
function cardPage() {
  const done = keys.slice(0, 7).filter((k) => picks[k]).length,
    same = receipt && JSON.stringify(receipt.picks) === JSON.stringify(picks);
  return (
    '<section class="panel"><div class="box-head"><div><h2>Seu cartão</h2><p>Toque no vencedor de cada série. Os derrotados das semifinais disputam o bronze.</p></div><span class="target">' +
    done +
    '/7 do título</span></div>' +
    '<div class="board">' +
    sectionRound('quarters', 'Quartas', 'MD3', keys.slice(0, 4)) +
    sectionRound('semis', 'Semifinais', 'MD3', keys.slice(4, 6)) +
    sectionRound(
      'medals',
      'Decisões',
      'Final MD5 · bronze MD3',
      keys.slice(6),
    ) +
    '</div>' +
    (notice
      ? '<p class="influence" role="status">' + esc(notice) + '</p>'
      : '') +
    '<div class="action-row"><div class="action-group">' +
    action('sample', 'Carregar exemplo', 'text-btn') +
    help('Como funciona a pontuação?', 'rules') +
    '</div><div class="action-group">' +
    action('sim', 'Simular cartão', 'outline', checked() ? '' : 'disabled') +
    action(
      'confirm',
      receipt && !same ? 'Salvar revisão' : 'Salvar cartão',
      'primary',
      checked() &&
        (!same || !receipt) &&
        (!repository || !receipt || receipt.owner)
        ? ''
        : 'disabled',
    ) +
    '</div></div>' +
    (receipt
      ? '<div class="receipt"><div class="receipt-line"><span>Salvo nesta prévia · ' +
        esc(receipt.nick) +
        ' · revisão ' +
        receipt.revision +
        '</span><a href="#recibo">Ver recibo</a></div></div>'
      : '') +
    '</section>'
  );
}
function model() {
  const teamIds = quarters.flat(),
    ratings = [72, 41, 69, 75, 78, 62, 67, 58];
  const probabilities = {};
  for (const format of [3, 5])
    probabilities[format] = teamIds.map((_, a) =>
      teamIds.map((_, b) =>
        modelKey === 'neutral'
          ? 0.5
          : 1 /
            (1 +
              Math.exp((ratings[b] - ratings[a]) / (format === 3 ? 26 : 22))),
      ),
    );
  if (modelKey === 'missing') delete probabilities[5];
  return { teamIds, probabilities };
}
function simulate() {
  const key = modelKey + JSON.stringify(picks);
  if (key !== memo) {
    const begin = performance.now();
    analysis = analyzePlayoffs(quarters, model(), picks);
    window.previewPerf = {
      ...(window.previewPerf || {}),
      analysisMs: performance.now() - begin,
    };
    memo = key;
  }
  return analysis;
}
function metric(row) {
  return (
    '<strong class="big-prob">' +
    fmt(row.jointProbability) +
    '</strong><div class="model-stats"><span>Chance de cumprir os três desafios</span><small>Acertar o bronze · ' +
    fmt(row.bronzeProbability) +
    '</small><small>Pontos esperados · ' +
    row.expectedPoints.toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) +
    '/15</small></div>'
  );
}
function simPage() {
  const stats = simulate();
  const visibleModel =
    '<label for="sim-model">Modelo</label><select id="sim-model">' +
    [
      ['example', 'Forças fictícias'],
      ['neutral', 'Neutro 50/50'],
      ['missing', 'Edição sem MD5'],
    ]
      .map(
        ([k, n]) =>
          '<option value="' +
          k +
          '" ' +
          (modelKey === k ? 'selected' : '') +
          '>' +
          n +
          '</option>',
      )
      .join('') +
    '</select>';
  return (
    '<section class="panel model-controls"><div class="simulate-head"><div><h2>Simulação dos playoffs</h2><p>O objetivo é acertar duas quartas, uma semifinal e o campeão no mesmo torneio.</p></div>' +
    help('Como a simulação é calculada?', 'method') +
    '</div><div class="sub-section">' +
    visibleModel +
    '</div></section>' +
    '<div class="model-grid"><section class="panel"><span class="eyebrow">SUAS ESCOLHAS</span><h2>Simular seu cartão</h2>' +
    (stats.card
      ? metric(stats.card)
      : '<p>' +
        (stats.available
          ? 'Escolha os sete vencedores do título para calcular a chance do seu cartão.'
          : esc(stats.reason) + ' O cartão manual segue disponível.') +
        '</p>') +
    '<div class="model-actions"><a class="outline" href="#cartao">Voltar ao cartão</a></div></section><section class="panel"><span class="eyebrow">ESCOLHAS DO MODELO</span><h2>Sugestão de cartão</h2>' +
    (stats.available && recommendation
      ? metric(stats.recommendation) +
        '<p class="suggest-list">Campeão: ' +
        label(stats.recommendation.picks.final) +
        ' · Bronze: ' +
        label(stats.recommendation.picks.bronze) +
        '</p>'
      : '<p>' +
        (stats.available
          ? 'Compare os 256 cartões possíveis e veja qual tem a maior chance conjunta.'
          : 'A sugestão aguarda as probabilidades da final MD5.') +
        '</p>') +
    '<div class="model-actions">' +
    (recommendation && stats.available
      ? action('apply', 'Aplicar ao rascunho', 'primary')
      : action(
          'suggest',
          'Sugerir cartão',
          'outline',
          stats.available ? '' : 'disabled',
        )) +
    '</div></section></div>'
  );
}
function logoButton(item) {
  const text =
    item.group + ' · ' + label(item.id) + ' · ' + statuses[item.state];
  return (
    '<button type="button" data-inspect="' +
    esc(text) +
    '" aria-label="' +
    esc(text) +
    '" data-state="' +
    item.state +
    '">' +
    crest(item.id) +
    '</button>'
  );
}
function strip(list, phase) {
  const sizes = phase === 3 ? [4, 2, 1, 1] : [2, 6, 2];
  let i = 0;
  return (
    '<div class="strip-scroll"><div class="strip">' +
    sizes
      .map((n, g) => {
        const items = list.slice(i, (i += n));
        return (
          '<span class="strip-group ' +
          (phase === 3 && g === 3 ? 'bronze' : '') +
          '">' +
          items.map(logoButton).join('') +
          '</span>'
        );
      })
      .join('') +
    '</div></div>'
  );
}
function mini(row, i) {
  if (i === 3 && when === 'before') return '';
  const list = row.phases[i];
  const name = stages[i];
  if (!list)
    return (
      '<div class="phase-minirow"><b>' +
      name +
      '</b><span class="absent-mini">Sem cartão</span></div>'
    );
  return (
    '<div class="phase-minirow"><b>' +
    name +
    '</b>' +
    strip(list, i) +
    '<span class="sc">' +
    row.scores[i] +
    '/' +
    (i === 3 ? 15 : 10) +
    '</span><a href="' +
    rankHref(row.player.id, i) +
    '" aria-label="Ver cartão de ' +
    row.player.nick +
    ' em ' +
    name +
    '"><span class="stage-link-text">Ver cartão </span>↗</a></div>'
  );
}
function rankingPage() {
  const rows = standings(when);
  return (
    '<section class="panel"><div class="box-head"><div><h2>Geral do Major</h2><p>Primeiro os pontos do grupo. Em empate, contam os desafios concluídos. ' +
    help('Regras da classificação', 'rules') +
    '</p></div><label class="rank-when">Cenário<select id="when">' +
    [
      ['final', 'Torneio encerrado'],
      ['live', 'Playoffs em andamento'],
      ['before', 'Antes das quartas'],
    ]
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (when === k ? 'selected' : '') +
          '>' +
          v +
          '</option>',
      )
      .join('') +
    '</select></label></div>' +
    '<div class="table-head" aria-hidden="true"><span>Pos.</span><span>Participante</span>' +
    ['S1', 'S2', 'S3', 'Playoffs']
      .map((s) => '<span class="phase-value">' + s + '</span>')
      .join('') +
    '<span>Pontos</span><span>Desafios</span></div>' +
    rows
      .map((r) => {
        const id = r.player.id,
          isOpen = expanded.has(id);
        return (
          '<div class="rank-player"><button type="button" class="rank-tap" data-expand="' +
          id +
          '" aria-expanded="' +
          isOpen +
          '" aria-controls="phases-' +
          id +
          '" aria-label="' +
          r.place +
          'º, ' +
          r.player.nick +
          ', ' +
          r.points +
          ' pontos e ' +
          r.secondary +
          ' desafios"><span>' +
          r.place +
          'º</span><span class="who">' +
          r.player.nick +
          '</span>' +
          r.scores
            .map(
              (s, i) =>
                '<span class="phase-value">' +
                (s ?? (i === 3 && when === 'before' ? 'Futura' : '—')) +
                '</span>',
            )
            .join('') +
          '<span class="total">' +
          r.points +
          '/45</span><span class="secondary">' +
          r.secondary +
          '/10</span></button><div id="phases-' +
          id +
          '" ' +
          (isOpen ? '' : 'hidden') +
          '>' +
          stages.map((_, i) => mini(r, i)).join('') +
          '<div class="phase-minirow"><a style="grid-column:1/-1" href="' +
          rankHref(id, 'desafios') +
          '">Ver os dez desafios ↗</a></div></div></div>'
        );
      })
      .join('') +
    '<p class="rank-legend">✓ Acertou · × Errou · • Em aberto. ' +
    (when === 'final'
      ? 'Mira e Eco dividem o primeiro lugar e o prêmio deste exemplo.'
      : when === 'before'
        ? 'Os envios dos playoffs ainda podem mudar até o fechamento.'
        : 'A classificação pode mudar até a última série.') +
    '</p></section>'
  );
}
function detail(id, phase) {
  const player = players.find((p) => p.id === id);
  if (!player) return;
  const row = record(player, when);
  if (phase === 'desafios') {
    modal(
      'Desafios de ' + player.nick,
      '<p>' +
        row.secondary +
        ' de 10 concluídos · ' +
        row.points +
        ' pontos do grupo.</p>' +
        row.challenges
          .map(
            ([k, s]) =>
              '<div class="challenge-line"><b>' +
              k +
              '</b><span>' +
              s +
              '</span></div>',
          )
          .join('') +
        '<p class="meta">A participação vale pelo cartão aceito pelo grupo dentro do prazo. O bronze não entra no desempate.</p>',
    );
    return;
  }
  const i = Number(phase);
  if (!Number.isInteger(i) || !row.phases[i]) return;
  const rows = row.phases[i]
    .map(
      (it) =>
        '<tr><td>' +
        it.group +
        '</td><td>' +
        crest(it.id) +
        label(it.id) +
        '</td><td>' +
        statuses[it.state] +
        '</td></tr>',
    )
    .join('');
  modal(
    stages[i] + ' · ' + player.nick,
    '<p><b>' +
      row.scores[i] +
      '/' +
      (i === 3 ? 15 : 10) +
      ' pontos</b> · Cartão de exemplo · Neutro 50/50</p><table class="detail-table"><thead><tr><th>Posição</th><th>Escolha</th><th>Estado</th></tr></thead><tbody>' +
      rows +
      '</tbody></table>',
  );
}
function receiptPage() {
  if (!receipt)
    return '<section class="panel"><h2>Recibo</h2><p>O recibo aparecerá após salvar um cartão neste navegador.</p><a href="#cartao">Voltar ao cartão</a></section>';
  return (
    '<section class="panel"><div class="box-head"><div><h2>Cartão salvo · ' +
    esc(receipt.nick) +
    '</h2><p>Revisão ' +
    receipt.revision +
    (repository ? ' · Leitura em ' : ' · ') +
    new Date(receipt.at).toLocaleString('pt-BR') +
    (repository
      ? ' · conferido pela API isolada'
      : ' · armazenamento local da prévia') +
    '</p></div><span class="target">D1</span></div><table class="detail-table"><thead><tr><th>Posição</th><th>Escolha registrada</th></tr></thead><tbody>' +
    keys
      .map(
        (k, i) =>
          '<tr><th scope="row">' +
          names[i] +
          '</th><td>' +
          crest(receipt.picks[k]) +
          label(receipt.picks[k]) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table><div class="action-row"><a href="#cartao">Voltar ao cartão</a>' +
    (repository
      ? '<a data-share href="' +
        esc(repository.link(receipt.id)) +
        '">Abrir por ID</a>'
      : '') +
    action('reread', 'Reler recibo', 'outline') +
    (repository && receipt.owner && receipt.revision !== editBase?.revision
      ? action('use-saved', 'Usar versão relida no rascunho', 'outline')
      : '') +
    '</div></section>'
  );
}
function render() {
  const start = performance.now();
  active = tab();
  const ranking = active === 'ranking';
  document.querySelector('.preview-hero .hero-art').src = asset(
    ranking ? 'banner-ranking.webp' : 'fallen-farewell.webp',
  );
  document.querySelector('.preview-hero h1').innerHTML = ranking
    ? 'Ranking <em>Broxas</em>'
    : 'Chave dos <em>Playoffs</em>';
  document.querySelector('.preview-hero p').textContent = ranking
    ? 'Consulte os cartões e acompanhe os dois critérios de classificação do Major.'
    : 'Escolha quem avança nas quartas e semifinais, quem leva o título e quem fica com o bronze.';
  for (const a of document.querySelectorAll('.views a')) {
    if (a.hash.slice(1) === (active === 'recibo' ? 'cartao' : active))
      a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  $('content').innerHTML = ranking
    ? rankingPage()
    : active === 'simulacao'
      ? simPage()
      : active === 'recibo'
        ? receiptPage()
        : cardPage();
  const parts = location.hash.slice(1).split('/');
  if (ranking && parts.length === 3) detail(parts[1], parts[2]);
  window.previewPerf = {
    ...(window.previewPerf || {}),
    renderMs: performance.now() - start,
  };
}
function inspect(text, el) {
  const box = document.createElement('div');
  box.className = 'tooltip';
  box.id = 'pick-tip';
  box.role = 'tooltip';
  box.textContent = text;
  document.body.append(box);
  const r = el.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  box.style.left =
    Math.min(innerWidth - b.width - 5, Math.max(5, r.left)) + 'px';
  box.style.top = Math.max(4, r.top - b.height - 5) + 'px';
  el.setAttribute('aria-describedby', 'pick-tip');
}
function hideTip() {
  document
    .querySelectorAll('[aria-describedby="pick-tip"]')
    .forEach((el) => el.removeAttribute('aria-describedby'));
  $('pick-tip')?.remove();
}
for (const eventName of ['focusin', 'pointerover'])
  document.addEventListener(eventName, (e) => {
    const el = e.target.closest('[data-inspect]');
    if (el) {
      hideTip();
      inspect(el.dataset.inspect, el);
    }
  });
for (const eventName of ['focusout', 'pointerout'])
  document.addEventListener(eventName, (e) => {
    if (e.target.closest('[data-inspect]')) hideTip();
  });
window.addEventListener('scroll', hideTip, true);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideTip();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'sim-model') {
    modelKey = e.target.value;
    saveDraft();
    recommendation = false;
    render();
    $('sim-model').focus({ preventScroll: true });
  }
  if (e.target.id === 'when') {
    when = e.target.value;
    render();
    $('when').focus({ preventScroll: true });
  }
});
document.addEventListener('click', async (e) => {
  const link = e.target.closest('a[href^="#ranking/"]');
  if (
    link &&
    active === 'ranking' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.shiftKey &&
    !e.altKey
  ) {
    e.preventDefault();
    const [, player, phase] = link.hash.slice(1).split('/');
    history.pushState(null, '', link.hash);
    link.focus({ preventScroll: true });
    detail(player, phase);
    return;
  }
  const el = e.target.closest('button');
  if (!el) return;
  if (el.dataset.key) {
    const { key, team } = el.dataset,
      old = picks;
    picks = normalizePlayoffDraft(quarters, { ...picks, [key]: team });
    const removed = keys.filter((k) => old[k] && !picks[k]);
    notice = removed.length
      ? 'Escolha novamente: ' +
        removed.map((k) => names[keys.indexOf(k)]).join(', ') +
        '. As demais escolhas foram mantidas.'
      : '';
    saveDraft();
    render();
    document
      .querySelector('[data-key="' + key + '"][data-team="' + team + '"]')
      ?.focus({ preventScroll: true });
    say(notice || 'Vencedor selecionado: ' + label(team));
    return;
  }
  if (el.dataset.inspect) {
    hideTip();
    modal('Detalhe do pick', '<p>' + esc(el.dataset.inspect) + '</p>');
    return;
  }
  if (el.dataset.expand) {
    const id = el.dataset.expand,
      section = $('phases-' + id),
      open = section.hidden;
    section.hidden = !open;
    el.setAttribute('aria-expanded', String(open));
    open ? expanded.add(id) : expanded.delete(id);
    return;
  }
  switch (el.dataset.action) {
    case 'sample':
      picks = { ...sample };
      saveDraft();
      notice =
        'Cartão de exemplo carregado. Você pode alterar qualquer vencedor.';
      render();
      break;
    case 'sim':
      location.hash = 'simulacao';
      break;
    case 'suggest':
      recommendation = true;
      render();
      break;
    case 'apply':
      picks = { ...simulate().recommendation.picks };
      saveDraft();
      notice = 'Sugestão aplicada ao rascunho.';
      location.hash = 'cartao';
      break;
    case 'rules':
      modal(
        'Pontos e desempate',
        '<p><b>Até 45 pontos.</b> Cada suíço vale 10 pontos. Nos playoffs, cada vencedor correto das sete posições do título soma 2, e o bronze soma 1. Vale acertar o vencedor da posição mesmo com outro adversário.</p><p><b>Até 10 desafios.</b> Contam os quatro cartões válidos no prazo do grupo, cinco ou mais acertos em cada suíço e, nos playoffs, duas quartas certas, uma semifinal certa e o campeão. Cada desafio vale um. O bronze é opcional e só vale pontos do grupo.</p><p>Empate nos dois critérios divide a colocação e o prêmio, quando aplicável. O jogo da Valve tem envio próprio.</p>',
      );
      break;
    case 'method':
      modal(
        'Como ler a simulação',
        '<p>A chance conjunta é a probabilidade de cumprir os três desafios esportivos na mesma chave. Pontos esperados e chance de bronze aparecem separadamente.</p><p>A sugestão testa os 256 cartões com as probabilidades de série do modelo. Em empate de chance conjunta, prefere a maior chance de bronze. As forças e confrontos desta prévia são fictícios.</p>',
      );
      break;
    case 'confirm':
      modal(
        'Salvar o cartão de exemplo',
        '<label>Seu nick<input id="preview-nick" class="preview-input" maxlength="40" value="' +
          esc(nick) +
          '"></label><p>' +
          (repository
            ? 'O recibo será conferido no banco isolado.'
            : 'O recibo ficará neste navegador.') +
          '</p>',
        action('close', 'Voltar') +
          action('confirmNick', 'Continuar', 'primary'),
      );
      break;
    case 'confirmNick': {
      const value = $('preview-nick').value.trim();
      if (!value) {
        $('preview-nick').focus();
        return;
      }
      nick = value;
      saveDraft();
      modal(
        'Deseja realmente salvar como “' + nick + '”?',
        '<p>Confira o nick antes de confirmar. No site, os pontos deste cartão serão atribuídos a essa pessoa.</p>' +
          (repository
            ? '<label><input type="checkbox" id="accept-d1"> Li e aceito o regulamento D1 deste ensaio.</label>'
            : ''),
        action('confirm', 'Corrigir nick') +
          action('save', 'Confirmar e salvar', 'primary'),
      );
      break;
    }
    case 'save': {
      if (!checked()) return;
      if (repository) {
        if (!$('accept-d1')?.checked) {
          $('accept-d1')?.focus();
          return;
        }
        el.disabled = true;
        try {
          receipt = await repository.save({ nick, picks }, editBase);
          editBase = receipt;
          closeModal();
          notice = '';
          history.replaceState(null, '', repository.link(receipt.id));
          render();
        } catch (error) {
          closeModal();
          notice = error.message;
          render();
        }
        break;
      }
      const next = {
        nick,
        picks: { ...picks },
        revision: (receipt?.revision ?? 0) + 1,
        at: Date.now(),
        rulesVersion: 'D1',
      };
      put('receipt', next);
      receipt = get('receipt');
      closeModal();
      notice = '';
      location.hash = 'recibo';
      break;
    }
    case 'reread':
      try {
        receipt = repository
          ? await repository.read(receipt.id)
          : get('receipt');
      } catch (error) {
        say(error.message);
        break;
      }
      render();
      say(
        'Revisão ' +
          receipt.revision +
          (repository
            ? ' confirmada pela API isolada.'
            : ' relida do armazenamento desta prévia.'),
      );
      break;
    case 'use-saved':
      if (!repository || !receipt?.owner) break;
      picks = normalizePlayoffDraft(quarters, receipt.picks);
      nick = receipt.nick;
      editBase = receipt;
      saveDraft();
      notice = 'Rascunho atualizado pela revisão ' + editBase.revision + '.';
      location.hash = 'cartao';
      break;
    case 'close':
      closeModal();
      break;
  }
});
window.addEventListener('hashchange', () => {
  hideTip();
  if (dialog.open) closeModal();
  render();
});
render();
