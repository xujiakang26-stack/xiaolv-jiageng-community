// Compare repeatable stretches of the same route at real display cadence.
import {chromium} from 'playwright-core'
import {chromeLaunch} from './chrome-launch.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch(chromeLaunch)
const dpr=Number(process.env.DPR||2)
const errors=[]
try{
 const rows=[]
 for(const file of process.argv.slice(2).length?process.argv.slice(2):['index.html']){
   const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:dpr})
   page.on('pageerror',err=>errors.push(err.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
   // Hosted runners may compile the first WebGL frame in software. Wait
   // outside the timing loop and report the actual startup time separately.
   const hosted=process.env.GITHUB_ACTIONS==='true'
   const startupMs=hosted?240000:30000
   await page.goto(pathToFileURL(resolve(file))+'?qa=1',{timeout:startupMs})
   try{
     await page.waitForFunction(()=>window.rideQA!=null,undefined,{timeout:startupMs,polling:hosted?250:'raf'})
   }catch(e){
     if(errors.length)throw new Error(errors.join(' | '),{cause:e})
     throw e
   }
   const setup=await page.evaluate(q=>{
     const {game}=rideQA
     game.manual=true
     if(q!==null)game.resizeQuality(q)
     const gl=game.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
     return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',start:Math.round(performance.now()),width:gl.drawingBufferWidth,aa:gl.getContextAttributes().antialias}
   },process.env.QUALITY?+process.env.QUALITY:null)
   console.log(file,setup)
   // A fixed simulation step gives the same camera motion, even if a frame is slow.
   for(const [name,progress,shot] of [['中门镜头',0,true],['中门骑行',3,false],['嘉庚广场',102,false],['湖边骑行',917,false],['月亮桥',13,true],['栖霞湖',15,true]]){
     const row=await page.evaluate(async({progress,shot,count})=>{
       const {game,draw}=rideQA,t=game.tour,gl=game.renderer.getContext()
       t.start(true,'cinema')
       while(t.active&&(shot?t.shot?.index!==progress:t.d<progress))t.advance(1/60)
       if(!t.active)throw Error('Route benchmark missed stop')
       const frame=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
       const times=[],cpu=[],trigs=[],calls=[]
       let prev=await frame()
       for(let i=0;i<count+18;i++){
         const start=performance.now()
         draw(1/60)
         cpu.push(performance.now()-start)
         const info=game.renderer.info.render
         trigs.push(info.triangles);calls.push(info.calls)
         const now=await frame()
         times.push(now-prev);prev=now
       }
       const ms=times.slice(18),mean=a=>a.reduce((x,y)=>x+y,0)/a.length
       const pct=(a,p)=>Math.round([...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]*10)/10
       return {fps:+(1000/mean(ms)).toFixed(1),p95:pct(ms,.95),slow:ms.filter(n=>n>50).length,entryMax:pct(times.slice(0,18),1),max:pct(ms,1),draw:pct(cpu,.5),calls:Math.round(mean(calls)),tris:Math.round(mean(trigs)/1000)+'k',width:gl.drawingBufferWidth}
     },{progress,shot,count:Number(process.env.FRAMES||96)})
     rows.push({file,name,...row})
     console.log(name,JSON.stringify(row))
   }
   await page.close()
 }
 if(process.env.BENCH_OUT)await writeFile(process.env.BENCH_OUT,JSON.stringify(rows,null,2))
 if(errors.length)throw Error(errors.join(' | '))
}finally{
 await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000).unref())])
}
