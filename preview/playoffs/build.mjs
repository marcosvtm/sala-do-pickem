import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { teams } from './fixture.js';

const dir = dirname(fileURLToPath(import.meta.url)),
  root = resolve(dir, '../..');
if (!process.argv[2])
  throw Error('Informe o caminho de destino para o HTML autônomo.');
const output = resolve(process.argv[2]);
const mimes = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
};
async function data(name) {
  const body = await readFile(resolve(root, 'dist/assets', name));
  return 'data:' + mimes[extname(name)] + ';base64,' + body.toString('base64');
}
const assets = Object.fromEntries(
  await Promise.all(
    [
      ...new Set([
        'banner-ranking.webp',
        'fallen-farewell.webp',
        'singapore-lion.svg',
        ...teams.map((t) => t[2]),
      ]),
    ].map(async (name) => [name, await data(name)]),
  ),
);
// Resolve the small native module graph once. Offline output also works from file:// without a local server.
const modules = new Map();
async function moduleUrl(path) {
  if (modules.has(path)) return modules.get(path);
  let source = await readFile(path, 'utf8');
  for (const match of [...source.matchAll(/from (['"])([^'"]+)\1/g)])
    source = source.replace(
      match[0],
      'from "' + (await moduleUrl(resolve(dirname(path), match[2]))) + '"',
    );
  const uri =
    'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  modules.set(path, uri);
  return uri;
}
let html = await readFile(resolve(dir, 'index.html'), 'utf8');
let baseCss = await readFile(resolve(root, 'dist/style.css'), 'utf8');
baseCss = baseCss.replaceAll(
  '/assets/hltv-icon.png',
  await data('hltv-icon.png'),
);
html = html
  .replace(
    '<link rel="stylesheet" href="../../dist/style.css">',
    '<style>' + baseCss + '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="preview.css">',
    '<style>' +
      (await readFile(resolve(dir, 'preview.css'), 'utf8')) +
      '</style>',
  )
  .replace(
    '<script src="app.js" type="module"></script>',
    '<script>window.previewAssets=' +
      JSON.stringify(assets) +
      '</script><script type="module" src="' +
      (await moduleUrl(resolve(dir, 'app.js'))) +
      '"></script>',
  );
for (const [name, uri] of Object.entries(assets))
  html = html.replaceAll('../../dist/assets/' + name, uri);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
console.log(output + ' · ' + Buffer.byteLength(html) + ' bytes');
