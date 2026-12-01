// Local design review. All schedules, strengths and cards belong to this temporary database.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardsApi } from '../../server/api.js';
import { storeFixture } from '../../tests/fixtures/playoff-edition.js';
import { homeFixture } from './home-fixture.mjs';

const {db,edition,picks,now,model} = homeFixture();
storeFixture(db,{...edition,model});
const port = Number(process.argv[2] || 4746), host = '127.0.0.1';
const root = fileURLToPath(new URL('../../dist/',import.meta.url));
const origin = 'http://' + host + ':' + port;
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.webp':'image/webp','.png':'image/png','.json':'application/json'};
const example = {stage:edition.id,editionVersion:edition.editionVersion,model:model.id,modelVersion:model.version,picks};
const start = Date.now();
createServer(async (req,res) => {
  try {
    if (req.headers.host !== host + ':' + port || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }
    const url = new URL(req.url,origin);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const part of req) chunks.push(part);
      const response = await cardsApi(new Request(url,{method:req.method,headers:req.headers,
        body:chunks.length ? Buffer.concat(chunks) : undefined}), db, now+Date.now()-start, async()=>new Response(null,{status:503}));
      res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text()); return;
    }
    const name = ({'/':'index.html','/partidas':'partidas.html','/modelos':'modelos.html','/ranking':'ranking.html'})[url.pathname]
      || decodeURIComponent(url.pathname.slice(1));
    const path = resolve(root,name);
    if (!path.startsWith(resolve(root)+sep) || !mime[extname(path)] || path.startsWith(resolve(root,'server')+sep)) {
      res.writeHead(404).end(); return;
    }
    let body = await readFile(path);
    if (name === 'index.html') {
      body = body.toString().replace('<body>','<body><script>if(!localStorage.getItem("'+edition.id+'"))localStorage.setItem("'+edition.id+'",JSON.stringify('+JSON.stringify(example)+'))</script>')
        .replace('Monte seu cartão para o último Major do FalleN','Prévia local dos playoffs · Confrontos e probabilidades de exemplo');
    }
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-store'}).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(port,host,()=>console.log(origin+'/?fase=playoffs'));
