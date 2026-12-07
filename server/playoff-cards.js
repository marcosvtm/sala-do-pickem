import { customModel } from '../dist/js/playoff-models.js';
import { PLAYOFF_POSITIONS, scorePlayoffCard, validPlayoffCard } from '../dist/js/playoffs.js';
import { PLAYOFF_ID, playoffModels } from './playoff-edition.js';

export function playoffCardSettings(edition, state) {
  if (!state || state.stage !== PLAYOFF_ID || !validPlayoffCard(edition.quarters, state.picks))
    return { status: 400, message: 'Confira os sete vencedores do título e os dois candidatos possíveis ao bronze.' };
  if (state.editionVersion !== edition.editionVersion || state.rulesVersion !== edition.rulesVersion ||
      state.acceptedRulesVersion !== edition.rulesVersion)
    return { status: 409, message: 'Atualize a chave e confirme o regulamento vigente antes de salvar.' };
  const available = playoffModels(edition);
  const model = state.model==='custom' ? customModel(edition,available,state.configuration) : available.find(candidate=>candidate.id===state.model);
  if (state.model !== 'manual' && (!model || state.model !== model.id || state.modelVersion !== model.version))
    return { status: 409, message: 'Este modelo de playoffs está indisponível. Você pode escolher os vencedores manualmente.' };
  const used = state.model === 'manual' ? null : model;
  return { settings: JSON.stringify({
    stage: PLAYOFF_ID, rulesVersion: edition.rulesVersion, acceptedRulesVersion: edition.rulesVersion,
    editionVersion: edition.editionVersion, quarters: edition.quarters, closesAt: edition.closesAt,
    picks: Object.fromEntries(PLAYOFF_POSITIONS.map(key => [key, state.picks[key] ?? null])),
    model: state.model, modelVersion: used?.version ?? null, configuration: used?.configuration ?? null,
    ...(used && { seriesModel: { teamIds: used.teamIds, probabilities: used.probabilities,
      cutoff: used.cutoff, source: used.source } }),
  }) };
}

export async function readScoredPlayoffCards(db, edition, now, winners) {
  const { results } = await db.prepare(
    'SELECT id,nick,submitted,revision,settings,participant_id AS participantId,edit_hash IS NOT NULL AS hasEditKey ' +
    'FROM cards WHERE stage=? AND removed_at IS NULL ORDER BY submitted,id'
  ).bind(PLAYOFF_ID).all();
  return results.map(row => {
    let settings;
    try { settings = JSON.parse(row.settings); } catch { settings = null; }
    const known = Number.isSafeInteger(row.submitted) && row.submitted >= 0 &&
      settings?.rulesVersion === edition.rulesVersion && settings.acceptedRulesVersion === edition.rulesVersion &&
      settings.editionVersion === edition.editionVersion && settings.closesAt === edition.closesAt &&
      JSON.stringify(settings.quarters) === JSON.stringify(edition.quarters);
    const eligible = known ? row.submitted * 1000 >= edition.opensNotBefore &&
      row.submitted * 1000 < edition.closesAt : null;
    const score = scorePlayoffCard(edition.quarters, settings?.picks, winners, { closed: now >= edition.closesAt, eligible });
    return { ...row, settings, points: score.points, hits: score.hits, score };
  });
}

export async function playoffCardList(db, stage, info, now, url, ranking, fetcher) {
  const edition = stage.playoffEdition;
  const live = await stage.readResults(db, now, fetcher);
  const winners = live.winners;
  const rows = await readScoredPlayoffCards(db, edition, now, winners);
  rows.sort((a,b) => (b.points ?? -1) - (a.points ?? -1));
  let place = 0;
  for (const [index, row] of rows.entries()) {
    if (index === 0 || row.points !== rows[index - 1].points) place = index + 1;
    row.place = row.points === null ? null : place;
  }
  const size = 30, focus = url.searchParams.get('focus');
  const focusIndex = focus ? rows.findIndex(r => r.id === focus) : -1;
  const page = focusIndex >= 0 ? Math.floor(focusIndex / size) : Number(url.searchParams.get('page') || '0');
  const slice = rows.slice(size * page, size * (page + 1));
  return { page, hasMore: rows.length > size * (page + 1), live, winners, closesAt: stage.closesAt,
    serverTime: now, writesPaused: info.writesPaused, editionVersion: edition.editionVersion,
    rulesVersion: edition.rulesVersion, finished: winners && Object.keys(winners).length, stale: live.stale || !winners,
    ...(ranking ? { rows: slice.map(({ id, nick, hits, points, place }) => ({ id,nick,hits,points,place })) } : { cards: slice }) };
}
