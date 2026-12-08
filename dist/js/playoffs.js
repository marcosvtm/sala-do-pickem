// D1, Singapore. The bronze participants are the two losers of the predicted semifinals.
export const PLAYOFF_RULE_VERSION = 'D1';
export const PLAYOFF_POSITIONS = Object.freeze(['q1', 'q2', 'q3', 'q4', 's1', 's2', 'final', 'bronze']);
const quarters = PLAYOFF_POSITIONS.slice(0, 4);
const semis = PLAYOFF_POSITIONS.slice(4, 6);
const title = PLAYOFF_POSITIONS.slice(0, 7);
const challengeGroups = { quarters, semis, champion: ['final'] };
const thresholds = { quarters: 2, semis: 1, champion: 1 };

export function validQuarterfinals(pairs) {
  return Array.isArray(pairs) && pairs.length === 4 &&
    pairs.every(pair => Array.isArray(pair) && pair.length === 2 &&
      pair.every(id => typeof id === 'string' && id.trim().length > 0)) && new Set(pairs.flat()).size === 8;
}

function blankPicks() {
  return Object.fromEntries(PLAYOFF_POSITIONS.map(key => [key, null]));
}

function validShape(picks) {
  return picks != null && typeof picks === 'object' && !Array.isArray(picks) &&
    Object.keys(picks).every(key => PLAYOFF_POSITIONS.includes(key) &&
      (picks[key] === null || typeof picks[key] === 'string'));
}

function contestants(pairs, picks, key) {
  if (key === 's1') return [picks.q1, picks.q2];
  if (key === 's2') return [picks.q3, picks.q4];
  if (key === 'final') return [picks.s1, picks.s2];
  if (key === 'bronze') return [
    picks.s1 === picks.q1 ? picks.q2 : picks.q1,
    picks.s2 === picks.q3 ? picks.q4 : picks.q3,
  ];
  return pairs[quarters.indexOf(key)];
}

export function validPlayoffCard(pairs, picks) {
  if (!validQuarterfinals(pairs) || !validShape(picks)) return false;
  return title.every(key => typeof picks[key] === 'string' && contestants(pairs, picks, key).includes(picks[key])) &&
    (picks.bronze == null || contestants(pairs, picks, 'bronze').includes(picks.bronze));
}

// Bit i chooses the right-hand team in position i. The first 7 bits define the entire title path.
function world(pairs, bits, seriesChance, unit = 1) {
  const picks = {};
  let mass = unit === 1 ? 1 : 1n, titleMass = mass;
  for (const [i, key] of PLAYOFF_POSITIONS.entries()) {
    const [a, b] = contestants(pairs, picks, key);
    const right = (bits >> i) & 1;
    picks[key] = right ? b : a;
    if (seriesChance) {
      const p = seriesChance(a, b, key === 'final' ? 5 : 3);
      mass *= right ? unit - p : p;
      if (key === 'final') titleMass = mass;
    }
  }
  return { picks, mass, titleMass };
}

const allWorlds = pairs => Array.from({ length: 256 }, (_, bits) => world(pairs, bits).picks);

// Upstream decisions take precedence in an edit. Keep any later winner that still belongs
// to at least one legal completion, including when a different upstream pick has gone blank.
function partialDraft(pairs, picks, until) {
  let remaining = allWorlds(pairs);
  const draft = blankPicks();
  for (const key of PLAYOFF_POSITIONS) {
    if (key === until) break;
    if (typeof picks?.[key] !== 'string') continue;
    const legal = remaining.filter(outcome => outcome[key] === picks[key]);
    if (legal.length) {
      draft[key] = picks[key];
      remaining = legal;
    }
  }
  return { draft, remaining };
}

export function normalizePlayoffDraft(pairs, picks) {
  if (!validQuarterfinals(pairs)) throw new Error('Quartas de final inválidas.');
  return partialDraft(pairs, picks).draft;
}

export function playoffCandidates(pairs, picks, position) {
  if (!validQuarterfinals(pairs) || !PLAYOFF_POSITIONS.includes(position)) return [];
  if (quarters.includes(position)) return [...pairs[quarters.indexOf(position)]];
  const { draft } = partialDraft(pairs, picks, position);
  if (position === 'bronze' && !semis.every(key => draft[key])) return [];
  const sides = contestants(pairs, draft, position);
  return sides.every(Boolean) ? sides : [];
}

