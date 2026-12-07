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
if(process.env.PO_REFS==='1')edition.editionVersion='sg26-playoffs.v1';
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
    if (url.pathname === '/podio-centro.css') {
      res.writeHead(200,{'Content-Type':'text/css','Cache-Control':'no-store'}).end(await readFile(new URL('./podio-centro.css',import.meta.url))); return;
    }
    const name = ({'/':'index.html','/partidas':'index.html','/modelos':'index.html','/ranking':'ranking.html'})[url.pathname]
      || decodeURIComponent(url.pathname.slice(1));
    const path = resolve(root,name);
    if (!path.startsWith(resolve(root)+sep) || !mime[extname(path)] || path.startsWith(resolve(root,'server')+sep)) {
      res.writeHead(404).end(); return;
    }
    let body = await readFile(path);
    if (name === 'index.html' || name === 'ranking.html') {
      if (url.pathname === '/partidas' && url.searchParams.get('podio')==='centro') {
        body = body.toString().replace('</head>','<link rel="stylesheet" href="/podio-centro.css"></head>');
      }
      if (url.pathname === '/partidas' && url.searchParams.has('podio')) {
        // Seed an ephemeral scenario in the isolated reviewer only.
        body = body.toString().replace('</body>', `<script>
          const demo = new MutationObserver(() => {
            if (!document.querySelector('.pa-board .pa-q1 .pa-team')) return;
            demo.disconnect();
            for (const [round,slot] of Object.entries({q1:0,q2:0,q3:0,q4:0,s1:0,s2:1,final:1,bronze:0}))
              document.querySelector('.pa-board .pa-'+round+' [data-slot="'+slot+'"]').click();
            document.querySelector('.pa-axis').scrollIntoView({block:'start'});
          });
          demo.observe(document.body,{childList:true,subtree:true});
        </script></body>`);
      }
      body = body.toString().replace('<body>','<body><script>if(location.pathname==="/" && !localStorage.getItem("'+edition.id+'"))localStorage.setItem("'+edition.id+'",JSON.stringify('+JSON.stringify(example)+'))</script>')
        .replace('Monte seu cartão para o último Major do FalleN','Prévia local · Chave da PGL · Relógio e palpites de teste');
    }
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-store'}).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(port,host,()=>console.log(origin+'/?fase=playoffs'));
