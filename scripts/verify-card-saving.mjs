// Real browser regression for 006. All writes use SQLite in memory and the browser can reach only loopback.
// Set PLAYWRIGHT_MODULE and CHROME_PATH when the browser tools are installed outside the repository.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, relative } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openDb } from './local-db.js';
import { cardsApi } from '../server/api.js';
import { rehearsal } from '../tests/fixtures/stage2.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const { first, second, edition } = rehearsal();
edition.modelStatus = { neutral: 'ready', custom: 'ready', study: 'pending', hltv: 'ready', vrs: 'ready', elo: 'ready' };
const opens = Date.parse(edition.startsAt) - 4 * 3600000;
const cutoff = Date.parse(edition.startsAt) - 3600000;
let now = opens;
let paused = false;
const db = openDb();
db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
db.sqlite.prepare('INSERT INTO stage_editions(stage,attempted,activated_at,edition) VALUES(?,?,?,?)')
  .run(edition.id, now, now, JSON.stringify(edition));
const feed = async url => {
  const u = new URL(url);
  return u.pathname === '/api/groupStageEndpoint'
    ? Response.json(u.searchParams.get('stage') === '1' ? first : second) : new Response(null, { status: 404 });
};
const types = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + req.headers.host);
    if (url.pathname.startsWith('/api/') || url.pathname === '/data/edition-s2.json') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await cardsApi(new Request(url, { method: req.method, headers: req.headers,
        body: chunks.length ? Buffer.concat(chunks) : undefined }), db, now, feed, undefined, paused ? edition.id : undefined);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    const path = resolve(root, '.' + ({ '/':'/index.html', '/ranking':'/ranking.html', '/modelos':'/index.html' }[url.pathname] || url.pathname));
    if (relative(root, path).startsWith('..')) throw Error('Fixture path');
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': (types[extname(path)] || 'application/octet-stream') + (path.endsWith('.html') ? '; charset=utf-8' : '') });
    res.end(data);
  } catch (error) {
    res.writeHead(404);
    res.end(error.message);
  }
});

