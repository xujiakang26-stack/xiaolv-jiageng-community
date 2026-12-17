// Read-only checks on already-built files. Compiles scripts for syntax only.
// Usage: node tools/audit-dist.mjs [--dist dir] [--portable file] [--zip file]
//        node tools/audit-dist.mjs --offline-only --portable tmp/mobile2.html
import {readFile,readdir,lstat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {join} from 'node:path'
import {Script} from 'node:vm'
import {execFileSync} from 'node:child_process'

const {values:options}=parseArgs({options:{
  dist:{type:'string',default:process.env.DIST||'dist'},
  portable:{type:'string',default:'output/小绿漫游嘉庚-2.0-RC5.html'},
  zip:{type:'string'},'offline-only':{type:'boolean'}
}})
function check(pass,message){if(!pass)throw Error(message)}
const sha=b=>createHash('sha256').update(b).digest('hex')
const manifest={}
async function artifact(path){
  check((await lstat(path)).isFile(),'交付项必须是普通文件，不能是符号链接')
  const b=await readFile(path)
  check(b.length>0,'交付文件为空')
  manifest[path]={bytes:b.length,sha256:sha(b)}
  return b
}
function jpeg(b,w,h){
  check(b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9,'JPEG 文件损坏')
  let ok=false
  for(let i=2;i<b.length-3;){
    check(b[i]===255,'JPEG 段格式错误')
    const marker=b[i+1],n=b.readUInt16BE(i+2)
    if(marker===0xda)break
    check(n>=2&&i+n+2<=b.length,'JPEG 段长度错误')
    check(![0xe1,0xed,0xfe].includes(marker),'JPEG 包含 EXIF、XMP、IPTC 或注释，请人工检查并清理')
    if([0xc0,0xc1,0xc2].includes(marker))ok=b.readUInt16BE(i+5)===h&&b.readUInt16BE(i+7)===w
    i+=n+2
  }
  check(ok,'JPEG 尺寸应为 '+w+'×'+h)
}
const icon=await readFile('art/icon.svg','utf8')
check(/^<svg\b/.test(icon)&&!/<(?:script|foreignObject|image|use)\b|\bon\w+\s*=|\bhref\s*=|url\s*\(/i.test(icon),'图标含未审查的动态内容或外链')
const images=Object.values(JSON.parse(await readFile('art/places.json','utf8')))
check(images.length===23&&new Set(images).size===23,'缺少地点缩略图或存在重复图')
for(const src of images)jpeg(Buffer.from(src.split(',')[1],'base64'),236,155)
const osm='https://www.openstreetmap.org/copyright'
const odbl='https://opendatacommons.org/licenses/odbl/1-0/'
const allowedLinks=new Set([osm,odbl,'https://creativecommons.org/licenses/by-nc-sa/4.0/','http://www.w3.org/1999/xhtml','https://edf.xmu.edu.cn/info/1033/11831.htm'])
const notices=['LicenseRef-Xiaolv-Community-1.0','@xujiakang26-stack','CC BY-NC-SA 4.0','OpenStreetMap contributors','ODbL 1.0',osm,odbl]
for(const pkg of ['three','lucide'])notices.push((await readFile('node_modules/'+pkg+'/LICENSE','utf8')).trim())
function licenses(s){s=s.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');check(notices.every(n=>s.includes(n)),'Three.js、Lucide 或地图署名与许可证不完整')}
// Minified source escapes Chinese text and some punctuation.
const unescapeJS=s=>s.replace(/\\(?:u([0-9a-f]{4})|x([0-9a-f]{2}))/ig,(_,a,b)=>String.fromCharCode(parseInt(a||b,16)))
function inspect(s,site=false){
  const text=unescapeJS(s)
  check(!/\b(?:rideQA|__DEV__|debugger|sourceMappingURL|campus-shots|hero-shots|indoor-shots)\b|外拍机位|模型校正|纠错图|data-a=["'](?:atlas|report|unmark)["']/.test(text),'发现开发入口、调试信息或外拍清单')
  check(!/\/Users\/|\/home\/|[A-Za-z]:[\\/]Users[\\/]|file:\/\/|localhost|127\.0\.0\.1|BEGIN [A-Z ]*PRIVATE KEY/.test(text),'发现本机路径、回环地址或私钥标记')
  check(!/\b(?:geolocation|getCurrentPosition|watchPosition|sendBeacon|getUserMedia|getDisplayMedia|WebSocket|EventSource|RTCPeerConnection|serviceWorker|indexedDB|GoogleAnalyticsObject|gtag)\b|\b(?:fetch|import)\s*\(|document\.cookie/.test(text),'发现需复核的联网、设备访问、定位或跟踪接口')
  check((text.match(/\bXMLHttpRequest\b/g)||[]).length===(site?1:0),'出现意外的 XHR 请求入口')
  for(const [url] of text.matchAll(/https?:\/\/[^\s"'<>]+/ig))check(allowedLinks.has(url),'发现未登记网址')
  check(!/\b(?:src|href)\s*=\s*["']\/|<base\b|@(?:import|font-face)\b|\burl\s*\(/i.test(text),'发现绝对资源路径、动态样式或未检查的字体')
}
function page(html){
  licenses(html)
  check(html.includes('<title>小绿漫游嘉庚 2.0')&&html.includes('非官方')&&html.includes('name="description"')&&html.includes('property="og:title"'),'缺少版本、标题、页面描述或非官方说明')
  check(html.includes('webgl2')&&html.includes('重新载入')&&html.includes('viewport-fit=cover'),'缺少 WebGL 2 检查、重试按钮或安全区域配置')
  check(!/ICON_URL|\/\*(?:GAME|STYLE)\*\/|<!--LICENSE-->|<script\s+src\b/i.test(html),'发现未替换占位符或额外脚本引用')
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
  check(scripts.length===1,'应有且仅有一个内联启动脚本')
  new Script(scripts[0][1])
  return scripts[0][1]
}
const offline=(await artifact(options.portable)).toString()
const inline=page(offline)
inspect(offline)
const urls=[...offline.matchAll(/data:image\/jpeg;base64,[\w+/=]+/g)].map(m=>m[0])
check(urls.length===images.length&&images.every(i=>urls.includes(i)),'发现非实机清单中的图片或缺少纪念册图片')
check((offline.match(/data:[a-z]+\/[a-z+]+[,;]/gi)||[]).length===images.length+2,'发现预期之外的内嵌素材')
const embeddedIcon='data:image/svg+xml,'+encodeURIComponent(icon)
check(offline.includes('rel="icon" href="'+embeddedIcon+'"')&&offline.includes('<img src="'+embeddedIcon+'"'),'离线图标未内嵌')
check(inline.includes(osm)&&unescapeJS(inline).includes('非官方校园创作')&&inline.includes('campus-ODbL.json'),'缺少玩家可见的署名、非官方说明或地图导出')
let preview
if(options['offline-only']){
  check(!options.zip,'离线单页检查不能同时验证网站 ZIP')
}else{
  const dir=options.dist
  check((await lstat(dir)).isDirectory(),'部署目录不能是符号链接')
  const names=(await readdir(dir)).sort()
  const bundle=names.find(name=>/^campus-[a-f0-9]{12}\.js$/.test(name))
  check(bundle&&JSON.stringify(names)===JSON.stringify([bundle,'index.html','LICENSES.txt','icon.svg','share.jpg'].sort()),'部署目录有缺项、多余文件、旧哈希包或隐藏项')
  const files={}
  for(const name of names)files[name]=await artifact(join(dir,name))
  const html=files['index.html'].toString(),code=files[bundle].toString()
  const loader=page(html)
  const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
  const digest=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
  check(policy?.includes("script-src "+digest(loader)+" "+digest(code)+";")&&policy.includes("connect-src 'self'")&&!/\son\w+\s*=/i.test(html.replace(/<script>[\s\S]*?<\/script>/g,'')),'脚本摘要或同源策略异常')
  licenses(files['LICENSES.txt'].toString())
  check(files['icon.svg'].toString()===icon&&files['share.jpg'].equals(await readFile('art/share.jpg')),'发行美术与来源不一致')
  jpeg(files['share.jpg'],1200,630)
  // This known bad capture has the title but an empty WebGL canvas. Other captures still require visual review.
  check(sha(files['share.jpg'])!=='b1c93da04536629f8307a0fe72e27fe72677b15622863afad995b55502850fe7','分享图为已知空场景版本，请重新截图并目检')
  check(bundle==='campus-'+sha(files[bundle]).slice(0,12)+'.js','脚本文件名与 SHA-256 摘要不匹配')
  check(inline.includes(code.replace(/<\/script/gi,'<\\/script')),'网站与离线游戏脚本不一致')
  new Script(code)
  preview=html.match(/property="og:image" content="([^"]+)"/)?.[1]
  if(preview!=='./share.jpg'){
    check(/^https:\/\//.test(preview),'分享图地址应为 ./share.jpg 或 HTTPS 网址')
    const u=new URL(preview)
    check(!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.endsWith('/share.jpg'),'分享图 URL 不合规')
  }
  check(html.includes('property="og:image:width" content="1200"')&&html.includes('property="og:image:height" content="630"'),'分享图尺寸元信息错误')
  inspect(html.replace('content="'+preview+'"','content=""'),true)
  const paths=[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m=>m[1])
  const requests=[...loader.matchAll(/\.open\(\s*['"]GET['"]\s*,\s*['"]([^'"]+)['"]\s*\)/g)]
  check(paths.length===2&&requests.length===1,'站点图标或脚本引用数量错误')
  const refs=[[paths[0],'icon.svg'],[paths[1],'icon.svg'],[requests[0][1],bundle]]
  if(preview==='./share.jpg')refs.push([preview,'share.jpg'])
  for(const base of ['https://example.invalid/','https://example.invalid/game/rc/']){
    for(const [path,name] of refs)check(new URL(path,base).href===base+name,'根目录或子路径资源解析失败')
  }
  if(options.zip){
    await artifact(options.zip)
    // Never extract files. Compare names, size and SHA-256 against the website.
    const zipCheck=`
import hashlib,json,stat,sys,zipfile
expected=json.load(sys.stdin)
with zipfile.ZipFile(sys.argv[1]) as z:
    if sorted(z.namelist())!=sorted(expected) or z.comment:
        raise ValueError('ZIP 不是纯净的网站根目录')
    for info in z.infolist():
        entry=expected[info.filename]
        if info.file_size!=entry['bytes'] or stat.S_ISLNK(info.external_attr>>16) or info.comment:
            raise ValueError('ZIP 文件属性不正确')
        if hashlib.sha256(z.read(info)).hexdigest()!=entry['sha256']:
            raise ValueError('ZIP 与部署目录内容不符')
`
    const input=JSON.stringify(Object.fromEntries(names.map(n=>[n,manifest[join(dir,n)]])))
    execFileSync(process.env.PYTHON||'python3',['-I','-c',zipCheck,options.zip],{input})
  }
}
console.log(JSON.stringify({ok:true,thumbnails:images.length,preview:preview&&(preview==='./share.jpg'?'relative':'https'),manifest},null,2))
