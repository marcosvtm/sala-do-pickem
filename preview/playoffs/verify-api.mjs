import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cardsApi } from '../../server/api.js';
import { openDb } from '../../scripts/local-db.js';
import {
  playoffFixture,
  storeFixture,
} from '../../tests/fixtures/playoff-edition.js';

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || 'playwright',
);
const db = openDb(),
  { edition } = playoffFixture(),
  id = 'sg26-playoffs';
storeFixture(db, edition);
let now = edition.closesAt - 40000;
db.sqlite.function('unixepoch', () => Math.floor(now / 1000));
const base = new URL('../..' + '/', import.meta.url);
const boot =
  '<script type="module">import {installPreviewRepository} from "/preview/playoffs/api-adapter.js"; await installPreviewRepository(); await import("/preview/playoffs/app.js");</script>';
const html = (await readFile(new URL('index.html', import.meta.url), 'utf8'))
  .replace(
    '<link rel="stylesheet" href="preview.css">',
    '<link rel="stylesheet" href="/preview/playoffs/preview.css">',
  )
  .replace('<script src="app.js" type="module"></script>', boot)
  .replaceAll('../../dist/assets/', '/dist/assets/')
  .replaceAll('../../dist/style.css', '/dist/style.css');
const media = {
  svg: 'image/svg+xml',
  webp: 'image/webp',
  css: 'text/css',
  js: 'text/javascript',
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1:' + server.address().port);
    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const part of req) chunks.push(part);
      const response = await cardsApi(
        new Request(url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
        db,
        now,
        async () => new Response(null, { status: 503 }),
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    if (
      !/^\/(dist\/assets\/[a-zA-Z0-9_-]+\.(svg|webp)|dist\/style\.css|dist\/js\/playoffs\.js|preview\/playoffs\/(app\.js|api-adapter\.js|fixture\.js|preview\.css))$/.test(
        url.pathname,
      )
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    const file = await readFile(new URL(url.pathname.slice(1), base));
    res.writeHead(200, {
      'Content-Type': media[url.pathname.split('.').at(-1)],
      'Cache-Control': 'no-store',
    });
    res.end(file);
  } catch (error) {
    res.writeHead(500);
    res.end(String(error));
  }
});
let browser;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }),
  });
  for (const width of [1280, 390]) {
    now = edition.closesAt - 40000;
    const ctx = await browser.newContext({
        viewport: { width, height: 840 },
        isMobile: width === 390,
        hasTouch: width === 390,
      }),
      requests = [],
      errors = [];
    await ctx.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );
    ctx.on('page', (p) => {
      p.setDefaultTimeout(8000);
      p.on('pageerror', (err) => errors.push(err.message));
    });
    ctx.on('response', (r) => {
      if (r.request().method() !== 'GET' && r.url().includes('/api/cards'))
        requests.push([r.request().method(), r.status()]);
    });
    const page = await ctx.newPage();
    await page.goto(origin);
    await page.locator('[data-key=q1]').first().waitFor();
    const nick = 'Revisora ' + width;
    async function confirm(p) {
      await p.locator('#content [data-action=confirm]').click();
      await p.locator('#preview-nick').fill(nick);
      await p.locator('[data-action=confirmNick]').click();
      await p.locator('#accept-d1').check();
      await p.locator('[data-action=save]').click();
    }
    async function current(p, revision) {
      await p
        .getByRole('heading', { name: 'Cartão salvo · ' + nick })
        .waitFor();
      await p
        .locator('#content p')
        .filter({ hasText: 'Revisão ' + revision + ' · Leitura em' })
        .waitFor();
    }
    const [a, b, c, d, e, f, g] = edition.quarters.flat();
    await page.locator('[data-action=sample]').click();
    // A semifinal change drops just the now-illegal bronze winner; the title remains valid.
    await page.locator('[data-key=s2][data-team="' + g + '"]').click();
    assert.ok(await page.locator('#content [data-action=confirm]').isEnabled());
    assert.equal(
      await page.locator('[data-key=bronze][aria-pressed=true]').count(),
      0,
    );
    let lostCreate = false;
    await page.route('**/api/cards?stage=sg26-playoffs', async (route) => {
      if (route.request().method() !== 'POST' || lostCreate) {
        await route.continue();
        return;
      }
      lostCreate = true;
      const reply = await route.fetch();
      assert.equal(reply.status(), 201);
      await route.abort('failed');
    });
    await confirm(page);
    await page.locator('.influence').waitFor();
    assert.equal(
      db.sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM cards WHERE nick=?')
        .get(nick).cnt,
      1,
    );
    await confirm(page);
    await current(page, 1);
    const share = await page.locator('[data-share]').getAttribute('href');
    const target = new URL(share, origin),
      cardId = target.searchParams.get('cartao');
    assert.match(cardId, /^[0-9a-f-]{36}$/);
    assert.equal([...target.searchParams].length, 1);
    function stored() {
      const row = db.sqlite
        .prepare('SELECT revision,settings FROM cards WHERE stage=? AND id=?')
        .get(id, cardId);
      return { revision: row.revision, ...JSON.parse(row.settings) };
    }
    assert.equal(stored().picks.bronze, null);
    assert.equal(stored().acceptedRulesVersion, 'D1');
    assert.equal(stored().model, 'manual');
    const other = await ctx.newPage();
    await other.goto(target.href);
    await current(other, 1);
    await page.locator('a[href="#cartao"]').last().click();
    await page.locator('[data-key=bronze][data-team="' + e + '"]').click();
    await confirm(page);
    await current(page, 2);
    assert.equal(stored().picks.bronze, e);
    await other.locator('a[href="#cartao"]').last().click();
    await other.locator('[data-key=q1][data-team="' + b + '"]').click();
    await other.locator('[data-key=s1][data-team="' + b + '"]').click();
    await other.locator('[data-key=final][data-team="' + b + '"]').click();
    await confirm(other);
    await other
      .locator('.influence')
      .filter({ hasText: 'outra aba' })
      .waitFor();
    assert.equal(stored().revision, 2);
    assert.equal(stored().picks.q1, a);
    assert.equal(stored().picks.bronze, e);
    await other.locator('a[href="#recibo"]').click();
    await current(other, 1);
    await other.locator('[data-action=reread]').click();
    await current(other, 2);
    await other.locator('[data-action=use-saved]').click();
    assert.equal(
      await other
        .locator('[data-key=bronze][aria-pressed=true]')
        .getAttribute('data-team'),
      e,
    );
    assert.equal(
      await other
        .locator('[data-key=q1][aria-pressed=true]')
        .getAttribute('data-team'),
      a,
    );
    const guest = await browser.newContext({
      viewport: { width, height: 840 },
    });
    const publicTab = await guest.newPage();
    await publicTab.goto(target.href);
    await current(publicTab, 2);
    await publicTab.locator('a[href="#cartao"]').last().click();
    await publicTab.locator('[data-key=bronze][data-team="' + c + '"]').click();
    assert.ok(
      await publicTab.locator('#content [data-action=confirm]').isDisabled(),
    );
    await guest.close();
    now = edition.closesAt;
    await other.locator('[data-key=bronze][data-team="' + c + '"]').click();
    await confirm(other);
    await other
      .locator('.influence')
      .filter({ hasText: /prazo|encerrad/i })
      .waitFor();
    assert.equal(stored().revision, 2);
    assert.equal(stored().picks.bronze, e);
    assert.deepEqual(errors, []);
    assert.ok(
      requests.some(([verb, status]) => verb === 'PUT' && status === 409),
    );
    console.log(
      JSON.stringify({
        width,
        creationLostAfterWrite: lostCreate,
        retryConfirmedRevision: 1,
        cardCountForNick: 1,
        manualWithoutStudy: true,
        optionalBronze: true,
        editConfirmedRevision: 2,
        staleWriteRejected: true,
        explicitReadAndRestore: true,
        guestLinkReadonly: true,
        deadlineRejected: true,
        verifiedSameFrozenPicks: true,
      }),
    );
    await ctx.close();
  }
} finally {
  if (browser) await browser.close();
  server.closeAllConnections();
  server.close();
  db.sqlite.close();
}
