// PL-13. Private, offline evidence. No fetching, publishing, credentials or writes to the database.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { majorPhases } from '../dist/js/major-phases.js';

const positions = ['q1','q2','q3','q4','s1','s2','final','bronze'];
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const unique = values => new Set(values).size === values.length;
const count = values => values.filter(Boolean).length;
const check = (ok, message) => assert.ok(ok, message);

function swissRecord(phase) {
  const records = phase.teams.map(() => ({ wins:0, losses:0 }));
  check(records.length === 16 && phase.games.length === 33, 'Suíço incompleto');
  const pairs = new Set();
  for (const { a,b,winner } of phase.games) {
    const pair = [a,b].sort().join('-');
    check(!pairs.has(pair) && a !== b && records[a] && records[b] && [a,b].includes(winner), 'Duelo suíço inválido');
    pairs.add(pair);
    for (const index of [a,b]) {
      const team = records[index];
      check(team.wins < 3 && team.losses < 3, 'Equipe já encerrada');
      if (winner === index) team.wins++;
      else team.losses++;
    }
  }
  check(records.every(t => t.wins === 3 || t.losses === 3), 'Campanha não terminada');
  return records;
}

function opponents(quarters, picks, key) {
  if (key.startsWith('q')) return quarters[Number(key[1])-1];
  if (key === 's1') return [picks.q1,picks.q2];
  if (key === 's2') return [picks.q3,picks.q4];
  if (key === 'final') return [picks.s1,picks.s2];
  return ['s1','s2'].map(k => opponents(quarters,picks,k).find(id => id !== picks[k]));
}

function playoffRecord(phase) {
  const field = phase.quarters.flat();
  check(phase.quarters.length === 4 && phase.quarters.every(pair => pair.length === 2) &&
    unique(field) && field.length === 8 && phase.teams.length === 8 && field.every(id => phase.teams.includes(id)),
    'Quartas inconsistentes');
  const results = {};
  check(phase.games.length === 8,'Faltam séries dos playoffs');
  for (const key of positions) {
    const game = phase.games.find(g => g.position === key);
    check(game && game.status === 'end' && !game.awaitingOfficial, 'Resultado ainda pendente');
    const [a,b] = opponents(phase.quarters,results,key);
    assert.deepEqual([game.a,game.b].sort(),[a,b].sort(),'Caminho oficial divergente');
    const target = key === 'final' ? 3 : 2;
    const [x,y] = game.series;
    check(game.bo === 2*target-1 && [x,y].every(n => Number.isInteger(n) && n >= 0) &&
      x !== y && Math.max(x,y) === target, 'Placar ou formato inválido');
    results[key] = x > y ? game.a : game.b;
  }
  return results;
}

function score(phase, basis, entry) {
  const { settings, submitted } = entry;
  check(settings.stage === phase.id && Number.isSafeInteger(submitted) && submitted > 0 &&
    submitted * 1000 < phase.closesAt && (phase.opensAt == null || submitted * 1000 >= phase.opensAt),
    'Edição ou prazo divergente');
  const evidence = [];
  let challenges;
  if (phase.quarters) {
    const p = settings.picks;
    check(settings.editionVersion === phase.edition && settings.rulesVersion === 'D1' &&
      settings.acceptedRulesVersion === 'D1' && settings.closesAt === phase.closesAt, 'Edição D1 inválida');
    assert.deepEqual(settings.quarters,phase.quarters);
    for (const key of positions) {
      const team = p[key] ?? null;
      check((team === null && key === 'bronze') || opponents(phase.quarters,p,key).includes(team), 'Caminho inválido');
      evidence.push({ key,team,winner:basis[key],points:team !== basis[key] ? 0 : key === 'bronze' ? 1 : 2 });
    }
    challenges = { participation:true, quarters:count(evidence.slice(0,4).map(e => e.points)) >= 2,
      semis:evidence.slice(4,6).some(e => e.points), champion:evidence[6].points === 2 };
  } else {
    check(settings.card.length === 10 && unique(settings.card), 'Cartão suíço inválido');
    for (const [i,index] of settings.card.entries()) {
      check(Number.isInteger(index) && basis[index], 'Equipe desconhecida');
      const { wins,losses } = basis[index];
      const ok = i < 2 ? wins === 3 && losses === 0 : i < 8 ? wins === 3 && losses > 0 : wins === 0 && losses === 3;
      evidence.push({ slot:i, team:phase.teams[index],wins,losses,points:Number(ok) });
    }
    challenges = { participation:true, five:count(evidence.map(e => e.points)) >= 5 };
  }
  return { points:evidence.reduce((n,item) => n+item.points,0), evidence, challenges };
}

export function verifyArchive(snapshot) {
  assert.equal(snapshot.sha256,digest(snapshot.data),'Arquivo modificado');
  return snapshot.data;
}

