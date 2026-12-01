import { scorePlayoffCard } from '../../dist/js/playoffs.js';
// Fictional tournament used for design review only, including seeds and series strengths.
export const teams = [
  ['furia', 'FURIA', 'furia.webp'],
  ['astralis', 'Astralis', 'astralis.svg'],
  ['spirit', 'Spirit', 'spirit.svg'],
  ['mouz', 'MOUZ', 'mouz.svg'],
  ['vitality', 'Vitality', 'vitality.svg'],
  ['falcons', 'Falcons', 'falcons.svg'],
  ['aurora', 'Aurora', 'aurora_gaming.svg'],
  ['navi', 'NAVI', 'natus_vincere.webp'],
  ['nip', 'NIP', 'ninjas_in_pyjamas.svg'],
  ['bb', 'BB TEAM', 'betboom_team.svg'],
  ['legacy', 'Legacy', 'legacy.svg'],
  ['fut', 'FUT', 'fut_esports.webp'],
  ['1win', '1win', '1win.svg'],
  ['g2', 'G2', 'g2_esports.webp'],
  ['nemiga', 'Nemiga', 'nemiga.webp'],
  ['100t', '100T', '100_thieves.svg'],
];
export const teamById = Object.fromEntries(teams.map((t) => [t[0], t]));
export const keys = ['q1', 'q2', 'q3', 'q4', 's1', 's2', 'final', 'bronze'];
export const names = [
  'Quarta 1',
  'Quarta 2',
  'Quarta 3',
  'Quarta 4',
  'Semifinal 1',
  'Semifinal 2',
  'Final',
  'Bronze',
];
export const quarters = [
  ['furia', 'astralis'],
  ['spirit', 'mouz'],
  ['vitality', 'falcons'],
  ['aurora', 'navi'],
];
export const sample = {
  q1: 'furia',
  q2: 'mouz',
  q3: 'falcons',
  q4: 'aurora',
  s1: 'furia',
  s2: 'falcons',
  final: 'furia',
  bronze: 'aurora',
};
export const official = {
  q1: 'furia',
  q2: 'spirit',
  q3: 'vitality',
  q4: 'aurora',
  s1: 'furia',
  s2: 'vitality',
  final: 'furia',
  bronze: 'aurora',
};
const stageIds = teams.map((t) => t[0]);
const stages = ['Stage 1', 'Stage 2', 'Stage 3', 'Playoffs'];
export { stages };
const bucket = (index) => (index < 2 ? '3–0' : index < 8 ? '3–1/3–2' : '0–3');
export function miniResult(picks, round) {
  if (round === 3)
    return keys.map((key, i) => ({
      id: picks[key],
      group: names[i],
      state: picks[key] === official[key] ? 'hit' : 'miss',
      points: i === 7 ? 1 : 2,
    }));
  const ids = stageIds.map((_, i) => stageIds[(i + round * 3) % 16]);
  return picks.map((id, i) => ({
    id,
    group: bucket(i),
    state:
      ids.indexOf(id) < 10 && bucket(ids.indexOf(id)) === bucket(i)
        ? 'hit'
        : 'miss',
    points: 1,
  }));
}
function makeSwiss(round, hits, seed) {
  let r = seed + 1;
  for (let attempt = 0; attempt < 100000; attempt++) {
    const ids = stageIds.slice();
    for (let i = ids.length - 1; i > 0; i--) {
      r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((r / 4294967296) * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const card = ids.slice(0, 10);
    if (
      miniResult(card, round).filter((x) => x.state === 'hit').length === hits
    )
      return card;
  }
  throw Error('Fixture could not produce requested score');
}
export const players = [
  ['mira', 'Mira', [5, 4, 5], sample],
  ['eco', 'Eco', [4, 5, 5], sample],
  ['vela', 'Vela', [4, 4, 6], sample],
  ['brisa', 'Brisa', [null, 0, 3], null],
].map(([id, nick, scores, playoff], p) => ({
  id,
  nick,
  cards: [
    ...scores.map((h, i) => (h === null ? null : makeSwiss(i, h, 12 * p + i))),
    playoff,
  ],
}));
export function items(player, phase, when) {
  if (!player.cards[phase] || (phase === 3 && when === 'before')) return null;
  const list = miniResult(player.cards[phase], phase);
  if (phase !== 3) return list;
  const results =
    when === 'live'
      ? Object.fromEntries(keys.slice(0, 4).map((k) => [k, official[k]]))
      : official;
  const score = scorePlayoffCard(quarters, player.cards[phase], results);
  return list.map((v, i) => ({
    ...v,
    state: ['hit', 'miss'].includes(score.positions[keys[i]])
      ? score.positions[keys[i]]
      : 'open',
  }));
}
export function record(player, when) {
  const phases = stages.map((_, i) => items(player, i, when)),
    challenges = [],
    scores = [];
  const outcome = (done, canChange) =>
    done ? 'Concluído' : canChange ? 'Ainda possível' : 'Encerrado sem êxito';
  for (const [i, list] of phases.entries()) {
    const upcoming = i === 3 && when === 'before';
    const played = Boolean(player.cards[i]);
    challenges.push([
      stages[i] + ' · envio no prazo',
      upcoming ? 'Pendente' : outcome(played, false),
    ]);
    if (list)
      scores[i] = list.reduce(
        (s, x) => s + (x.state === 'hit' ? x.points : 0),
        0,
      );
    else scores[i] = null;
    if (i < 3)
      challenges.push([
        stages[i] + ' · cinco acertos',
        outcome(played && scores[i] >= 5, false),
      ]);
    else
      for (const [label, indices, min] of [
        ['Duas quartas', [0, 1, 2, 3], 2],
        ['Uma semifinal', [4, 5], 1],
        ['Campeão', [6], 1],
      ]) {
        const n = indices.filter((j) => list?.[j].state === 'hit').length,
          open = indices.filter((j) => list?.[j].state === 'open').length;
        challenges.push([
          label,
          upcoming ? 'Pendente' : outcome(n >= min, n + open >= min),
        ]);
      }
  }
  return {
    player,
    phases,
    scores,
    challenges,
    points: scores.reduce((s, n) => s + (n ?? 0), 0),
    secondary: challenges.filter(([, v]) => v === 'Concluído').length,
  };
}
export function standings(when) {
  const rows = players
    .map((p) => record(p, when))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.secondary - a.secondary ||
        a.player.nick.localeCompare(b.player.nick),
    );
  rows.forEach((r, i) => {
    r.place =
      i &&
      r.points === rows[i - 1].points &&
      r.secondary === rows[i - 1].secondary
        ? rows[i - 1].place
        : i + 1;
  });
  return rows;
}
