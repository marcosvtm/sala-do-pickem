import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { advancingSeeds, formGames } from '../server/stage2-field.js';
import { agendaContext, parseSchedule, pglTeamId } from '../server/agenda.js';
import { parsePgl } from '../server/results.js';
import { lastSwissSeries, threeHours } from '../server/stage2-activation.js';
import { valvePoints } from '../server/stage2-ratings.js';
import baseline from '../server/future-agenda-baseline.json' with { type: 'json' };
import weekly from '../research/stage3-hltv-2026-11-30.json' with { type: 'json' };

// Frozen public inputs, in argument order, relative to the shared Major workspace:
// "Stage 2/insumos/pgl-stage-1.json"
// docs/strategic-revision/evidence/tournament-audit/pgl-stage2-post.json
// "Stage 3/insumos/edicao-publica-stage-2.json" (public /data/edition-s2.json)
// docs/strategic-revision/evidence/tournament-audit/pgl-stage3-opening.json
// event/pgl-stage.js
// forecast/source/standings_global_2026_11_02.md
// The last argument is the output path. Use a temporary output for replay;
// compare against dist/data/edition-s3.json before installing any later edition.
const [s1Path, s2Path, priorPath, nextPath, rosterPath, valvePath, outPath] = process.argv.slice(2);
if (!outPath) throw Error('Expected six input paths and the output JSON path.');
const sources = await Promise.all([s1Path, s2Path, priorPath, nextPath, rosterPath, valvePath].map(path => readFile(path, 'utf8')));
const [first, second, prior, third] = sources.slice(0, 4).map(text => JSON.parse(text));
const [, , , , rosterJs, valve] = sources;
const cutoff = '2026-12-01T17:26:00Z';
const source = 'https://news.pglesports.com/api/groupStageEndpoint?stage=';
const invited = JSON.parse(/D=\{1:\[[^\]]+\],2:\[[^\]]+\],3:(\[[^\]]+\])/.exec(rosterJs)[1]);
const secondContext = agendaContext(prior.teams, prior.games);
const qualified = advancingSeeds(parsePgl(second, null, secondContext), prior.teams);
const ids = [...invited, ...qualified.map(t => t.id)];
if (prior.id !== 'sg26-s2-v1' || invited.length !== 8 || ids.length !== 16 || new Set(ids).size !== 16)
  throw Error('S3 requires eight PGL direct invitations and the eight distinct S2 qualifiers.');

const byId = new Map();
for (const row of third.filter(row => row.round.startsWith('opening round'))) {
  for (const side of ['left', 'right']) {
    const id = pglTeamId(row[side + 'TeamKey']);
    if (!ids.includes(id) || byId.has(id)) throw Error('Unknown or repeated S3 opening opponent.');
    const existing = prior.teams.find(team => team.id === id);
    byId.set(id, { id, name: existing?.name ?? row[side + 'Team'], short: existing?.short ?? row[side + 'Strict'],
      logo: existing?.logo ?? id + (id === 'furia' ? '.webp' : '.svg') });
  }
}
if (byId.size !== 16) throw Error('S3 opening draw incomplete.');
const teams = ids.map(id => byId.get(id));
const dates = new Set(baseline.stage3.rows.map(r => r.date));
const games = parseSchedule(third, { dates, teamIndex: new Map(ids.map((id, i) => [id, i])) });
const opening = games.filter(game => game.round === 1);
if (games.length !== 33 || games.some(g => g.bo !== 3 || g.status !== 'upcoming') ||
    opening.length !== 8 || opening.some(g => g.a == null || g.b == null || Math.abs(g.a - g.b) !== 8))
  throw Error('Official S3 schedule or seeding mismatch.');
const secondGames = parseSchedule(second, secondContext);
const allGames = [...formGames(first), ...secondGames.map(g => ({
  at: g.at / 1000, bo: g.bo, a: prior.teams[g.a].id, b: prior.teams[g.b].id,
  winA: Number(g.series[0] > g.series[1]),
}))].sort((a,b) => a.at - b.at);
if (allGames.length !== 66 || secondGames.some(g => g.status !== 'end')) throw Error('Both previous stages must be final.');

