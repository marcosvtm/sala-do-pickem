import s3 from '../../dist/data/edition-s3.json' with { type: 'json' };
import { progress } from '../../dist/js/progress.js';
import { futureAgendaConfig } from '../../server/future-agenda.js';
import { PLAYOFF_ID, preparePlayoffEdition } from '../../server/playoff-edition.js';

// All results/qualifiers, publication, notice, and acceptance in this fixture are synthetic.
export function playoffFixture(stage3Locks = Array(33).fill(0), drawOrder) {
  const qualified = progress(stage3Locks, s3.id).teams.flatMap((team, i) => team.wins === 3 ? [s3.teams[i]] : []);
  const teams = drawOrder ? drawOrder.map(id => qualified.find(team => team.id === id)) : qualified;
  const pglRows = structuredClone(futureAgendaConfig(PLAYOFF_ID).rows);
  for (const [i, row] of pglRows.slice(0, 4).entries()) {
    const [a,b] = teams.slice(i * 2, i * 2 + 2);
    Object.assign(row, { leftTeamKey:a.id, leftTeam:a.name, leftStrict:a.short,
      rightTeamKey:b.id, rightTeam:b.name, rightStrict:b.short, status:'upcoming' });
  }
  const closesAt = Date.parse('2026-12-10T04:00:00-04:00');
  const verifiedAt = closesAt - 86400000, approvedAt = verifiedAt + 60000;
  const inputs = { stage3Locks, pglRows, editionVersion:'sg26-playoffs-fixture.1', verifiedAt, approvedAt,
    regulation:{ version:'D1', url:'/regras', text:'Regulamento D1 de ensaio.', publishedAt:verifiedAt },
    notice:{ version:'D1', closesAt, text:'Aviso D1 de ensaio. Prazo às 04h UTC-4.', channel:'Canal de ensaio',
      sentAt:verifiedAt + 10000, confirmedAt:verifiedAt + 30000 } };
  const edition = preparePlayoffEdition(inputs);
  const [a,,c,,e,,g] = edition.quarters.flat();
  const picks = { q1:a, q2:c, q3:e, q4:g, s1:a, s2:e, final:a, bronze:g };
  return { inputs, edition, picks };
}

export function storeFixture(db, edition) {
  db.sqlite.prepare('INSERT OR REPLACE INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)')
    .run(PLAYOFF_ID, edition.verifiedAt, edition.approvedAt, JSON.stringify(edition));
}
