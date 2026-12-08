// Offline only. The immutable PL-13 snapshot and the private acceptance receipt
// never travel to the browser. These checks do not replace the organizer's review.
import assert from 'node:assert/strict';
import { verifyArchive } from './arquivo-major.js';
import { majorPhases } from '../dist/js/major-phases.js';
import { singaporePlayoffs } from '../server/playoff-release.js';
import pgl from '../preview/playoffs/fontes/pgl.json' with {type:'json'};
import { parseFutureAgenda } from '../server/future-agenda.js';
import stageThree from '../dist/data/edition-s3.json' with {type:'json'};

const finalStart = parseFutureAgenda('sg26-playoffs',pgl).games.find(g=>g.bo===5).at;

function project(data, demo) {
  assert.deepEqual(data.phases.map(p=>p.id), majorPhases.map(p=>p.id));
  for (const [i,phase] of data.phases.entries()) {
    assert.equal(phase.games.length,i===3?8:33,'Apuração parcial');
    assert(phase.games.every(g=>g.status==='end' && !g.awaitingOfficial),'Resultado pendente');
  }
  const games = data.phases[3].games;
  assert.deepEqual(games.map(g=>g.position).sort(),['bronze','final','q1','q2','q3','q4','s1','s2']);
  const final = games.find(g=>g.position==='final');
  assert(final.bo===5 && Math.max(...final.series)===3 && final.series[0]!==final.series[1]);
  const team = stageThree.teams.find(t=>t.id===(final.series[0]>final.series[1]?final.a:final.b));
  assert(team,'Equipe campeã não identificada');
  assert(data.participants.length && data.winners.general.length,'Classificação ausente');
  const rows = data.participants.map(player=>{
    const {place,points,challenges} = player;
    assert.equal(place===1,data.winners.general.includes(player.player));
    assert.equal(player.phases.length,4);
    const nick = player.phases.find(Boolean).nick;
    const cards = player.phases.map((card,i)=>{
      if(!card) return null;
      const phase=majorPhases[i];
      assert.equal(card.stage,phase.id);
      assert.match(card.id,/^[0-9a-f-]{36}$/i);
      assert.equal(card.link,'/ranking?fase='+phase.key+'#'+card.id);
      return {place:card.place, points:card.points, link:card.link, revision:card.revision};
    });
    return {nick,place,points,challenges,cards};
  });
  return {
    edition:'Singapura 2026', revision:data.revision, checkedAt:data.checkedAt,
    status:demo?'ensaio':'definitivo', team:{name:team.name,logo:team.logo},
    phases:majorPhases.map(p=>p.name), rows
  };
}

export function previewEdition(snapshot) {
  const data=verifyArchive(snapshot);
  assert(data.status==='ensaio' && data.review?.demonstration===true,'A prévia só aceita a demonstração PL-13');
  return project(data,true);
}

// Verify the entire sequence in chronological order. Never republish an earlier
// revision as a correction or promote an incomplete/unreviewed snapshot.
export function officialEditions(sequence) {
  assert(Array.isArray(sequence) && sequence.length,'Apuração ausente');
  return sequence.map(({snapshot,acceptance},i)=>{
    const data=verifyArchive(snapshot);
    const time=Date.parse(data.checkedAt);
    assert(data.status==='provisório' && !data.review?.demonstration && data.regulation.version==='D1',
      'É necessário o arquivo real do PL-13');
    assert.equal(data.revision,i+1);
    assert.equal(data.previous,sequence[i-1]?.snapshot.sha256??null);
    if(i) assert(data.correction?.evidence && data.correction?.reason &&
      time > Date.parse(sequence[i-1].snapshot.data.checkedAt),'Cadeia de correções incompleta');
    assert(acceptance?.sha256===snapshot.sha256 && acceptance?.status==='definitivo' &&
      ['officialResults','noDisputes','standings','restoration','linksDesktop','linksMobile'].every(k=>acceptance[k]===true),
      'Falta conferência definitiva desta revisão');
    assert(time>=data.phases[3].closesAt && time>=finalStart && time<=Date.parse(acceptance.acceptedAt) &&
      Date.parse(acceptance.acceptedAt)<=Date.now(),'Conferência fora do período');
    assert.equal(data.phases[3].edition,singaporePlayoffs.editionVersion);
    assert.deepEqual(data.phases[3].quarters,singaporePlayoffs.quarters);
    return project(data,false);
  });
}
