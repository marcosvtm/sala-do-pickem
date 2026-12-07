import { PLAYOFF_ID, attachPlayoffModel, installReviewedPlayoffs, preparePlayoffEdition, readPlayoffEdition } from './playoff-edition.js';
import { futureAgendaConfig } from './future-agenda.js';
import { retrieve } from './results.js';

// This is the reviewed Singapore draw, not an authorization to accept ballots.
// IDs are canonical site IDs, after translating PGL's the_one to 1win.
export const singaporePlayoffs = {
  editionVersion:'sg26-playoffs.v1',
  startsAt:Date.parse('2026-12-10T05:00:00-04:00'),
  quarters:[['g2_esports','ninjas_in_pyjamas'], ['fut_esports','natus_vincere'],
    ['vitality','1win'], ['furia','spirit']],
};

// Never read an approval, a model, or a feed URL from a public request.
// PLAYOFF_RELEASE_JSON is a server-side secret set only after real owner acceptance and notice.
export async function applyPlayoffRelease(db, env, now, fetcher = fetch) {
  if (!env.PLAYOFF_RELEASE_JSON && !env.PLAYOFF_MODEL_JSON) return null;
  let current = await readPlayoffEdition(db);
  if (!current && env.PLAYOFF_RELEASE_JSON && env.PAUSE_PLAYOFF_PICKS !== '1') {
    const { editionVersion, approvedAt, verifiedAt, stage3Locks, regulation, notice } = JSON.parse(env.PLAYOFF_RELEASE_JSON);
    if (editionVersion !== singaporePlayoffs.editionVersion || !Array.isArray(stage3Locks) ||
        !(approvedAt <= now) || now >= singaporePlayoffs.startsAt - 3600000 ||
        regulation?.url !== '/regulamento.html' || !notice?.proofRef?.trim())
      throw Error('Confirmação de abertura insuficiente ou fora do prazo.');
    const pglRows = await retrieve(fetcher, futureAgendaConfig(PLAYOFF_ID).source);
    const input = { editionVersion, approvedAt, verifiedAt, stage3Locks, regulation, notice, pglRows, neutral:true };
    const checked = preparePlayoffEdition(input);
    if (checked.startsAt !== singaporePlayoffs.startsAt ||
        JSON.stringify(checked.quarters) !== JSON.stringify(singaporePlayoffs.quarters))
      throw Error('A chave oficial mudou. Revalidar a edição e o aviso.');
    current = await installReviewedPlayoffs(db, input);
  }
  // An optional subsequent deployment may add the first scientific model. Never downgrade or
  // replace an existing scientific edition during a code rollback or a stale worker invocation.
  if (current && !current.model && env.PLAYOFF_MODEL_JSON && now < current.closesAt) {
    const model = JSON.parse(env.PLAYOFF_MODEL_JSON);
    if (model.id !== 'study' || !(model.cutoff <= now)) throw Error('Edição científica não liberada.');
    current = await attachPlayoffModel(db, model);
  }
  return current;
}

// Coalesce concurrent catalogue requests within this worker and back off on feed outages.
// SQL still guards installation across independent workers. No credentials are cached or logged.
let pending, retryAt = 0, installed = false;
export async function ensurePlayoffRelease(env, now) {
  if (installed || (!env.PLAYOFF_RELEASE_JSON && !env.PLAYOFF_MODEL_JSON) || now < retryAt) return;
  if (!pending) {
    pending = applyPlayoffRelease(env.DB, env, now).then(edition => {
      installed = Boolean(edition);
    }).catch(() => {
      retryAt = now + 60000;
      console.error('Abertura dos playoffs não confirmada. Verifique aceite, prazo, edição e fontes.');
    }).finally(() => { pending = null; });
  }
  return pending;
}
