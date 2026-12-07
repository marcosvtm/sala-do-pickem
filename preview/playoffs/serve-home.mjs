// Local design review. Public draw. In-memory rehearsal only. No network fallback.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardsApi } from '../../server/api.js';
import { storeFixture } from '../../tests/fixtures/playoff-edition.js';
import { homeFixture } from './home-fixture.mjs';

import { parseFutureAgenda } from '../../server/future-agenda.js';
import pgl from './fontes/pgl.json' with {type:'json'};
const {db,edition,picks,now} = homeFixture();
storeFixture(db,{...edition,neutral:true});
const agenda = parseFutureAgenda(edition.id,pgl);
db.sqlite.prepare("INSERT INTO stage_results(stage,locks,schedule,checked,attempted) VALUES(?,?,?,?,?)")
  .run(edition.id,'[]',JSON.stringify({...agenda,checked:now}),now,now);
const port = Number(process.argv[2] || 4746), host = '127.0.0.1';
const root = fileURLToPath(new URL('../../dist/',import.meta.url));
const origin = 'http://' + host + ':' + port;
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.webp':'image/webp','.png':'image/png','.json':'application/json'};
const example = {stage:edition.id,editionVersion:edition.editionVersion,model:'neutral',modelVersion:'neutral.v1',picks};
const start = Date.now();
db.sqlite.function('unixepoch',()=>Math.floor((now+(Date.now()-start)%7200000)/1000));
createServer(async (req,res) => {
  try {
    if (req.headers.host !== host + ':' + port || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }
    const url = new URL(req.url,origin);
    if (url.pathname.startsWith('/api/') || url.pathname === '/data/edition-s2.json') {
      const chunks = [];
      for await (const part of req) chunks.push(part);
      const response = await cardsApi(new Request(url,{method:req.method,headers:req.headers,
        body:chunks.length ? Buffer.concat(chunks) : undefined}), db, now+(Date.now()-start)%7200000, async()=>new Response(null,{status:503}));
      res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text()); return;
    }
    const name = ({'/':'index.html','/partidas':'index.html','/modelos':'index.html','/ranking':'ranking.html'})[url.pathname]
      || decodeURIComponent(url.pathname.slice(1));
    const path = resolve(root,name);
    if (!path.startsWith(resolve(root)+sep) || !mime[extname(path)] || path.startsWith(resolve(root,'server')+sep)) {
      res.writeHead(404).end(); return;
    }
    let body = await readFile(path);
    if (name === 'index.html' || name === 'ranking.html') {
      body = body.toString().replace('<body>','<body><script>if(location.pathname==="/" && !localStorage.getItem("'+edition.id+'"))localStorage.setItem("'+edition.id+'",JSON.stringify('+JSON.stringify(example)+'))</script>')
        .replace('Monte seu cartão para o último Major do FalleN','Prévia local · Chave da PGL · Relógio e palpites de teste');
    }
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-store'}).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(port,host,()=>console.log(origin+'/?fase=playoffs'));
