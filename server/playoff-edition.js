import bundle from './playoff-ratings.json' with { type: 'json' };
import { references } from '../dist/js/playoff-models.js';
import stageThree from '../dist/data/edition-s3.json' with { type: 'json' };
import { PLAYOFF_POSITIONS, PLAYOFF_RULE_VERSION, playoffModelIssue, validQuarterfinals } from '../dist/js/playoffs.js';
import { majorPhases } from '../dist/js/major-phases.js';
import { progress } from '../dist/js/progress.js';
import { seriesWon } from './agenda.js';
import { futureAgendaConfig, parseFutureAgenda } from './future-agenda.js';

export const PLAYOFF_ID = majorPhases[3].id;
const source = futureAgendaConfig(PLAYOFF_ID).source;
const hour = 3600000;
const timestamp = n => Number.isSafeInteger(n) && n > 0;
const text = s => typeof s === 'string' && Boolean(s.trim());
const versionId = s => typeof s === 'string' && /^[a-z0-9][a-z0-9._-]{0,95}$/i.test(s);
const link = value => typeof value === 'string' && (/^https:\/\/[^\s]+$/.test(value) || /^\/(?!\/)[^\s]*$/.test(value));
const storedEdition = new WeakMap();

function reviewed(e) {
  const rules = e?.regulation, notice = e?.notice;
  return e?.id === PLAYOFF_ID && versionId(e.editionVersion) && e.rulesVersion === PLAYOFF_RULE_VERSION &&
    e.source === source && validQuarterfinals(e.quarters) &&
    Array.isArray(e.teams) && e.teams.length === 8 && e.quarters.flat().every(id => e.teams.some(t => t?.id === id)) &&
    timestamp(e.startsAt) && e.closesAt === e.startsAt - hour &&
    timestamp(e.verifiedAt) && timestamp(e.approvedAt) &&
    rules?.version === PLAYOFF_RULE_VERSION && link(rules.url) && text(rules.text) && timestamp(rules.publishedAt) &&
    notice?.version === PLAYOFF_RULE_VERSION && notice.closesAt === e.closesAt &&
    text(notice.channel) && text(notice.text) && timestamp(notice.sentAt) &&
    notice.sentAt >= rules.publishedAt && timestamp(notice.confirmedAt) && notice.confirmedAt >= notice.sentAt &&
    e.approvedAt >= Math.max(e.verifiedAt, notice.confirmedAt) &&
    e.opensNotBefore === e.approvedAt && e.opensNotBefore < e.closesAt;
}

// Trusted inputs only. A calendar refresh cannot publish rules or attest delivery to the group.
export function preparePlayoffEdition({ stage3Locks, pglRows, editionVersion, verifiedAt, regulation, notice, approvedAt, model, neutral }) {
  if (!Array.isArray(stage3Locks) || stage3Locks.length !== 33 || !stage3Locks.every(side => side === 0 || side === 1))
    throw Error('Stage 3 ainda não tem 33 resultados oficiais.');
  const advanced = progress(stage3Locks, stageThree.id).teams.flatMap((t, i) => t.wins === 3 ? [stageThree.teams[i].id] : []);
  const agenda = parseFutureAgenda(PLAYOFF_ID, pglRows);
  const games = agenda.games.filter(g => g.round === 1);
  const quarters = games.map(g => [agenda.teams[g.a]?.id, agenda.teams[g.b]?.id]);
  if (!validQuarterfinals(quarters) || advanced.length !== 8 || !advanced.every(id => quarters.flat().includes(id)))
    throw Error('As quartas da PGL e os oito classificados do Stage 3 precisam coincidir.');
  if (games.some(g => g.status !== 'upcoming')) throw Error('As quartas já começaram.');
  const startsAt = Math.min(...games.map(g => g.at));
  const teams = quarters.flat().map(id => {
    const { name, short, logo } = stageThree.teams.find(t => t.id === id);
    return { id, name, short, logo };
  });
  const edition = { id: PLAYOFF_ID, source, editionVersion, rulesVersion: PLAYOFF_RULE_VERSION,
    startsAt, closesAt: startsAt - hour, opensNotBefore: approvedAt, teams, quarters,
    verifiedAt, regulation, notice, approvedAt, model: model ?? null, ...(neutral === true && { neutral: true }),
    // Keep a trusted, offline fallback for the first agenda request, without substituting a live result.
    calendar: agenda };
  if (!reviewed(edition)) throw Error('Edição, prazo, publicação do regulamento, aviso confirmado e aceite precisam ser verificados antes da abertura.');
  return edition;
}

