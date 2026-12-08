// Offline Windows recovery for the participant records. Never print rows or edit keys.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openDb } from './local-db.js';
import { cardsApi } from '../server/api.js';
import { availableGames } from '../dist/js/swiss.js';
import { findStage } from '../server/stages.js';

const tables = ['participants', 'cards', 'personal_models'];
const project = JSON.parse(readFileSync(new URL('../.openai/hosting.json', import.meta.url))).project_id;
const hash = value => createHash('sha256').update(value).digest('hex');

function protect(bytes, decrypt = false) {
  const action = decrypt ? 'Unprotect' : 'Protect';
  const script = [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.Security',
    '$inputBytes=[Convert]::FromBase64String([Console]::In.ReadToEnd())',
    '$result=[Security.Cryptography.ProtectedData]::' + action +
      '($inputBytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)',
    '[Console]::Out.Write([Convert]::ToBase64String($result))',
  ].join('\n');
  const executable = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const child = spawnSync(executable, ['-NoProfile', '-NonInteractive', '-Command', script],
    { windowsHide: true, input: bytes.toString('base64'), maxBuffer: 16 * 1024 * 1024, encoding: 'utf8' });
  if (child.status !== 0 || !child.stdout) throw Error('Proteção do Windows indisponível para esta conta.');
  return Buffer.from(child.stdout, 'base64');
}

async function readHidden() {
  const tty = process.stdin.isTTY;
  if (tty) process.stdin.setRawMode(true);
  process.stderr.write('Pronto para o registro JSON em uma linha (entrada oculta).\n');
  let data = '';
  try {
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      data += chunk;
      if (data.includes('\u0003') || data.length > 8 * 1024 * 1024) throw Error('Entrada interrompida.');
      if (/[\r\n]/.test(data)) break;
    }
  } finally {
    if (tty && !process.stdin.destroyed) process.stdin.setRawMode(false);
  }
  return Buffer.from(data.trim(), 'utf8');
}

// Signatures from the independent 1 December replay over public participant ID,
// card ID, revision, picks and confirmed hits. Only aggregate results leave this check.
const reviewedCards = new Map([
  ['sg26-s1-v1', '7727b2ad739e01bc7517096d24f136e7c4e46102307828ff998a2e1352892f77'],
  ['sg26-s2-v1', 'b914b84dcfeab8c281df02c0a5b9da6f655ac574d4c6faa9bbc4a5384926ebbb'],
]);

