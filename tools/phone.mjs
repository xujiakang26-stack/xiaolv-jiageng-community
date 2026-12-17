// Opt-in LAN preview for one personal phone. No third-party services, no persistent credentials.
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {createRequire} from 'node:module'
import {randomBytes} from 'node:crypto'
import {resolve,join,extname} from 'node:path'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const reqModule=createRequire(import.meta.url)
const QR=reqModule('qrcode-terminal/vendor/QRCode')
export function qrSvg(url){
 const q=new QR(-1,0);q.addData(url);q.make()
 const n=q.getModuleCount()
 let d=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1Z'
 return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${d}" fill="#0c312b"/></svg>`
}
const fresh=()=>randomBytes(24).toString('base64url')
const privateIP=s=>/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(s)
// Only an explicit interface or one unambiguous Wi-Fi device. Never bind
// all interfaces or fall back to an arbitrary VPN / virtual adapter.
export function wifiAddress(interfaces,requested){
 const candidates=Object.keys(interfaces).filter(name=>requested?name===requested:
   (process.platform==='darwin'&&name==='en0')||/^(Wi-?Fi(?: [0-9]+)?|WLAN(?: [0-9]+)?|wl[a-z0-9_.-]+|无线局域网)$/i.test(name))
 const ips=candidates.flatMap(name=>interfaces[name]||[]).filter(x=>x.family==='IPv4'&&!x.internal&&privateIP(x.address))
 return ips.length===1?ips[0].address:undefined
}
const wifi=()=>wifiAddress(networkInterfaces(),process.env.WIFI_INTERFACE)
const mime={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.jpg':'image/jpeg'}
function headers(res){
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
}
function respond(res,code,text='',type='text/plain; charset=utf-8'){
 res.writeHead(code,{'Content-Type':type,'Content-Length':Buffer.byteLength(text)})
 res.end(text)
}
const pairing=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>小绿漫游嘉庚 · 连接</title>
<body style="background:#f9f8ee;color:#124b3b;font:16px system-ui;text-align:center;padding:23vh 9vw"><h2>小绿漫游嘉庚</h2><p id="msg">正在连接你的 电脑…</p>
<script>
const pin=location.hash.slice(1);history.replaceState(null,'',location.pathname)
fetch('/claim',{method:'POST',headers:{'X-Ride':pin||'none'}}).then(r=>{
 if(!r.ok)throw Error()
 location.replace('/')
}).catch(()=>{document.getElementById('msg').textContent='二维码已用过或已过期。请在 电脑 上重新配对，用系统相机扫码，在浏览器打开。'})
</script></body></html>`
const expired='请在 电脑 的手机试玩页重新扫码，并允许浏览器使用本站 Cookie。'
const bind=(s,port,ip)=>new Promise((ok,bad)=>s.once('error',bad).listen(port,ip,ok))
export async function phonePreview({dir=process.env.DIST||'dist',localPort=4183,port=4184,getAddress=wifi,test=false}={}){
 const allowed=await readdir(dir)
 if(allowed.length!==5||allowed.filter(x=>/^campus-[a-f0-9]{12}\.js$/.test(x)).length!==1||!['index.html','icon.svg','share.jpg','LICENSES.txt'].every(f=>allowed.includes(f)))throw Error('Need clean web build')
 const files=new Map()
 for(const f of allowed){
   const path=join(dir,f)
   if(!(await lstat(path)).isFile())throw Error('Unexpected release entry')
   files.set(f,await readFile(path))
 }
 const panel=await readFile(new URL('./phone.html',import.meta.url))
 let lan=null,host='',ticket='',session='',until=0,timer=null,starting=false
 const online=()=>Boolean(lan&&wifiValid()&&Date.now()<until)
 const wifiValid=()=>host.split(':')[0]===getAddress()
 const stop=()=>{
   clearTimeout(timer);until=0;ticket=session=host=''
   const s=lan;lan=null
   s?.close();s?.closeAllConnections()
 }
 const arm=ms=>{clearTimeout(timer);until=Date.now()+ms;timer=setTimeout(stop,ms);timer.unref()}
 async function begin(){
   if(starting)throw Error('busy')
   starting=true
   try{
    stop()
    const ip=getAddress()
    if(!ip||!(privateIP(ip)||(test&&ip==='127.0.0.1')))throw Error('wifi')
    const server=createServer({requestTimeout:6000,headersTimeout:5000},(r,res)=>{
     headers(res)
     if(lan!==server||r.headers.host!==host||(!privateIP(r.socket.remoteAddress)&&!(test&&r.socket.remoteAddress==='127.0.0.1'))||!online())return respond(res,403)
     const url=new URL('http://'+host).origin
     if(r.url==='/join'&&r.method==='GET')return respond(res,200,pairing,mime['.html'])
     if(r.url==='/claim'&&r.method==='POST'){
       if(r.headers.origin!==url||!ticket||r.headers['x-ride']!==ticket)return respond(res,403)
       ticket='';session=fresh();arm(2*60*60*1000)
       res.setHeader('Set-Cookie','ride='+session+'; HttpOnly; Path=/; Max-Age=7200; SameSite=Strict')
       return respond(res,200,'ok')
     }
     const name=r.url==='/'?'index.html':r.url.slice(1)
     if(!['GET','HEAD'].includes(r.method)||!files.has(name))return respond(res,404)
     if(!session||!r.headers.cookie?.split(/;\s*/).includes('ride='+session))return respond(res,403,expired)
     return respond(res,200,files.get(name),mime[extname(name)])
    })
    server.maxConnections=18
    await bind(server,port,ip)
    lan=server;host=ip+':'+server.address().port;ticket=fresh();arm(15*60000)
   }finally{starting=false}
 }
 let origin
 const admin=createServer(async(r,res)=>{
   headers(res)
   if('http://'+r.headers.host!==origin)return respond(res,403)
   if(r.method==='GET'&&r.url==='/health')return respond(res,200,'XUJC-ride-rc5')
   if(r.method==='GET'&&r.url==='/')return respond(res,200,panel,mime['.html'])
   if(r.method==='GET'&&r.url==='/icon.svg')return respond(res,200,files.get('icon.svg'),mime['.svg'])
   if(r.method==='GET'&&r.url==='/share.jpg')return respond(res,200,files.get('share.jpg'),mime['.jpg'])
   if(r.method!=='POST'||r.headers.origin!==origin||r.headers['x-preview']!=='local')return respond(res,403)
   try{
     if(lan&&!online())stop()
     if(r.url==='/stop')stop()
     else if(r.url==='/again'||(r.url==='/start'&&!lan))await begin()
     else if(!['/start','/state'].includes(r.url))return respond(res,404)
     const obj={mode:!lan?'off':session?'playing':'waiting',until,qr:ticket?qrSvg('http://'+host+'/join#'+ticket):''}
     respond(res,200,JSON.stringify(obj),'application/json')
   }catch(e){respond(res,503,e.message==='wifi'?'未找到唯一的私人 Wi-Fi 地址。请检查网络或用 WIFI_INTERFACE 指定无线网卡名。':'未能打开试玩端口，请检查网络或稍后重试。')}
 })
 await bind(admin,localPort,'127.0.0.1')
 origin='http://127.0.0.1:'+admin.address().port
 return {origin,close(){stop();admin.close();admin.closeAllConnections()},...(test?{testURL:()=>ticket?'http://'+host+'/join#'+ticket:null}:{})}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const app=await phonePreview()
 console.log('电脑配对页面',app.origin+'/')
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>app.close())
}
