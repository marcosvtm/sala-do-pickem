import { PLAYOFF_ID, playoffWriteGuard } from './playoff-edition.js';

// One disclosure rule for individual, aggregate and derived reads. Pausing writes
// or losing an edition is not closure. Check the same DB clock as the SQL writes.
export async function publicPhases(db, stages, now, playoffs) {
  const candidates = stages.filter(s => s?.rosterConfirmed && s.status === 'locked' &&
    Number.isSafeInteger(s.closesAt) && now >= s.closesAt);
  if (!candidates.length) return new Set();
  const checkEdition = candidates.some(s => s.id === PLAYOFF_ID) && playoffs;
  const guard = playoffWriteGuard(checkEdition);
  const clock = await db.prepare('SELECT unixepoch()*1000 AS ms, (1' + guard.sql + ') AS currentEdition')
    .bind(...guard.args).first();
  return new Set(candidates.filter(s => clock?.ms >= s.closesAt &&
    (s.id !== PLAYOFF_ID || (checkEdition && clock.currentEdition))).map(s => s.id));
}

export async function sealedList(db, stage, info, now, url, ranking) {
  const size = 30;
  const focus = url.searchParams.get('focus');
  const order = 'ORDER BY nick COLLATE NOCASE,id';
  let page = Number(url.searchParams.get('page') || 0);
  if (focus && !ranking) {
    const pos = await db.prepare('SELECT n FROM (SELECT id,row_number() OVER (' + order +
      ') AS n FROM cards WHERE stage=? AND removed_at IS NULL) WHERE id=?').bind(stage.id,focus).first();
    if (pos) page = Math.floor((pos.n - 1) / size);
  }
  const { results } = await db.prepare('SELECT id,nick FROM cards WHERE stage=? AND removed_at IS NULL ' +
    order + ' LIMIT ? OFFSET ?').bind(stage.id,size+1,page*size).all();
  return { sealed:true, serverTime:now, closesAt:stage.closesAt, writesPaused:info.writesPaused,
    editionVersion:stage.editionVersion, page, hasMore:results.length > size,
    [ranking ? 'rows' : 'cards']:results.slice(0,size).map(({id,nick})=>({id,nick,sealed:true})) };
}
