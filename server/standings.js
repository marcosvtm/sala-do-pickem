import { progress, pickStatus } from '../dist/js/progress.js';
import { findStage, navigationCatalog } from './stages.js';
import { PLAYOFF_ID, readPlayoffEdition } from './playoff-edition.js';
import { readScoredPlayoffCards } from './playoff-cards.js';

export const scoredCardsSql = `SELECT id,nick,submitted,revision,settings,participant_id AS participantId,edit_hash IS NOT NULL AS hasEditKey,
  (SELECT count(*) FROM json_each(cards.settings,'$.card') p
   WHERE json_extract(?, '$[' || p.value || ']')= CASE WHEN p.key<2 THEN 0 WHEN p.key<8 THEN 1 ELSE 2 END) hits
  FROM cards WHERE stage=? AND removed_at IS NULL`;

export function swissBuckets(locks, stageId) {
  return JSON.stringify(progress(locks, stageId).teams.map(({ wins, losses }) =>
    wins === 3 ? (losses === 0 ? 0 : 1) : losses === 3 && wins === 0 ? 2 : -1
  ));
}

export function overallStandings(cards) {
  const players = new Map();
  for (const card of cards) {
    // Stage 1 card IDs are stable. Later stages can supply a verified participant ID.
    const id = card.participantId || card.id;
    const player = players.get(id) || { id, nick: card.nick, hits: 0, credits: 0, phases: {} };
    const previous = player.phases[card.stage];
    if (previous) {
      if (!previous.review) {
        player.hits -= previous.points ?? previous.hits ?? 0;
        player.credits -= Object.values(previous.challenges || {}).filter(state => state === 'achieved').length;
        player.phases[card.stage] = { hits:null, review:true, challenges:{ participation:'unknown' } };
      }
      continue;
    }
    player.phases[card.stage] = {
      id: card.id, hits: card.hits, model: card.model, formVersion: card.formVersion,
      nick: card.nick, challenges: card.challenges, provisional: card.provisional,
    };
    player.hits += card.points ?? card.hits;
    player.credits += Object.values(card.challenges || {}).filter(state => state === 'achieved').length;
    if (card.points != null) player.phases[card.stage].points = card.points;
    players.set(id, player);
  }
  const rows = [...players.values()].sort((a, b) =>
    b.hits - a.hits || b.credits - a.credits || a.nick.localeCompare(b.nick, 'pt-BR') || a.id.localeCompare(b.id)
  );
  let place = 0;
  for (const [index, row] of rows.entries()) {
    if (!index || row.hits !== rows[index - 1].hits || row.credits !== rows[index - 1].credits) place = index + 1;
    row.place = place;
  }
  return rows;
}

export function swissChallenges(picks, submitted, closesAt, teams, provisional) {
  const valid = Array.isArray(picks) && picks.length === 10 && new Set(picks).size === 10 &&
    picks.every(id => Number.isInteger(id) && id >= 0 && id < 16);
  if (!valid || !Number.isSafeInteger(submitted) || submitted < 0 || !Number.isFinite(closesAt))
    return { participation: 'unknown', five: 'unknown' };
  if (submitted * 1000 >= closesAt) return { participation: 'failed', five: 'failed' };
  const states = picks.map((id, i) => pickStatus(i, teams[id]));
  const hits = states.filter(state => state === 'hit').length;
  const alive = states.filter(state => state !== 'miss').length;
  const five = hits >= 5 ? 'achieved' : alive < 5 ? 'failed' : provisional ? 'pending' : 'possible';
  return { participation: 'achieved', five };
}

export async function majorRanking(db, now, fetcher, page, size, edition) {
  const playoffEdition = await readPlayoffEdition(db);
  const { stages } = await navigationCatalog(db, now, undefined, undefined, undefined, edition, playoffEdition);
  const cards = [];
  let stale = false;
  for (const phase of stages.filter(p => p.status !== 'preparing')) {
    if (phase.id === PLAYOFF_ID) {
      // The Geral may be the only page open. Share the same throttled PGL reader with Partidas.
      const live = await findStage(phase.id, edition, playoffEdition).readResults(db, now, fetcher);
      const winners = live.winners;
      stale ||= Boolean(live.stale || !winners);
      if (winners && Object.keys(winners).length === 8) {
        phase.completed = true;
        phase.displayStatus = 'completed';
      }
      const records = await readScoredPlayoffCards(db, playoffEdition, now, winners);
      for (const row of records) {
        cards.push({ id: row.id, nick: row.nick, participantId: row.participantId, stage: phase.id,
          hits: row.hits, points: row.points, provisional: row.score.provisional, model: row.settings?.model,
          challenges: { participation: row.score.participation, ...row.score.challenges } });
      }
      continue;
    }
    const stage = findStage(phase.id, edition);
    const live = await stage.readResults(db, now, fetcher);
    stale ||= Boolean(live.stale);
    const teams = progress(live.locks, phase.id).teams;
    const { results } = await db.prepare(`WITH scored AS (${scoredCardsSql})
      SELECT id,nick,hits,participantId,submitted,json_extract(settings,'$.card') AS picks,json_extract(settings,'$.model') AS model,
      coalesce(json_extract(settings,'$.formVersion'),1) AS formVersion FROM scored`)
      .bind(swissBuckets(live.locks, phase.id), phase.id).all();
    for (const { picks, submitted, ...row } of results) {
      const provisional = now < stage.closesAt;
      const challenges = swissChallenges(JSON.parse(picks), submitted, stage.closesAt, teams, provisional);
      cards.push({ ...row, hits: challenges.participation === 'achieved' ? row.hits : null, challenges, provisional, stage: phase.id });
    }
  }
  const rows = overallStandings(cards);
  return { ruleVersion: 'D1', page, hasMore: rows.length > (page + 1) * size, stale, stages,
    rows: rows.slice(page * size, (page + 1) * size) };
}
