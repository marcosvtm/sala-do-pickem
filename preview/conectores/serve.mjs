import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('revisada.html',import.meta.url));
const local=createServer((req,res)=>{
  if(req.url!=='/'||req.method!=='GET'){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(html);
});
local.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+local.address().port+'/'));