// db is an isolated, restored SQLite database. The reader must return complete, paginated API rows.
export async function archiveMajor(db, phases, read, { checkedAt, previous, correction, regulation, review }) {
  check(db.sqlite.prepare('PRAGMA database_list').all().every(row => !row.file), 'Use cópia em memória');
  check(regulation.version === 'D1' && regulation.text && regulation.url && Number.isFinite(Date.parse(checkedAt)),
    'Faltam metadados');
  assert.deepEqual(phases.map(p => p.id),majorPhases.map(p => p.id));
  const prior = previous && verifyArchive(previous);
  if (prior) check(correction?.reason && correction?.evidence && Date.parse(checkedAt) > Date.parse(prior.checkedAt),
    'Correção não documentada');
  const data = { revision:(prior?.revision ?? 0)+1, previous:previous?.sha256 ?? null, correction:correction ?? null,
    status:'provisório', checkedAt, regulation, review, phases, participants:[], winners:{} };
  const pending = phases.some((p,i) => p.games.length !== (i === 3 ? 8 : 33) ||
    p.games.some(g => g.status !== 'end' || g.awaitingOfficial));
  if (pending) return { data:structuredClone(data), sha256:digest(data) };
  check(phases.every(p => Date.parse(checkedAt) >= p.closesAt),'Prazo ainda não encerrado');
  const cards = db.sqlite.prepare('SELECT id,nick,submitted,revision,stage,settings,coalesce(participant_id,id) AS player FROM cards WHERE removed_at IS NULL ORDER BY stage,id').all();
  check(cards.length > 0,'Base vazia');
  const players = new Map();
  for (const [index,phase] of phases.entries()) {
    check(phase.source && phase.edition && phase.models && unique(phase.teams) && !!phase.quarters === (index === 3),
      'Metadados incompletos');
    const basis = phase.quarters ? playoffRecord(phase) : swissRecord(phase);
    if (index === 2) assert.deepEqual(phase.teams.filter((_,i) => basis[i].wins === 3).sort(),
      [...phases[3].teams].sort(), 'Classificados do Stage 3 divergentes');
    const reported = await read(phase.id);
    const entries = cards.filter(row => row.stage === phase.id);
    check(reported.length === entries.length && unique(reported.map(r => r.id)), 'Cobertura por fase');
    for (const { player,...record } of entries) {
      const row = players.get(player) ?? { player,points:0,challenges:0,phases:majorPhases.map(() => null) };
      check(!row.phases[index], 'Vínculo duplicado');
      const settings = JSON.parse(record.settings);
      const model = phase.models.find(m => m.id === settings.model && m.version === (settings.modelVersion ?? settings.formVersion ?? null));
      check(model && Object.hasOwn(model,'cutoff') && (model.cutoff === null
        ? ['neutral','manual'].includes(model.id)
        : Number.isFinite(model.cutoff) && model.cutoff <= record.submitted*1000),
        'Modelo/corte ausente ou posterior ao registro');
      const scored = score(phase,basis,{...record,settings});
      const actual = reported.find(r => r.id === record.id);
      check(actual && (actual.points ?? actual.hits) === scored.points, 'Divergência na fase');
      row.phases[index] = { ...record, settings, model, ...scored, link:'/ranking?fase='+majorPhases[index].key+'#'+encodeURIComponent(record.id) };
      if (index === 0) row.phases[index].legacyLink = '/cartoes#'+encodeURIComponent(record.id);
      row.points += scored.points;
      row.challenges += count(Object.values(scored.challenges));
      players.set(player,row);
    }
    const scores = [...players.values()].map(p => p.phases[index]).filter(Boolean);
    for (const item of scores) {
      item.place = 1 + scores.filter(s => s.points > item.points).length;
      assert.equal(item.place,reported.find(r => r.id === item.id).place,'Posição da fase divergente');
    }
    data.winners[phase.id] = scores.filter(s => s.place === 1).map(s => s.id);
  }
  check(cards.every(c => phases.some(p => p.id === c.stage)),'Fase desconhecida');
  const general = await read();
  check(general.length === players.size && unique(general.map(p => p.id)), 'Cobertura do Geral');
  data.participants = [...players.values()].sort((a,b) => b.points-a.points || b.challenges-a.challenges);
  for (const p of data.participants) {
    p.place = 1 + data.participants.filter(q => q.points > p.points || (q.points === p.points && q.challenges > p.challenges)).length;
    const actual = general.find(row => row.id === p.player);
    check(actual && actual.hits === p.points && actual.credits === p.challenges && actual.place === p.place &&
      p.points <= 45 && p.challenges <= 10,'Divergência no Geral');
    for (const [i,item] of p.phases.entries()) {
      const api = actual.phases[phases[i].id];
      if (item === null) { assert.equal(api,undefined); continue; }
      check(api?.id === item.id && (api.points ?? api.hits) === item.points && !api.review && !api.provisional,
        'Parcela divergente');
      for (const [key,achieved] of Object.entries(item.challenges))
        assert.equal(api.challenges[key],achieved ? 'achieved' : 'failed','Desafio divergente');
    }
  }
  data.winners.general = data.participants.filter(p => p.place === 1).map(p => p.player);
  data.status = review?.demonstration ? 'ensaio' : 'provisório';
  return { data:structuredClone(data), sha256:digest(data) };
}
