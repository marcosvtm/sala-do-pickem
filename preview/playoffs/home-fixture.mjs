import { openDb } from '../../scripts/local-db.js';
import { playoffFixture } from '../../tests/fixtures/playoff-edition.js';

export function homeFixture() {
  // Synthetic Swiss outcomes and draw matching the organizer's visual example.
  const locks = Array.from('000000010000001000000000000000010', Number);
  const draw = ['furia','astralis','mouz','spirit','falcons','vitality','aurora_gaming','natus_vincere'];
  const db = openDb(), { edition,picks } = playoffFixture(locks, draw);
  const now = edition.closesAt - 2*3600000;
  db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
  for (const key of ['sg26-s1-v1','sg26-s2-v1','sg26-s3-v1'])
    db.sqlite.prepare('INSERT INTO stage_results (stage,locks,checked,attempted) VALUES (?,?,?,?)')
      .run(key,JSON.stringify(key === 'sg26-s3-v1' ? locks : Array(33).fill(0)),now,now);
  const teamIds = edition.quarters.flat();
  const fair = teamIds.map(() => teamIds.map(() => .5));
  const model = { id:'study', name:'Neutro 50/50 · exemplo', version:'preview.1', stage:edition.id,
    editionVersion:edition.editionVersion, source:'/estudo-teste',cutoff:edition.verifiedAt,
    teamIds, probabilities:{3:fair,5:fair} };
  return {db,edition,picks,now,teamIds,model};
}