// Called by the trusted release workflow after the organizer supplies the publication and notice receipts.
// No public input authorizes it. Replays of the same installation are safe; a second draw cannot overwrite it.
export async function installReviewedPlayoffs(db, input) {
  const previous = await db.prepare('SELECT locks FROM stage_results WHERE stage=?').bind(stageThree.id).first();
  if (!previous) throw Error('Apuração oficial do Stage 3 indisponível.');
  if (input.stage3Locks && JSON.stringify(input.stage3Locks) !== JSON.stringify(JSON.parse(previous.locks)))
    throw Error('Os 33 resultados do Stage 3 diferem dos revisados.');
  const edition = preparePlayoffEdition({ ...input, stage3Locks: JSON.parse(previous.locks) });
  const payload = JSON.stringify(edition);
  const replay = JSON.stringify({ stage3: stageThree.id, locks: JSON.parse(previous.locks),
    source, pglRows: input.pglRows.filter(row => futureAgendaConfig(PLAYOFF_ID).rows.some(slot => slot.date === row.date)) });
  const result = await db.prepare(`INSERT INTO stage_editions(stage,attempted,activated_at,edition,replay)
    SELECT ?,unixepoch()*1000,?,?,? WHERE unixepoch()*1000 >= ? AND unixepoch()*1000 < ?
    AND EXISTS(SELECT 1 FROM stage_results WHERE stage=? AND locks=?)
    ON CONFLICT(stage) DO UPDATE SET attempted=excluded.attempted,activated_at=excluded.activated_at,
      edition=excluded.edition,replay=excluded.replay WHERE stage_editions.activated_at IS NULL`)
    .bind(PLAYOFF_ID, edition.approvedAt, payload, replay, edition.opensNotBefore, edition.closesAt, stageThree.id, previous.locks).run();
  if (!result.meta.changes) {
    const row = await db.prepare('SELECT edition FROM stage_editions WHERE stage=?').bind(PLAYOFF_ID).first();
    if (row?.edition !== payload) throw Error('A janela, os resultados ou a edição dos playoffs mudaram. Verifique antes de abrir.');
  }
  return readPlayoffEdition(db);
}

export async function readPlayoffEdition(db) {
  if (!db) return null;
  const row = await db.prepare('SELECT edition,activated_at FROM stage_editions WHERE stage=?').bind(PLAYOFF_ID).first();
  if (!row?.edition) return null;
  let edition;
  try { edition = JSON.parse(row.edition); } catch { return null; }
  if (!reviewed(edition) || row.activated_at !== edition.approvedAt) return null;
  storedEdition.set(edition, row.edition);
  return edition;
}

// Bind the same reviewed edition used to validate the ballot to the actual SQL write.
export function playoffWriteGuard(edition) {
  return edition ? {
    sql: ' AND unixepoch()*1000 >= ? AND EXISTS (SELECT 1 FROM stage_editions WHERE stage=? AND activated_at=? AND edition=?)',
    args: [edition.opensNotBefore, PLAYOFF_ID, edition.approvedAt, storedEdition.get(edition)],
  } : { sql: '', args: [] };
}

export function availablePlayoffModel(edition) {
  const model = edition?.model;
  return model && model.stage === PLAYOFF_ID && model.editionVersion === edition.editionVersion &&
    link(model.source) && timestamp(model.cutoff) && model.cutoff < edition.closesAt &&
    versionId(model.id) && !['manual','neutral','custom','vrs','hltv','elo'].includes(model.id) && versionId(model.version) &&
    !playoffModelIssue(edition.quarters, model) ? model : null;
}

export function playoffModels(edition) {
  const models = [];
  if (edition?.neutral === true) {
    const teamIds = edition.quarters.flat();
    const fair = teamIds.map(() => teamIds.map(() => 0.5));
    models.push({ id:'neutral', version:'neutral.v1', name:'Neutro 50/50',
      stage:PLAYOFF_ID, editionVersion:edition.editionVersion, teamIds,
      configuration:{ type:'fair-series' }, probabilities:{ 3:fair, 5:fair },
      cutoff:edition.verifiedAt, source:'/modelos?fase=playoffs' });
  }
  if (edition?.neutral) models.push(...references(edition,bundle));
  const study = availablePlayoffModel(edition);
  if (study) models.push(study);
  return models;
}