// The home can show one qualified team before its opponent has been chosen.
export function playoffSeats(pairs, picks, position) {
  if (position !== 'bronze') return contestants(pairs, picks, position);
  return semis.map((semi, i) => {
    const a = picks[quarters[i * 2]], b = picks[quarters[i * 2 + 1]];
    return picks[semi] === a && a ? b : picks[semi] === b && b ? a : null;
  });
}

// A round is a destination to reach. The separate champion spot chooses the final winner.
export function advancePlayoffTeam(pairs, picks, team, destination) {
  const index = pairs.findIndex(pair => pair.includes(team));
  if (index < 0) return null;
  const quarter = quarters[index], semi = semis[Math.floor(index / 2)];
  const next = { ...picks, [quarter]: team };
  if (destination === 'bronze') {
    const rival = picks[quarters[index ^ 1]];
    if (!rival) return null;
    next[semi] = rival;
    next.bronze = team;
  } else if (destination === 'final' || destination === 'champion') {
    next[semi] = team;
    if (destination === 'champion') next.final = team;
  } else if (destination !== semi && destination !== quarter) return null;
  return normalizePlayoffDraft(pairs, next);
}

// D1 tests each fixed position independently of the predicted opponent.
export function scorePlayoffCard(pairs, picks, results = {}, { closed = true, eligible = true } = {}) {
  const accepted = validPlayoffCard(pairs, picks) && eligible === true;
  const unknownEntry = eligible == null || (picks != null && eligible === true && !accepted);
  const participation = unknownEntry ? 'unknown' : accepted ? 'achieved' : closed ? 'failed' : 'pending';
  const base = {
    participation, provisional: !closed, points: null, hits: null, sportingCredits: null,
    positions: Object.fromEntries(PLAYOFF_POSITIONS.map(key => [key, 'unknown'])),
    challenges: Object.fromEntries(Object.keys(challengeGroups).map(key => [key, 'unknown'])),
  };
  if (!accepted) {
    if (!unknownEntry) {
      for (const name of Object.keys(base.challenges)) base.challenges[name] = closed ? 'failed' : 'pending';
      base.sportingCredits = 0;
    }
    return base;
  }
  if (!validShape(results)) return base;
  const decided = PLAYOFF_POSITIONS.filter(key => results[key] != null);
  const finished = decided.length === PLAYOFF_POSITIONS.length;
  const complete = finished && validPlayoffCard(pairs, results);
  if (finished && !complete) return base;
  const possible = complete ? [results] : allWorlds(pairs).filter(outcome =>
    decided.every(key => results[key] === outcome[key]));
  if (!possible.length) return base;
  let hits = 0, points = 0, sportingCredits = 0;
  const { positions, challenges } = base;
  for (const key of PLAYOFF_POSITIONS) {
    if (picks[key] == null) positions[key] = 'unpicked';
    else if (results[key] === picks[key]) {
      positions[key] = 'hit';
      hits++;
      points += key === 'bronze' ? 1 : 2;
    } else if (results[key] != null || !possible.some(outcome => outcome[key] === picks[key])) {
      positions[key] = 'miss';
    } else positions[key] = decided.length ? 'possible' : 'pending';
  }
  for (const [name, keys] of Object.entries(challengeGroups)) {
    const target = thresholds[name];
    if (keys.filter(key => positions[key] === 'hit').length >= target) {
      challenges[name] = 'achieved';
      sportingCredits++;
    } else if (!possible.some(outcome => keys.filter(key => outcome[key] === picks[key]).length >= target)) {
      challenges[name] = 'failed';
    } else challenges[name] = decided.length ? 'possible' : 'pending';
  }
  return { ...base, hits, points, sportingCredits };
}

export function playoffModelIssue(pairs, model) {
  if (!validQuarterfinals(pairs)) return 'Quartas de final ainda não confirmadas.';
  const { teamIds, probabilities } = model ?? {};
  if (!Array.isArray(teamIds) || teamIds.length !== 8 || new Set(teamIds).size !== 8 ||
      !pairs.flat().every(id => teamIds.includes(id))) return 'Elenco do modelo incompatível com a chave.';
  for (const format of [3, 5]) {
    const matrix = probabilities?.[format];
    if (!Array.isArray(matrix) || matrix.length !== 8 ||
        !Array.from(matrix).every(row => Array.isArray(row) && row.length === 8)) return 'Matriz MD' + format + ' indisponível.';
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = matrix[i][j];
        if (!Number.isFinite(p) || p < 0 || p > 1 || (i === j && p !== 0.5) ||
            Math.abs(p + matrix[j][i] - 1) > 1e-12) return 'Probabilidades MD' + format + ' inválidas.';
      }
    }
  }
  return null;
}

