// Stage an additive candidate only. No messages, network, database or deployment.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { officialEditions } from './hall-edicao.js';

export async function stageHall(sequence) {
  const entries=officialEditions(sequence);
  const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
  const page=(await read('dist/ranking.html')).replace('  <link rel="stylesheet" href="/hall/hall.css" />\n  </head>', '</head>').replace('  <script type="module" src="/hall/ativar.js"></script>\n  </body>', '</body>');
  if(page.includes('/hall/') || !page.includes('id="overallBoard"') || !page.includes('</body>') || !page.includes('</head>'))
    throw Error('Conferir integração do Hall no Ranking atual');
  return new Map([
    ['ranking.html',page.replace('</head>','  <link rel="stylesheet" href="/hall/hall.css" />\n  </head>')
      .replace('</body>','  <script type="module" src="/hall/ativar.js"></script>\n  </body>')],
    ['hall/hall.js',await read('encerramento/hall.js')],
    ['hall/hall.css',await read('encerramento/hall.css')],
    ['hall/poster.js',await read('encerramento/poster.js')],
    ['hall/ativar.js',"import { installHall } from './hall.js';\ninstallHall(document.getElementById('overallBoard'),"+JSON.stringify(entries)+");\n"]
  ]);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const sequence=JSON.parse(await readFile(process.argv[2],'utf8'));
    const files=await stageHall(sequence);
    const candidate=new URL('../.local/hall-r'+sequence.length+'/',import.meta.url);
    await mkdir(candidate);
    await mkdir(new URL('hall/',candidate));
    for(const [path,data] of files) await writeFile(new URL(path,candidate),data,{flag:'wx'});
    console.log('Candidata gerada em .local/hall-r'+sequence.length+'. Nenhum arquivo publicado.');
  } catch {
    console.error('Preparação bloqueada. Confira o arquivo privado, os comprovantes e o destino inédito.');
    process.exitCode=1;
  }
}