let browser;
try {
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const home = origin + '/?fase=stage-2';
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true });
  for (const width of [1280, 390]) {
    now = opens;
    const nick = 'Teste' + width;
    const context = await browser.newContext({ viewport: { width, height: 850 } });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on('pageerror', error => console.error('Browser:', error.message));
    const pick = async (view, slot, team) => {
      await view.locator('[data-slot="' + slot + '"]').click();
      await view.locator('#choices button').nth(team).click();
    };
    const send = async view => {
      await view.locator('#saveButton').click();
      await view.locator('#confirmSave').click();
    };
    const message = (view, pattern) => view.locator('#saveMessage').filter({ hasText: pattern }).waitFor();
    async function open(view, url = home) {
      view.setDefaultTimeout(9000);
      await view.clock.setFixedTime(new Date(now));
      await view.goto(url);
    }
    await open(page);
    await page.selectOption('#activeModel', 'neutral');
    for (let i = 0; i < 10; i++) await pick(page, i, i);
    await page.selectOption('#participantChoice', 'new');
    await page.locator('#nick').fill(nick);
    await send(page);
    await message(page, 'Revisão 1 confirmada');
    const id = db.sqlite.prepare('SELECT id FROM cards WHERE nick=?').get(nick).id;
    const url = origin + '/api/cards/' + id + '?stage=' + edition.id;
    assert.equal((await fetch(url)).status,403);
    const secret = await page.evaluate(k=>localStorage.getItem(k),'card-edit:'+edition.id+':'+id);
    const ownCard = async () => (await fetch(url,{headers:{'X-Card-Key':secret}})).json();
    const unchanged = await ownCard();
    assert.equal(unchanged.owner, true);
    assert.equal(unchanged.edit_hash, undefined);
    assert.deepEqual(unchanged.settings.card, Array.from({ length: 10 }, (_, i) => i));
    await pick(page, 2, 10);
    await pick(page, 7, 11);
    await message(page, 'alterações não registradas');
    assert.equal(await page.locator('#saveButton').isEnabled(), true);
    assert.deepEqual((await ownCard()).settings, unchanged.settings);
    await page.reload();
    await message(page, 'alterações não registradas');
    assert.equal(await page.locator('#saveButton').isEnabled(), true);
    const expected = [...unchanged.settings.card]; expected[2] = 10; expected[7] = 11;
    if (width === 1280) {
      const modelPage = await context.newPage();
      await open(modelPage, origin + '/modelos?fase=stage-2');
      await modelPage.locator('#tile-custom').click();
      await modelPage.locator('#modelNick').fill(nick);
      await modelPage.locator('#publishButton').click();
      if (await modelPage.locator('#confirmModel').isVisible()) await modelPage.locator('#confirmModelSave').click();
      await modelPage.locator('#publishButton').filter({ hasText: 'Modelo salvo' }).waitFor();
      assert.deepEqual((await ownCard()).settings, unchanged.settings);
      assert.equal((await ownCard()).revision, 1);
      await modelPage.close();
    }
    await send(page);
    await message(page, 'Revisão 2 confirmada');
    assert.deepEqual((await ownCard()).settings.card, expected);
    assert.equal((await ownCard()).revision, 2);

    const other = await context.newPage();
    await open(other);
    await other.selectOption('#activeModel', 'neutral');
    await message(other, 'Revisão 2 confirmada');
    await pick(other, 0, 12);
    await pick(page, 0, 13);
    await send(page);
    await message(page, 'Revisão 3 confirmada');
    await message(other, 'Outra aba');
    assert.equal(await other.locator('#saveButton').isEnabled(), false);
    assert.equal((await ownCard()).settings.card[0], 13);
    await other.reload();
    await message(other, 'Outra aba');
    await other.close();

    await pick(page, 0, 14);
    await context.setOffline(true);
    await send(page);
    await message(page, 'sem confirmação');
    await context.setOffline(false);
    await page.locator('#checkCardReceipt').click();
    await message(page, 'alterações não registradas');
    assert.equal((await ownCard()).revision, 3);
    // Simulate a response lost after the database committed. Verification recovers the accepted revision.
    await page.route('**/api/cards/' + id + '?*', async route => {
      if (route.request().method() !== 'PUT') return route.fallback();
      await route.fetch();
      await route.abort();
    });
    await send(page);
    await message(page, 'Revisão 4 confirmada');
    assert.equal((await ownCard()).settings.card[0], 14);
    assert.equal((await ownCard()).revision, 4);
    await page.unroute('**/api/cards/' + id + '?*');

    await open(page, home + '&editar=' + id);
    await pick(page, 0, 15);
    await page.reload();
    await message(page, 'alterações não registradas');
    await send(page);
    await page.waitForURL('**/ranking?fase=stage-2#' + id);
    assert.equal((await ownCard()).revision, 5);
    await open(page);
    await message(page, 'Revisão 5 confirmada');
    // Only the accepted request snapshot may be shown as saved, even if the editor changes during the round trip.
    await pick(page, 0, 12);
    const held = Promise.withResolvers();
    const intercepted = Promise.withResolvers();
    const route = '**/api/cards/' + id + '?*';
    await page.route(route, async request => {
      if (request.request().method() !== 'PUT') return request.fallback();
      intercepted.resolve();
      await held.promise;
      await request.continue();
    });
    await send(page);
    await intercepted.promise;
    await message(page, 'Envio em andamento');
    await pick(page, 0, 13);
    held.resolve();
    await message(page, 'alterações não registradas');
    assert.equal((await ownCard()).settings.card[0], 12);
    assert.equal((await ownCard()).revision, 6);
    await page.unroute(route);
    if (width === 390) {
      const wrong = await browser.newContext({ viewport: { width, height: 850 } });
      await wrong.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
      const wrongPage = await wrong.newPage();
      await open(wrongPage);
      await wrongPage.evaluate(({ stage, id, nick }) => {
        localStorage.setItem('card-edit:' + stage + ':' + id, crypto.randomUUID());
        localStorage.setItem('public-card:' + stage, JSON.stringify({ token: id, nick, saved: nick, revision: 6 }));
      }, { stage: edition.id, id, nick });
      await wrongPage.reload();
      await message(wrongPage, 'não corresponde');
      assert.equal(await wrongPage.locator('#saveButton').isEnabled(), false);
      await wrong.close();
    }
    paused = true;
    await send(page);
    await message(page, 'pausado');
    assert.equal((await ownCard()).revision, 6);
    paused = false;
    await page.reload();
    await message(page, 'alterações não registradas');
    await page.locator('#saveButton').click();
    now = cutoff;
    await page.locator('#confirmSave').click();
    await message(page, 'Prazo encerrado');
    assert.equal((await ownCard()).revision, 6);
    assert.equal((await ownCard()).settings.card[0], 12);
    await context.close();
    console.log(width + 'px: independent reads, direct/explicit edits, reload, conflict, offline, lost response, in-flight edit, pause and cutoff passed.');
  }
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(done => server.close(done));
  db.sqlite.close();
}
