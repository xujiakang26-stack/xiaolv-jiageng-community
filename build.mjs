import {dirname} from 'node:path'
import {readFile,writeFile,mkdir,copyFile,readdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
const text=path=>readFile(path,'utf8')
const web=process.argv.includes('--release')
const release=web||process.argv.includes('--portable')
const plugins=release?[{name:'tree-clearances',setup(ctx){
 ctx.onLoad({filter:/[/\\]src[/\\]atlas\.js$/},()=>({loader:'js',contents:'export const atlas = undefined'}))
 ctx.onLoad({filter:/campus-shots\.json$/},async({path})=>({loader:'json',contents:JSON.stringify(JSON.parse(await text(path)).map(({x,z})=>({x,z})))}))
}}]:[]
const js=await build({entryPoints:['src/game.js'],bundle:true,plugins,minify:true,write:false,target:['safari16','chrome110'],legalComments:'inline',define:{__DEV__:String(!release)}})
const css=(await Promise.all(['style',...release?[]:['atlas'],'trail','edition','guide','driveKeys','pocket'].map(x=>text('src/'+x+'.css')))).join('\n')
// The same notices travel with both distributions and are readable offline.
const parts=await Promise.all(['LICENSE','ASSET_LICENSE.md','THIRD_PARTY_NOTICES.md','CONTRIBUTORS.md'].map(text))
const license=[...parts,'Three.js\n'+await text('node_modules/three/LICENSE'),'Lucide / Feather\n'+await text('node_modules/lucide/LICENSE')].join('\n')
const escaped=license.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
if(process.argv.includes('--notices'))await writeFile('LICENSES.txt',license)
const code=js.outputFiles[0].text
const template=(await text('src/page.html')).replace('/*STYLE*/',()=>css).replace('<!--LICENSE-->',()=>'<template id="gameNotices">'+escaped+'</template>')
const icon='data:image/svg+xml,'+encodeURIComponent(await text('art/icon.svg'))
const local=template.replaceAll('ICON_URL',icon).replace('/*GAME*/',()=>code.replace(/<\/script/gi,'<\\/script'))
const name=process.env.SHOT_PAGE||(release?'output/小绿漫游嘉庚-2.0-RC5.html':'index.html')
await mkdir(dirname(name),{recursive:true})
await writeFile(name,local)
if(process.argv.includes('--play')){
 await mkdir('play',{recursive:true})
 await writeFile('play/小绿漫游嘉庚.html',local)
}
console.log(name,Math.round(Buffer.byteLength(local)/1024),'KiB')
if(web){
 const dir=process.env.DIST||'dist'
 await mkdir(dir,{recursive:true})
 const hash=createHash('sha256').update(code).digest('hex').slice(0,12)
 const file='campus-'+hash+'.js'
 const base=process.env.SITE_URL?new URL(process.env.SITE_URL):null
 if(base&&(base.protocol!=='https:'||base.search||base.hash||base.username||base.password))throw Error('Use a clean HTTPS site URL')
 if(base&&!base.pathname.endsWith('/'))base.pathname+='/'
 const current=await readdir(dir)
 if(current.some(f=>!['index.html','share.jpg','icon.svg','LICENSES.txt',file].includes(f))){
   throw Error('Use a clean staging directory with DIST=...')
 }
 const loader=`
 var x=new XMLHttpRequest()
 x.open('GET','./${file}')
 x.timeout=60000
 x.onprogress=function(e){var n=Math.min(.99,e.loaded/${Buffer.byteLength(code)});campusLoad(4+48*n,'载入校园 · '+Math.round(n*100)+'%')}
 x.onerror=x.onabort=x.ontimeout=function(){fail('未能载入校园，请检查网络后重试。')}
 x.onload=function(){
   if(x.status!==200){x.onerror();return}
   campusLoad(54,'正在铺设校道…')
   requestAnimationFrame(function(){setTimeout(function(){
     var tag=document.createElement('script')
     tag.textContent=x.responseText;document.body.appendChild(tag)
     if(!document.body.classList.contains('ready')&&meter.value===54)fail('无法启动，请使用新版浏览器，或检查站点脚本配置。')
   },0)})
 }
 x.send()`
 const html=template.replaceAll('ICON_URL','./icon.svg').replace('/*GAME*/',()=>loader).replace('<!--SOCIAL-->','<meta property="og:image" content="'+(base?new URL('share.jpg',base).href:'./share.jpg')+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">')
 // Pin the two executable sources. The package needs no third-party scripts, unsafe-eval or inline event handlers.
 const digest=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
 const policy=["default-src 'none'","base-uri 'none'","form-action 'none'","object-src 'none'",
    "script-src "+digest(html.match(/<script>([\s\S]*?)<\/script>/)[1])+' '+digest(code),
    "connect-src 'self'","img-src 'self' data: blob:","media-src blob:","style-src 'unsafe-inline'"].join('; ')
 const site=html.replace('<meta name="referrer"',()=>'<meta http-equiv="Content-Security-Policy" content="'+policy+'">\n<meta name="referrer"')
 await Promise.all([writeFile(dir+'/index.html',site),writeFile(dir+'/'+file,code),copyFile('art/icon.svg',dir+'/icon.svg'),copyFile('art/share.jpg',dir+'/share.jpg'),writeFile(dir+'/LICENSES.txt',license)])
 console.log('website',dir,file)
}
