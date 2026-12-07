import { openDb } from '../../scripts/local-db.js';
import { playoffFixture } from '../../tests/fixtures/playoff-edition.js';

import packagedStageTwo from './fontes/s2.json' with {type:'json'};
import swiss from './fontes/suicos.json' with { type:'json' };
import locks from './fontes/s3.json' with { type:'json' };
import pglRows from './fontes/pgl.json' with { type:'json' };
import { preparePlayoffEdition } from '../../server/playoff-edition.js';
export function homeFixture() {
  // Public draw and outcomes. Notice, opening, personal data and model are local rehearsals only.
  const draw = ['g2_esports','ninjas_in_pyjamas','fut_esports','natus_vincere','vitality','1win','furia','spirit'];
  const db = openDb(), { inputs,picks } = playoffFixture(locks, draw);
  const edition = preparePlayoffEdition({...inputs, pglRows, editionVersion:'sg26-playoffs-rehearsal.20261207'});
  const now = edition.closesAt - 2*3600000;
  db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
  const approved = Date.parse(packagedStageTwo.cutoff);
  db.sqlite.prepare('INSERT INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)')
    .run(packagedStageTwo.id,approved,approved,JSON.stringify(packagedStageTwo));
  for (const [key,phase] of Object.entries(swiss))
    db.sqlite.prepare('INSERT INTO stage_results (stage,locks,schedule,checked,attempted) VALUES (?,?,?,?,?)')
      .run(key,JSON.stringify(phase.locks),JSON.stringify({checked:now,games:phase.games}),now,now);
  const teamIds = edition.quarters.flat();
  const fair = teamIds.map(() => teamIds.map(() => .5));
  const model = { id:'study', name:'Neutro 50/50 · exemplo', version:'preview.1', stage:edition.id,
    editionVersion:edition.editionVersion, source:'/estudo-teste',cutoff:edition.verifiedAt,
    teamIds, probabilities:{3:fair,5:fair} };
  return {db,edition,picks,now,teamIds,model};
}
