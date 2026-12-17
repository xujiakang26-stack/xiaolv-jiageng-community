import {createServer} from 'node:http'
import {readFile,readdir,stat} from 'node:fs/promises'
import {resolve,join,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
// Serve only the finished bundle on loopback, including a second mount for subpath smoke tests.
export async function serve(dir=process.env.DIST||'dist',port=0){
 const files=await readdir(dir)
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'}
 const allowed=files.filter(f=>/^(index\.html|campus-[a-f0-9]{12}\.js|icon\.svg|share\.jpg|LICENSES\.txt)$/.test(f))
 if(allowed.length!==5||files.length!==5)throw Error('Expected one clean release bundle at '+dir)
 const server=createServer(async(req,res)=>{
   let path=req.url.split('?')[0]
   if(path==='/campus'){res.writeHead(308,{Location:'/campus/'});res.end();return}
   const f=path.replace(/^\/(?:campus\/)?/,'')||'index.html'
   if(!['GET','HEAD'].includes(req.method)||!allowed.includes(f)){res.writeHead(404);res.end();return}
   try{
     const bytes=await readFile(join(dir,f))
     res.writeHead(200,{'Content-Type':mime[extname(f)],'Content-Length':bytes.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'})
     res.end(req.method==='HEAD'?undefined:bytes)
   }catch{res.writeHead(503);res.end()}
 })
 await new Promise((ok,bad)=>server.once('error',bad).listen(port,'127.0.0.1',ok))
 const url='http://127.0.0.1:'+server.address().port+'/'
 return {url,server}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const {url}=await serve(process.env.DIST||'dist',Number(process.env.PORT)||4182)
 console.log(url)
}