// A verified scientific package can arrive after participants have already saved manual choices.
export async function attachPlayoffModel(db, model) {
  const current = await readPlayoffEdition(db);
  if (!current || !availablePlayoffModel({ ...current, model })) throw Error('Estudo de playoffs incompleto ou incompatível.');
  const next = JSON.stringify({ ...current, model });
  if (next === storedEdition.get(current)) return current;
  if (current.model?.version === model.version && availablePlayoffModel(current))
    throw Error('Uma edição científica publicada é imutável.');
  const result = await db.prepare('UPDATE stage_editions SET edition=? WHERE stage=? AND edition=? AND unixepoch()*1000 < ?')
    .bind(next, PLAYOFF_ID, storedEdition.get(current), current.closesAt).run();
  if (!result.meta.changes) throw Error('Prazo encerrado ou edição alterada. Confira o estudo antes de prosseguir.');
  return readPlayoffEdition(db);
}

export function publicPlayoffEdition(edition) {
  if (!edition) return null;
  const { quarters, teams, source, editionVersion, rulesVersion, regulation, closesAt, startsAt, opensNotBefore } = edition;
  const models = playoffModels(edition);
  return { id: PLAYOFF_ID, source, quarters, teams, editionVersion, rulesVersion,
    regulation, closesAt, startsAt, opensNotBefore, simulationAvailable: Boolean(models.length),
    model: models[0] ?? null, models };
}

// Settle official fixed positions only. A displayed live series can be decided while still awaiting PGL.
export function playoffWinners(edition, agenda) {
  if (!agenda) return {};
  if (!Array.isArray(agenda.games) || !Array.isArray(agenda.teams)) return null;
  const winners = {}, losers = {};
  const slots = [[1,1], [1,2], [1,3], [1,4], [2,1], [2,2], [4,1], [3,1]];
  for (const [index, key] of PLAYOFF_POSITIONS.entries()) {
    const [round, slot] = slots[index];
    const game = agenda.games.find(g => g.round === round && g.slot === slot);
    if (game?.status !== 'end' || game.awaitingOfficial) continue;
    const bo = key === 'final' ? 5 : 3;
    if (game.bo !== bo || !Array.isArray(game.series) || game.series.length !== 2 ||
        !game.series.every(n => Number.isInteger(n) && n >= 0) || !seriesWon(bo, game.series)) continue;
    const actual = [agenda.teams[game.a]?.id, agenda.teams[game.b]?.id];
    const expected = index < 4 ? edition.quarters[index] :
      key === 's1' ? [winners.q1, winners.q2] : key === 's2' ? [winners.q3, winners.q4] :
      key === 'final' ? [winners.s1, winners.s2] : [losers.s1, losers.s2];
    if (!expected.every(id => id && actual.includes(id))) continue;
    const side = Number(game.series[1] > game.series[0]);
    winners[key] = actual[side];
    losers[key] = actual[1 - side];
  }
  return winners;
}

// The schedule is shared by the agenda and the scorer. Never let a reordered draw or a
// contradictory downstream result destroy the last consistent set of official positions.
export function playoffAgendaReview(edition) {
  const matchesDraw = agenda => agenda?.games?.length === 8 && Array.isArray(agenda.teams) &&
    edition.quarters.every((pair, index) => {
      const match = agenda.games.find(g => g.round === 1 && g.slot === index + 1);
      return match?.bo === 3 && pair.every(id => [agenda.teams[match.a]?.id, agenda.teams[match.b]?.id].includes(id));
    });
  return {
    calendar: edition.calendar,
    matchesDraw,
    accept(data, previous) {
      if (!matchesDraw(data)) return false;
      const winners = playoffWinners(edition, data);
      if (Object.keys(winners).length !== data.games.filter(g => g.status === 'end').length) return false;
      const known = playoffWinners(edition, previous);
      return Object.entries(known ?? {}).every(([key,id]) => winners[key] === id);
    },
  };
}

export async function readPlayoffResults(db, edition) {
  if (!edition) return null;
  const row = await db.prepare('SELECT schedule FROM stage_results WHERE stage=?').bind(PLAYOFF_ID).first();
  if (!row?.schedule) return {};
  try { return playoffWinners(edition, JSON.parse(row.schedule)); } catch { return null; }
}
