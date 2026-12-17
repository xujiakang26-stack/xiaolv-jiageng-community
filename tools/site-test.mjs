import {chromeLaunch} from './chrome-launch.mjs'
// Black-box release checks with no rideQA. Also checks retry and unsupported-WebGL states.
import {chromium} from 'playwright-core'
import {mkdir,writeFile,stat,readFile} from 'node:fs/promises'
import {serve} from './serve-dist.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out=process.env.EVIDENCE||'tmp/site-'+Date.now()
await mkdir(out,{recursive:true})
const {url,server}=await serve()
const b=await chromium.launch(chromeLaunch)
const errors=[],log=[],saves=[],record=(scenario,data)=>{console.log(scenario,data);log.push({scenario,data})}
const offline=pathToFileURL(process.env.OFFLINE||'output/小绿漫游嘉庚-2.0-RC5.html').href
try{
 const p=await b.newPage({viewport:{width:1280,height:800},acceptDownloads:true})
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))errors.push(m.text().slice(-450))})
 p.on('request',r=>{if(![url,'data:','blob:',offline].some(v=>r.url().startsWith(v)))errors.push('external request '+r.url().slice(0,100))})
 const click=s=>p.locator(s).first().click(),key=k=>p.keyboard.press(k)
 const snap=async name=>{await p.waitForTimeout(360);await p.screenshot({path:out+'/'+name+'.jpg',quality:93})}
 const ready=async()=>{await p.waitForSelector('body.ready',{timeout:60000});assert(!await p.evaluate(()=>window.rideQA||document.querySelector('#surveyBtn')))}
 const getSave=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('jiageng-ride-v2')))
 const download=async(s,id)=>{
   const future=p.waitForEvent('download');await click(s);const d=await future,path=out+'/'+id+'.'+d.suggestedFilename().split('.').pop()
   await d.saveAs(path)
   const n=(await stat(path)).size
   if(id==='backup'){
     const backup=JSON.parse(await readFile(path,'utf8'))
     assert(backup.app==='xujc-ride'&&backup.version===2&&backup.quality===0&&backup.prefs.gender==='girl'&&backup.prefs.weather===2&&[1,12].every(i=>backup.prefs.stamps.includes(i)))
   }else assert(n>400)
   saves.push({name:id,bytes:n});return path
 }
 const load=async(key,path)=>{
   await p.goto(path);await ready()
   record(key,await p.evaluate(()=>({ready:Math.round(performance.getEntriesByName('campus-ready')[0].startTime),title:document.title})))
 }
 await load('offline',offline)
 await click('#home [data-a=start]');await key('q');await p.waitForSelector('body.walking')
 await load('root',url+'?qa=1&survey=A01')
 await snap('home')
 for(let i=1;i<=3;i++){await click('[data-a=nextVista]');await snap('vista'+i)}
 await click('#home [data-a=start]');await key('t')
 await p.keyboard.down('w');await p.waitForTimeout(1200);await p.keyboard.up('w')
 assert(Number(await p.innerText('#kmh'))>0);await snap('moving')
 await key('q');await p.waitForSelector('body.walking');await key('q')
 await key('c');await click('[data-gender=girl]');await click('[data-look="2"]');await key('Escape')
 await key('m');await click('[data-stop="12"]');await click('.dest [data-room="12"]');await p.waitForSelector('.indoors');await snap('inside');await key('q')
 await key('h');await click('[data-quality="0"]');await click('[data-time="1"]');await click('[data-cloud="2"]')
 await click('[data-a=master]');await download('[data-a=backup]','backup')
 await key('Escape');await p.reload();await ready()
 assert.equal((await getSave()).gender,'girl');assert.equal((await getSave()).weather,2)
 assert.equal(await p.evaluate(()=>localStorage.getItem('ride-quality')),'0')
 await click('#home [data-a=book]');await snap('album');await download('[data-a=album]','album')
 await key('Escape')
 await load('subpath',url+'campus/')
 await click('#home [data-a=light]');await click('[data-a=pace]');await click('[data-a=lightAuto]')
 await click('#reelPause');await download('[data-a=print]','gate')
 await click('[data-a=skip]');await key('d');await p.waitForSelector('body:not(.inReel) #tBody')
 await click('#tAuto');await click('#tBody');await click('[data-a=leaveTour]')
 await key('p');await click('[data-a=grid]');await click('[data-a=model]');await click('[data-a=format]');await click('[data-a=adjust]')
 await click('[data-time="1"]');await click('[data-cloud="0"]');await click('[data-grade="1"]')
 for(const [id,x] of [['focal',35],['rise',1],['blur',3],['ev',-.3]]){
   await p.locator('[data-slider='+id+']').evaluate((e,x)=>{e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}))},x)
 }
 await snap('camera');await click('[data-a=clean]');await snap('clean');await p.mouse.click(520,378)
 await download('[data-a=capture]','postcard');await key('Escape')
 await key('o');await p.waitForSelector('body.recording')
 await p.keyboard.down('w');await p.waitForTimeout(1800);await p.keyboard.up('w')
 await click('#stopFilm');await p.waitForSelector('#panel.replay video')
 await p.waitForFunction(()=>document.querySelector('video')?.readyState>0)
 const video=await p.evaluate(()=>{const v=document.querySelector('video');return [v.videoWidth,v.videoHeight]})
 assert(video[0]>0);record('recording',video);await download('a[download]','ride')
 await key('Escape')
 await p.route('**/campus-*.js',route=>route.abort(),{times:1})
 await p.goto(url);await p.waitForSelector('#boot button:visible');record('retry',await p.innerText('#boot span'))
 await p.click('#boot button');await ready()
 await p.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:null}))
 await p.goto(url);await p.waitForSelector('#boot button:visible')
 assert((await p.innerText('#boot span')).includes('WebGL 2'));record('unsupported',await p.innerText('#boot span'))
 assert.deepEqual(errors,[])
 console.log('PASS site',saves)
}finally{
 await writeFile(out+'/site.json',JSON.stringify({log,saves,errors},null,2))
 server.close();await b.close()
}
