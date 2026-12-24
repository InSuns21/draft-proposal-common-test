import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {root} from './content.mjs';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.json':'application/json'};
export function server({directory=fileURLToPath(new URL('dist/',root)),prefix='/'}={}){
 const base=path.resolve(directory);
 return createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   const pathname=decodeURIComponent(url.pathname);
   if(!pathname.startsWith(prefix)){res.writeHead(404).end();return}
   let file=path.resolve(base,pathname.slice(prefix.length));
   if(file!==base&&!file.startsWith(base+path.sep)){res.writeHead(403).end();return}
   if((await stat(file)).isDirectory())file=path.join(file,'index.html');
   const bytes=await readFile(file);
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'}).end(bytes);
  }catch{res.writeHead(404).end('Not found')}
 });
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 server().listen(4173,'127.0.0.1',()=>console.log('http://localhost:4173/'));
}
