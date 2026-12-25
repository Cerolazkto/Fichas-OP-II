import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const base=dirname(fileURLToPath(import.meta.url));
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||5173);
const allowed={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/core.js':'core.js','/folders.js':'folders.js','/vulcan.js':'vulcan.js','/oficial.js':'oficial.js','/weapons.js':'weapons.js','/arsenal.js':'arsenal.js','/arsenal-view.js':'arsenal-view.js','/equipment.js':'equipment.js','/gm-data.js':'gm-data.js','/gm-bridge.js':'gm-bridge.js','/gm-view.js':'gm-view.js','/gm-inventory.js':'gm-inventory.js','/gm-rules.js':'gm-rules.js','/gm-scene.js':'gm-scene.js','/gm-tools.js':'gm-tools.js','/gm-tools-view.js':'gm-tools-view.js','/style.css':'style.css','/manifest.json':'manifest.json','/icon.svg':'icon.svg'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
  const pathname=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`).pathname;
  const file=allowed[pathname];
  if(!file){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Não encontrado');return;}
  try{
    const content=await readFile(join(base,file));
    const ext=file.slice(file.lastIndexOf('.'));
    res.writeHead(200,{'Content-Type':types[ext], 'Cache-Control':'no-store', 'Access-Control-Allow-Origin':'*', 'X-Content-Type-Options':'nosniff'});
    res.end(content);
  }catch{res.writeHead(500);res.end('Erro ao carregar arquivo');}
}).listen(port,host,()=>console.log(`Ficha OP II (comunidade) disponível em http://localhost:${port}/manifest.json`));