async function verifyCompetition(db, snapshot) {
  const { sqlite } = db;
  // Independent replay on 7 December using final series scores and the public participant directory.
  const references = new Map(reviewedCards);
  const postSwiss = snapshot.phases.some(p => p.id === 'sg26-s3-v1');
  if (postSwiss) references.set('sg26-s3-v1', 'ee107565ead0ecc6d65bfe341c06ecae06bb4935b9b6774f8978344be61cca3c');
  assert.deepEqual(snapshot.phases.map(p => p.id).sort(), [...references.keys()]);
  assert.equal(snapshot.edition.id, 'sg26-s2-v1');
  assert.equal(new Set(snapshot.edition.teams.map(t => t.id)).size, 16);
  sqlite.prepare('INSERT INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)')
    .run(snapshot.edition.id, snapshot.attemptedAt, snapshot.activatedAt, JSON.stringify(snapshot.edition));
  const insert = sqlite.prepare('INSERT INTO stage_results(stage,locks,schedule,checked,attempted) VALUES(?,?,?,?,?)');
  for (const p of snapshot.phases) {
    assert.equal(p.locks.length, 33);
    assert(p.locks.every(side => side === 0 || side === 1));
    assert.equal(p.games.length, 33);
    for (const [r, draws] of availableGames(p.locks, p.id).entries()) {
      for (const draw of draws) {
        const games = p.games.filter(g => g.round === r + 1 && g.bo === draw.bo &&
          ((g.a === draw.a && g.b === draw.b) || (g.a === draw.b && g.b === draw.a)));
        assert.equal(games.length, 1);
        const [g] = games;
        assert.equal(g.status, 'end');
        const [a, b] = g.series;
        assert(a !== b && Math.max(a, b) === Math.floor(g.bo / 2) + 1);
        assert.equal(a > b ? g.a : g.b, p.locks[draw.match] === 0 ? draw.a : draw.b);
      }
    }
    insert.run(p.id, JSON.stringify(p.locks), JSON.stringify({ checked: p.scheduleChecked, games: p.games }),
      p.checked, p.checked);
  }
  const now = Math.min(...snapshot.phases.map(p => p.checked));
  let externalReads = 0;
  async function api(path) {
    const response = await cardsApi(new Request('https://restore.invalid' + path), db, now, async () => {
      externalReads++;
      throw Error('Recuperação sem rede.');
    });
    assert.equal(response.status, 200);
    return response.json();
  }
  const restoredEdition = await api('/data/edition-s2.json');
  assert.equal(restoredEdition.editionVersion, snapshot.edition.editionVersion);
  const phases = {};
  const expectedPeople = new Map();
  for (const [id, reference] of references) {
    const scope = '?stage=' + id;
    const [ranking, directory] = await Promise.all([api('/api/ranking' + scope), api('/api/stage/participants' + scope)]);
    assert.equal(ranking.hasMore, false);
    assert.equal(ranking.finished, 33);
    const rows = [];
    const seen = new Set();
    const closesAt = findStage(id, snapshot.edition).closesAt;
    for (const person of directory.participants.filter(p => p.cardId)) {
      const card = await api('/api/cards/' + person.cardId + scope);
      const ranked = ranking.rows.find(r => r.id === card.id);
      assert(ranked && card.id === person.cardId);
      assert(!seen.has(person.id));
      seen.add(person.id);
      assert.equal(card.settings.stage, id);
      assert.equal(card.settings.card.length, 10);
      assert.equal(new Set(card.settings.card).size, 10);
      assert(card.settings.card.every(t => Number.isInteger(t) && t >= 0 && t < 16));
      const stored = sqlite.prepare('SELECT submitted,revision FROM cards WHERE stage=? AND id=? AND removed_at IS NULL').get(id, card.id);
      assert(stored && Number.isSafeInteger(stored.submitted) && stored.submitted > 0 && stored.submitted * 1000 < closesAt);
      assert.equal(stored.revision, card.revision);
      assert.equal(ranked.place, 1 + ranking.rows.filter(r => r.hits > ranked.hits).length);
      rows.push([person.id, card.id, card.revision, card.settings.card, ranked.hits]);
      const entry = expectedPeople.get(person.id) ?? {};
      entry[id] = { id: card.id, hits: ranked.hits, model: card.settings.model };
      expectedPeople.set(person.id, entry);
    }
    assert.equal(rows.length, ranking.rows.length);
    const digest = hash(JSON.stringify(rows.sort((a,b) => a[0].localeCompare(b[0]))));
    assert.equal(digest, reference);
    phases[id] = { cards: rows.length, verifiedSeries: 33, hits: rows.reduce((total, r) => total + r[4], 0),
      passes: rows.filter(r => r[4] >= 5).length, cardRevisionDigest: digest };
  }
  const overall = await api('/api/ranking/geral');
  assert.equal(overall.hasMore, false);
  assert.equal(overall.rows.length, expectedPeople.size);
  for (const row of overall.rows) {
    const parts = expectedPeople.get(row.id);
    assert.deepEqual(Object.keys(row.phases).sort(), Object.keys(parts).sort());
    for (const [id, expected] of Object.entries(parts)) {
      const { id: cardId, hits, model } = row.phases[id];
      assert.deepEqual({ id: cardId, hits, model }, expected);
    }
    assert.equal(row.hits, Object.values(parts).reduce((total, p) => total + p.hits, 0));
    const credits = Object.values(parts).reduce((n, p) => n + 1 + Number(p.hits >= 5), 0);
    assert.equal(row.credits, credits);
    assert.equal(row.place, 1 + overall.rows.filter(r => r.hits > row.hits || (r.hits === row.hits && r.credits > credits)).length);
  }
  const scores = overall.rows.map(r => r.hits);
  assert.deepEqual(scores, postSwiss ? [18,13,12,11,11,9,8,7,6,3] : [13, 8, 7, 6, 6, 6, 6, 4, 3, 2]);
  assert.equal(externalReads, 0);
  const historical = overall.rows.map(({ nick, hits }) => ({ nick, hits, place: 1 + scores.filter(h => h > hits).length }))
    .sort((a,b) => a.place - b.place || a.nick.localeCompare(b.nick, 'pt-BR'));
  const confirmedCredits = overall.rows.reduce((n,r) => n + r.credits, 0);
  assert.equal(confirmedCredits, postSwiss ? 35 : 20);
  return { edition: restoredEdition.editionVersion, phases, participants: expectedPeople.size, scores,
    confirmedCredits, historical: postSwiss ? undefined : historical, externalReads };
}

