import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
if (!process.argv[2])
  throw Error('Forneça o arquivo HTML gerado por build.mjs.');
const file = resolve(process.argv[2]),
  dir = dirname(file),
  url = pathToFileURL(file).href;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }),
});
const evidence = {
  bytes: (await stat(file)).size,
  at: new Date().toISOString(),
  screens: [],
};
try {
  for (const width of [1280, 390, 360]) {
    const ctx = await browser.newContext({
      viewport: { width, height: width > 400 ? 900 : 810 },
      isMobile: width < 400,
      hasTouch: width < 400,
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    const remote = [],
      errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await ctx.route(/^https?:\/\//, (route) => {
      remote.push(route.request().url());
      return route.abort();
    });
    page.setDefaultTimeout(5500);
    const shot = async (name) => {
      await page.waitForTimeout(350);
      await page.screenshot({
        path: resolve(dir, name + '-' + width + '.png'),
        fullPage: true,
      });
    };
    await page.goto(url);
    await page.locator('[data-key=q1]').first().waitFor();
    const initial = await page.evaluate(() => ({
      domMs:
        performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
      viewport: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.ok(initial.scroll <= width);
    assert.ok(await page.locator('[data-action=confirm]').isDisabled());
    const tap = async (selector) => {
      const el = page.locator(selector).first();
      if (width === 1280) await el.click();
      else await el.tap();
    };
    await tap('[data-action=sample]');
    assert.equal(
      await page
        .locator('[data-key=bronze][aria-pressed=true]')
        .getAttribute('data-team'),
      'aurora',
    );
    await tap('[data-key=s2][data-team=aurora]');
    assert.equal(
      await page.locator('[data-key=bronze][aria-pressed=true]').count(),
      0,
    );
    assert.equal(
      await page
        .locator('[data-key=final][aria-pressed=true]')
        .getAttribute('data-team'),
      'furia',
    );
    assert.deepEqual(
      await page
        .locator('[data-key=bronze]')
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.team)),
      ['mouz', 'falcons'],
    );
    assert.ok(await page.locator('[data-action=confirm]').isEnabled());
    if (width !== 360) await shot('cartao-edicao');
    await tap('[data-key=bronze][data-team=falcons]');
    await tap('[data-action=confirm]');
    await page.locator('#preview-nick').fill('Revisora');
    await tap('[data-action=confirmNick]');
    assert.match(await page.locator('#dialog-title').innerText(), /Revisora/);
    await tap('[data-action=save]');
    await page
      .getByRole('heading', { name: 'Cartão salvo · Revisora' })
      .waitFor();
    await tap('[data-action=reread]');
    await page.reload();
    await page
      .getByRole('heading', { name: 'Cartão salvo · Revisora' })
      .waitFor();
    assert.match(await page.locator('#content').innerText(), /Falcons/);
    if (width !== 360) await shot('recibo');
    await page.getByRole('link', { name: 'Simulação', exact: true }).click();
    await page.locator('#sim-model').selectOption('neutral');
    await tap('[data-action=suggest]');
    const values = await page.locator('.big-prob').allTextContents();
    assert.deepEqual(values, ['10,9%', '10,9%']);
    assert.match(await page.locator('#content').innerText(), /12,5%/);
    await page.locator('#sim-model').selectOption('missing');
    assert.match(
      await page.locator('#content').innerText(),
      /MD5 indisponível/,
    );
    await page.locator('#sim-model').selectOption('example');
    await tap('[data-action=suggest]');
    const perf = await page.evaluate(() => window.previewPerf);
    if (width !== 360) await shot('simulacao');
    await page
      .getByRole('link', { name: 'Ranking Broxas', exact: true })
      .click();
    await page.locator('#when').waitFor();
    assert.deepEqual(
      await page
        .locator('.rank-tap')
        .evaluateAll((nodes) =>
          nodes.map((n) => n.firstElementChild.textContent),
        ),
      ['1º', '1º', '3º', '4º'],
    );
    assert.equal(
      await page.locator('.rank-tap[aria-expanded=true]').count(),
      2,
    );
    const mini = page.locator('#phases-mira .phase-minirow').first();
    assert.equal(await mini.locator('button[data-inspect]').count(), 10);
    const po = page.locator('#phases-mira .phase-minirow').nth(3);
    assert.deepEqual(
      await po
        .locator('.strip-group')
        .evaluateAll((ns) => ns.map((n) => n.children.length)),
      [4, 2, 1, 1],
    );
    await tap('[data-expand=brisa]');
    assert.match(await page.locator('#phases-brisa').innerText(), /Sem cartão/);
    assert.match(await page.locator('#phases-brisa').innerText(), /0\/10/);
    if (width !== 1280)
      await page.locator('.rank-tap').first().scrollIntoViewIfNeeded();
    await shot('ranking');
    const miniature = mini.locator('button').first();
    await miniature.focus();
    assert.ok(await page.getByRole('tooltip').isVisible());
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await tap('#phases-mira [data-inspect]');
    assert.ok(await page.getByRole('dialog').isVisible());
    await tap('[data-action=close]');
    await tap('#phases-mira a[href="#ranking/mira/3"]');
    await page.getByRole('dialog').waitFor();
    assert.equal(await page.locator('#dialog tbody tr').count(), 8);
    assert.match(await page.locator('#dialog').innerText(), /9\/15/);
    const detailUrl = page.url();
    await tap('[data-action=close]');
    assert.equal(await page.evaluate(() => document.activeElement?.hash), '#ranking/mira/3');
    await page.locator('#when').selectOption('live');
    assert.ok((await po.locator('[data-state=open]').count()) > 0);
    await page.locator('#when').selectOption('before');
    assert.equal(await page.locator('#phases-mira .strip').count(), 3);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const repeat = await ctx.newPage();
    await repeat.goto(detailUrl);
    await repeat.getByRole('dialog').waitFor();
    assert.match(
      await repeat.locator('#dialog-title').innerText(),
      /Playoffs · Mira/,
    );
    await repeat.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(remote, []);
    evidence.screens.push({
      width,
      initial,
      analysisMs: perf.analysisMs,
      simulationRenderMs: perf.renderMs,
      externalRequests: remote.length,
    });
    console.log(JSON.stringify(evidence.screens.at(-1)));
    await ctx.close();
  }
  await writeFile(
    resolve(dir, 'playoffs-d1-qa.json'),
    JSON.stringify(evidence, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
