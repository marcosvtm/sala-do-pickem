import { demonstration, rankings } from '../scripts/arquivo-major-ensaio.js';
import { archiveMajor } from '../scripts/arquivo-major.js';

export async function examples() {
  const {db,phases,meta,players}=demonstration();
  try {
    const read=rankings(db);
    const first=await archiveMajor(db,phases,read,meta);
    const id=first.data.participants.find(p=>p.player===players[1]).phases[3].id;
    db.sqlite.prepare("UPDATE cards SET settings=json_set(settings,'$.picks.bronze',NULL),revision=revision+1 WHERE id=?").run(id);
    const second=await archiveMajor(db,phases,read,{...meta,previous:first,
      checkedAt:new Date(Date.parse(meta.checkedAt)+60000).toISOString(),
      correction:{reason:'Bronze omitido no ensaio',evidence:'Demonstração privada'}});
    return [first,second];
  } finally { db.sqlite.close(); }
}