async function restore(payload, destination, snapshot) {
  assert.equal(payload.project, project);
  assert.ok(Number.isFinite(Date.parse(payload.asOfUtc)));
  assert.deepEqual(Object.keys(payload.tables).sort(), [...tables].sort());
  if (destination) closeSync(openSync(destination, 'wx', 0o600));
  const db = openDb(destination);
  const { sqlite } = db;
  const summary = {};
  let competition;
  try {
    sqlite.exec('BEGIN');
    for (const table of tables) {
      const { columns, rows } = payload.tables[table];
      const schema = sqlite.prepare('PRAGMA table_info(' + table + ')').all();
      assert.deepEqual([...columns].sort(), schema.map(c => c.name).sort());
      const insert = sqlite.prepare('INSERT INTO ' + table + ' (' + columns.join(',') +
        ') VALUES (' + columns.map(() => '?').join(',') + ')');
      for (const row of rows) {
        assert.deepEqual(Object.keys(row).sort(), [...columns].sort());
        insert.run(...columns.map(col => row[col]));
      }
      const actual = sqlite.prepare('SELECT ' + columns.join(',') + ' FROM ' + table + ' ORDER BY id').all();
      const expected = [...rows].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      assert.equal(hash(JSON.stringify(actual.map(r => columns.map(k => r[k])))),
        hash(JSON.stringify(expected.map(r => columns.map(k => r[k])))));
      summary[table] = rows.length;
    }
    if (snapshot) {
      competition = await verifyCompetition(db, snapshot);
      if (payload.beforePlayoffs) {
        const { rehearsePlayoffRestore } = await import('./rehearse-playoff-restore.js');
        competition.playoffs = await rehearsePlayoffRestore(db, snapshot, payload.beforePlayoffs);
      }
    }
    assert.equal(sqlite.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    sqlite.exec('COMMIT');
  } finally {
    sqlite.close();
  }
  return { asOfUtc: payload.asOfUtc, restored: summary, competition };
}

let step = 'parâmetros';
try {
  const [action, archive, extra, ...remaining] = process.argv.slice(2);
  if (!archive || !['capture', 'verify', 'restore'].includes(action) ||
      remaining.length || (action === 'capture' && extra) || (action === 'restore' && !extra)) {
    throw Error('Uso: capture <arquivo>, verify <arquivo> [snapshot esportivo] ou restore <arquivo> <banco novo>.');
  }
  let encrypted;
  if (action === 'capture') {
    step = 'ler entrada';
    const plain = await readHidden();
    step = 'validar JSON';
    JSON.parse(plain);
    step = 'proteger com a conta Windows';
    encrypted = protect(plain);
  }
  else encrypted = readFileSync(archive);
  step = 'reabrir com a conta Windows';
  const payload = JSON.parse(protect(encrypted, true));
  step = 'restaurar em banco isolado';
  const snapshot = action === 'verify' && extra ? JSON.parse(readFileSync(extra, 'utf8')) : null;
  const result = await restore(payload, action === 'restore' ? extra : undefined, snapshot);
  step = 'gravar novo arquivo';
  if (action === 'capture') writeFileSync(archive, encrypted, { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify({ ...result, archiveSha256: hash(encrypted) }));
} catch (error) {
  // Input, error objects and SQLite constraint messages may contain private fields.
  console.error('Operação não concluída na etapa de ' + step + '.');
  process.exitCode = 1;
}
