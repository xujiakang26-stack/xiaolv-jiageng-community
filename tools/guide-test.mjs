import {chromeLaunch} from './chrome-launch.mjs'
// Public controls in a throwaway browser. Works on the five-file web build.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {serve} from './serve-dist.mjs'
const path=process.env.EVIDENCE||'tmp/guide-'+Date.now()
await mkdir(path,{recursive:true})
const {url,server}=await serve()
const browser=await chromium.launch(chromeLaunch)
const r={errors:[],gardens:[],bounds:[],trip:[]}
try{
 const p=await browser.newPage({viewport:{width:1280,height:785},hasTouch:true})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>r.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')r.errors.push(m.text().slice(0,180))})
 p.on('request',v=>{if(![url,'data:','blob:'].some(a=>v.url().startsWith(a)))r.errors.push('offsite')})
 const tap=s=>p.locator(s).first().tap()
 const snap=async n=>{await p.waitForTimeout(310);await p.screenshot({path:path+'/'+n+'.jpg',quality:92})}
 const go=async()=>{await tap('#mapBtn');await p.waitForSelector('#guideTabs')}
 const mode=i=>tap('#guideTabs [data-mode="'+i+'"]')
 const press=k=>p.keyboard.press(k)
 const bounds=async()=>{
   const values=await p.evaluate(()=>{
     const a=document.querySelector('#panel article')
     const clipped=[...a.querySelectorAll('button:not(#guideList button),canvas,input')].filter(e=>{
       const b=e.getBoundingClientRect()
       if(!b.width)return false
       return !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))||b.x<-1||b.right>innerWidth+1||b.bottom>innerHeight+1
     }).map(e=>e.innerText||e.tagName)
     return {w:innerWidth,h:innerHeight,clipped,over:[a.scrollWidth-a.clientWidth,a.scrollHeight-a.clientHeight]}
   })
   r.bounds.push(values)
   assert.deepEqual(values.clipped,[])
   assert(values.over.every(v=>v<=2))
 }
 await p.goto(url+'campus/')
 await p.waitForSelector('body.ready')
 await tap('#home [data-a=start]')
 await go();await snap('all')
 r.total=await p.locator('#guideList [data-stop]').count()
 assert.equal(r.total,37)
 await mode(1);await snap('gardens')
 r.gardens=await p.locator('[data-stop] span').allInnerTexts()
 assert.equal(r.gardens.length,12)
 await p.fill('#findPlace','南安');await press('Enter')
 assert.equal(await p.locator('[data-stop]').count(),1)
 r.distance=await p.innerText('.tripEnd strong')
 assert.match(r.distance,/南安园区.*沿路约/)
 await snap('nanan')
 await tap('[data-a=navigate]')
 await p.waitForSelector('#bearing:visible')
 await p.keyboard.down('w');await p.waitForTimeout(850);await p.keyboard.up('w')
 await snap('onroad')
 assert.match(await p.innerText('#bearing'),/南安/)
 await go();await tap('[data-a=go]')
 await p.waitForFunction(()=>document.querySelector('#place b').textContent.includes('南安'))
 await snap('homegate')
 await go();await mode(2);await snap('sixteen')
 assert.equal(await p.locator('[data-leg]').count(),16)
 await tap('[data-leg="13"]')
 assert.match(await p.innerText('.tripEnd strong'),/月亮桥/)
 await snap('bridge')
 await mode(3);await snap('seven')
 assert.equal(await p.locator('[data-leg]').count(),7)
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(230)
   for(const v of [2,1,0,3]){
     await mode(v);await p.waitForTimeout(65);await bounds()
     if(v===2&&[390,844].includes(width))await snap('tour'+width)
     if(v===1&&[390,844].includes(width))await snap('residence'+width)
   }
 }
 await tap('[data-a=again]');await p.waitForSelector('#tBody:visible')
 r.trip.push(await p.innerText('#tBody'))
 await tap('#tBody');await tap('[data-a=leaveTour]')
 await tap('#tools .packBtn');await tap('#panel.pocket [data-a="light"]');await tap('[data-a=tourMap]')
 assert.equal(await p.locator('[data-leg]').count(),16)
 await tap('[data-a=lightAuto]');await p.waitForSelector('#reelPause')
 r.trip.push(await p.innerText('#reelTitle strong'))
 await tap('[data-a=skip]');await p.waitForSelector('#tBody:visible')
 await tap('#tBody');await tap('[data-a=leaveTour]')
 await go();await p.fill('#findPlace','没有的地点');await tap('[data-clear]')
 assert.equal(await p.locator('[data-stop]').count(),37)
 await tap('[data-zoom=plus]');await tap('[data-zoom=me]');await tap('[data-zoom=reset]')
 await tap('[data-a=close]');await p.waitForSelector('#mapBtn:visible')
 assert.deepEqual(r.errors,[])
 r.complete=true
 console.log('PASS guide',r.distance,r.gardens,r.trip,r.bounds.length)
}finally{await writeFile(path+'/guide.json',JSON.stringify(r,null,2));server.close();await browser.close()}