const rosters = Object.fromEntries(ids.map(id => {
  const players = new RegExp('(?:^|[^\\w])"?' + id + '"?:\\{players:(\\[[^\\]]+\\])').exec(rosterJs);
  if (!players) throw Error('Missing PGL roster for ' + id);
  return [id, { roster: JSON.parse(players[1]).map(n => n.toLowerCase().replace(/[^a-z0-9]/g, '')) }];
}));
const vrs = valvePoints(valve, ids, '2026-11-02', rosters);
if (!vrs || Object.keys(weekly.positions).length !== 16 || new Set(Object.values(weekly.positions)).size !== 16)
  throw Error('Incomplete or ambiguous rankings.');
const python = process.env.STAGE2_PYTHON ?? (process.platform === 'win32' ? 'py' : 'python3');
const script = fileURLToPath(new URL('calibrate-form.py', import.meta.url));
function replay(mode, games, cut) {
  const proc = spawnSync(python, [...(python === 'py' ? ['-3'] : []), script, mode], {
    input: JSON.stringify({ games, cutoff: Math.floor(Date.parse(cut) / 1000) }), encoding: 'utf8'
  });
  if (proc.status !== 0) throw Error(proc.stderr || proc.error?.message || 'Form replay failed.');
  return JSON.parse(proc.stdout);
}
const previousForm = replay('--stage2', allGames.slice(0, 33), prior.cutoff);
for (const t of prior.teams) {
  for (const key of ['elo', 'formElo']) {
    if (Math.abs(previousForm[t.id][key] - t[key]) > 1e-6)
      throw Error('Original Stage 2 ' + key + ' differs for ' + t.id + ': ' + previousForm[t.id][key] + ' / ' + t[key]);
  }
}
const form = replay('--stage3', allGames, cutoff);
for (const team of teams) {
  const hltvRank = weekly.positions[team.id];
  if (!Number.isInteger(hltvRank) || hltvRank < 1 || !Number.isFinite(form[team.id]?.formElo))
    throw Error('Unverified ranking or form for ' + team.id);
  Object.assign(team, { vrs: vrs[team.id], hltvRank }, form[team.id]);
}
const edition = {
  id: 'sg26-s3-v1', version: 'sg26-s3-20261201', editionVersion: 'sg26-s3-20261201.1', revision: 1, cutoff,
  startsAt: new Date(Math.min(...opening.map(g => g.at))).toISOString(), opensNotBefore: lastSwissSeries(secondGames) + threeHours,
  teams, games, links: baseline.stage3.rows.map(r => r.hltvUrl), formCoverage: 'history-plus-stage1-stage2',
  modelStatus: { neutral: 'ready', custom: 'ready', vrs: 'ready', elo: 'ready', hltv: 'ready', study: 'pending' },
  modelDates: { vrs: '2026-11-02', hltv: weekly.date, elo: cutoff.slice(0,10) },
  sources: { vrs: 'https://github.com/ValveSoftware/counter-strike_regional_standings/blob/f8c55f250fdef796d708aa32814587932154fa04/live/2026/standings_global_2026_11_02.md',
    hltv: weekly.source, form: source + '2', schedule: source + '3', invitations: 'https://www.pglesports.com/cs2/pgl-major-singapore-2026/' },
  verification: { sha256: Object.fromEntries(['stage1','stage2','stage2Edition','stage3','pglRosters','valveRanks']
    .map((name, i) => [name, createHash('sha256').update(sources[i]).digest('hex')])), verifiedSeries: [33,33], verifiedOpeningPairs: 8 }
};
if (!(edition.opensNotBefore <= Date.parse(cutoff) && Date.parse(cutoff) < Date.parse(edition.startsAt) - 3600000))
  throw Error('Source freeze is outside the S3 participation window.');
await writeFile(outPath, JSON.stringify(edition, null, 2) + '\n', 'utf8');