export const SUGGESTION_POLICY = 'D1.3';

// Every finite input is a binary fraction. Use a common power-of-two denominator
// for each series, so every complete outcome has exactly the same denominator.
// No epsilon or display rounding can promote a loss on a higher priority.
function integerLaw(probabilities) {
  let shift = 0;
  const parts = new Map();
  for (const matrix of [probabilities[3], probabilities[5]]) {
    for (const p of matrix.flat()) {
      if (parts.has(p)) continue;
      let n = p, k = 0;
      while (!Number.isInteger(n)) { n *= 2; k++; }
      shift = Math.max(shift,k);
      parts.set(p,[BigInt(n),k]);
    }
  }
  const unit = 1n << BigInt(shift);
  const values = new Map();
  for (const [p,[n,k]] of parts) values.set(p,n << BigInt(shift-k));
  return { unit, values };
}

export function betterForecast(a,b) {
  if (a.joint !== b.joint) return a.joint > b.joint;
  if (a.bronze !== b.bronze) return a.bronze > b.bronze;
  return a.points > b.points;
}

export function analyzePlayoffs(pairs, model, picks) {
  const reason = playoffModelIssue(pairs, model);
  if (reason) return { available: false, reason };
  const { teamIds, probabilities } = model;
  const index = new Map(teamIds.map((id, i) => [id, i]));
  const chance = (a, b, format) => probabilities[format][index.get(a)][index.get(b)];
  const {unit,values} = integerLaw(probabilities);
  const exactChance = (a,b,format) => values.get(chance(a,b,format));
  const exact = Object.fromEntries(PLAYOFF_POSITIONS.map(key => [key, new Map()]));
  const marginals = Object.fromEntries(PLAYOFF_POSITIONS.map(key => [key, new Map()]));
  const paths = Array.from({ length: 128 }, (_, bits) => {
    const left = world(pairs, bits, chance), right = world(pairs, bits + 128, chance);
    const exactLeft = world(pairs,bits,exactChance,unit);
    const exactRight = world(pairs,bits+128,exactChance,unit);
    for (const { picks: winners, mass } of [exactLeft,exactRight]) {
      for (const key of PLAYOFF_POSITIONS) {
        const id = winners[key];
        exact[key].set(id,(exact[key].get(id) ?? 0n) + mass);
      }
    }
    for (const { picks: winners, mass } of [left, right]) {
      for (const key of PLAYOFF_POSITIONS) {
        const id = winners[key];
        marginals[key].set(id, (marginals[key].get(id) ?? 0) + mass);
      }
    }
    return { titleCard: left.picks, mass: left.titleMass, exactMass:exactLeft.mass + exactRight.mass };
  });
  const success = (predicted, exactOnly = false) => {
    let sum = exactOnly ? 0n : 0;
    for (const { titleCard, mass, exactMass } of paths) {
      if (titleCard.final === predicted.final &&
          (titleCard.s1 === predicted.s1 || titleCard.s2 === predicted.s2) &&
          quarters.filter(key => titleCard[key] === predicted[key]).length >= 2) sum += exactOnly ? exactMass : mass;
    }
    return sum;
  };
  const estimate = (predicted, jointProbability) => {
    const bronzeProbability = marginals.bronze.get(predicted.bronze) ?? 0;
    const expectedPoints = title.reduce((sum, key) => sum + 2 * marginals[key].get(predicted[key]), bronzeProbability);
    return { picks: { ...predicted }, jointProbability, bronzeProbability, expectedPoints };
  };
  // Stable residual order: title path bits, then first semifinal loser.
  let best;
  for (const { titleCard } of paths) {
    const joint = success(titleCard,true);
    if (best && joint < best.joint) continue;
    const points = title.reduce((sum,key) => sum + 2n * exact[key].get(titleCard[key]),0n);
    for (const team of contestants(pairs,titleCard,'bronze')) {
      const bronze = exact.bronze.get(team);
      const candidate = {joint,bronze,points:points+bronze,picks:{...titleCard,bronze:team}};
      if (!best || betterForecast(candidate,best)) best = candidate;
    }
  }
  const recommendation = estimate(best.picks,success(best.picks));
  const card = validPlayoffCard(pairs, picks) ? estimate(picks, success(picks)) : null;
  return { available: true, titlePaths: 128, outcomeCount: 256, card, recommendation };
}
