import {chromeLaunch} from './chrome-launch.mjs'
// Exercise the two drive pads in a local development build with real CDP touch events.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
const out=process.env.DRIVE_OUT||'tmp/drive-'+Date.now()
await mkdir(out,{recursive:true})
const browser=await chromium.launch(chromeLaunch)
const result={errors:[],views:[],gestures:[]}
try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 const cdp=await p.context().newCDPSession(p)
 p.on('pageerror',e=>result.errors.push(e.message))
 await p.goto(pathToFileURL(process.env.SHOT_PAGE||'index.html').href+'?qa=1')
 const ready=()=>p.waitForFunction(()=>window.rideQA&&document.body.classList.contains('ready'))
 await ready()
 const snap=name=>p.screenshot({path:out+'/'+name+'.jpg',quality:90})
 const sample=async name=>{
   const d=await p.evaluate(()=>{
     const {sim,orbit}=window.rideQA.game
     const {speed,steer,brake,yaw,boost,walking,cruise}=sim.state
     return {stick:{...sim.stick},speed,steer,brake,yaw,boost,walking,cruise,orbit,held:Array.from(sim.held).sort(),ui:[...document.querySelectorAll('#mobile .pressed')].map(x=>x.dataset.hold).sort()}
   })
   result.gestures.push({name,...d})
   return d
 }
 const controls=async(name,width,height)=>{
   const insets=width===844?{left:47,right:47,bottom:21}:width===390?{top:47,bottom:34}:{}
   await p.setViewportSize({width,height})
   await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets})
   await p.waitForTimeout(250)
   const row=await p.evaluate(()=>{
     const boxes={},misses=[]
     for(const el of document.querySelectorAll('#hud button,#walkStick,#minimap a')){
       const {x,y,width:w,height:h}=el.getBoundingClientRect()
       if(!w||!h||getComputedStyle(el).visibility!=='visible')continue
       const id=el.id||el.dataset.hold||el.dataset.a||el.tagName
       boxes[id]=[x,y,w,h]
       for(const [a,b] of [[.5,.5],[.22,.5],[.78,.5],[.5,.22],[.5,.78]])if(!el.contains(document.elementFromPoint(x+w*a,y+h*b)))misses.push(id)
     }
     const pedals=[...document.querySelectorAll('#mobile [data-hold]')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(el=>el.dataset.hold).sort()
     return {boxes,misses,pedals,walking:rideQA.game.sim.state.walking,mirror:document.querySelector('#mobile').classList.contains('mirror')}
   })
   result.views.push({name,width,height,...row})
   await snap(name+'-'+width+'x'+height)
   const {KeyW:w,KeyA:a,KeyD:d,Boost:b,Space:stop,walkStick:stick}=row.boxes
   if(row.walking){
     assert.deepEqual(row.pedals,[])
     assert(stick&&stick[0]+stick[2]/2<width/2&&stick[1]+stick[3]/2>height/2)
     assert(stick[2]>=44&&Math.abs(stick[2]-stick[3])<2)
     return
   }
   assert.deepEqual(row.pedals,['Boost','KeyA','KeyD','KeyW','Space'])
   assert(!stick)
   assert.equal(row.mirror,name==='pads',name+' throttle side')
   assert(b[1]<w[1]&&a[0]<d[0])
   assert(Math.abs(b[0]+b[2]/2-w[0]-w[2]/2)<6)
   assert.equal(w[0]>a[0],row.mirror)
   assert.equal(w[0]>stop[0],row.mirror)
   for(const key of [w,a,d,b,stop])assert(key[2]>=44&&key[3]>=44)

 }
 for(const [w,h] of [[320,568],[375,667],[390,844],[568,320],[667,375],[740,360],[812,375],[932,430],[1024,768],[844,390]])await controls('pads',w,h)
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const target=async (key,id)=>{
   const r=await p.locator('[data-hold='+key+']').boundingBox()
   return {x:r.x+r.width/2,y:r.y+r.height/2,id}
 }
 const drive=async side=>{
   const [w,fast,a,d,brake]=await Promise.all([['KeyW',1],['Boost',1],['KeyA',2],['KeyD',2],['Space',4]].map(v=>target(...v)))
   const look={x:429,y:206,id:3}
   const act=async(name,ms=270)=>{await p.waitForTimeout(ms);return sample(side+' '+name)}
   await send('Start',w);await send('Start',w,a)
   const go=await act('forward-left')
   assert.deepEqual(go.held,['KeyA','KeyW']);assert(go.speed>0&&go.steer<0)
   await send('Move',fast,d)
   await send('Start',fast,d,look)
   await send('Move',fast,d,{...look,x:371})
   const boost=await act('cross-slide and look')
   assert.deepEqual(boost.ui,['Boost','KeyD']);assert(boost.boost&&boost.speed>go.speed&&boost.steer>0&&Math.abs(boost.orbit-go.orbit)>.05)
   await snap(side+'-boost')
   await send('Start',fast,d,{...look,x:371},brake)
   const stop=await act('brake while boosting',670)
   assert(stop.brake&&!stop.boost&&stop.speed===0)
   assert(stop.held.includes('Space')&&!stop.held.includes('KeyS'))
   await send('Cancel')
   const reset=await act('cancel')
   assert.deepEqual(reset.ui,[]);assert.deepEqual(reset.held,[])
   await send('Start',w);await send('Start',w,brake)
   const priority=await act('hold both pedals from rest')
   assert(priority.brake&&priority.speed===0&&priority.held.includes('Space')&&!priority.held.includes('KeyS'))
   await send('End')
   await send('Start',w);assert((await act('move before braking')).speed>0)
   await send('Move',{...brake,id:w.id})
   const stopped=await act('slide to brake and hold',850)
   assert.equal(stopped.speed,0);assert.deepEqual(stopped.held,['Space'])
   await send('End');await send('Start',{...brake,id:w.id})
   const reverse=await act('press again for reverse')
   assert.deepEqual(reverse.held,['KeyS']);assert(reverse.speed<0)
   await send('Move',{...w,y:120,x:380})
   assert.deepEqual((await act('leave pad')).held,[])
   await send('End')
   await send('Start',w);await p.keyboard.down('w')
   await send('End')
   assert.deepEqual((await act('keep keyboard held')).held,['KeyW'])
   await p.keyboard.up('w')
   await p.tap('#tools .packBtn');await p.tap('#panel.pocket [data-a="cruise"]')
   assert((await act('cruise')).cruise)
   await send('Start',brake)
   assert(!(await act('brake cancels cruise')).cruise)
   await send('End')
   await send('Start',fast)
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   assert.deepEqual((await act('blur')).held,[])
   await send('End')
 }
 await drive('default')
 await p.tap('#tools .packBtn');await p.tap('#panel.pocket [data-a="help"]');await p.tap('[data-mirror="0"]')
 await p.reload();await ready()
 await controls('mirror',844,390)
 assert.equal(result.views.at(-1).mirror,false)
 await drive('mirror')
 await controls('mirror',390,844)
 await p.tap('#tools .packBtn');await p.tap('#panel.pocket [data-a="walk"]')
 await p.waitForSelector('body.walking')
 await controls('on-foot',390,844)
 const stickAt=async()=>{
   const r=await p.locator('#walkStick').boundingBox()
   return (x=0,y=0)=>({x:r.x+r.width*(1+x)/2,y:r.y+r.height*(1-y)/2,id:1})
 }
 const stick=await stickAt(),cam={x:287,y:382,id:2}
 const clearStick=s=>{
   assert(!s.stick.active&&s.stick.x===0&&s.stick.y===0)
   assert.deepEqual(s.held,[]);assert.deepEqual(s.ui,[])
 }
 for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1]]){
   await send('Start',stick());await send('Move',stick(x,y))
   await p.waitForFunction(()=>rideQA.game.sim.stick.active&&Math.hypot(rideQA.game.sim.stick.x,rideQA.game.sim.stick.y)>.8,null,{timeout:1600})
   const s=await sample('walk '+x+','+y)
   assert(s.stick.active&&x*s.stick.x+y*s.stick.y>.8)
   assert(Math.abs(x*s.stick.y-y*s.stick.x)<.08)
   await send('End');clearStick(await sample('lift'))
 }
 await send('Start',stick());await send('Move',stick(0,.35));await p.waitForTimeout(370)
 const slow=await sample('walk slowly')
 assert(slow.speed>0&&slow.speed<2.8)
 await p.evaluate(()=>{
   window.sprintSample={t:performance.now(),frames:[],maxGap:0}
   const snapshot=now=>{
     const r=window.sprintSample,s=rideQA.game.sim.state
     const d=performance.now()-r.t
     r.frames.push([Math.round(d),Math.round(100*s.speed)/100,s.boost])
     if(d<610)requestAnimationFrame(snapshot)
   }
   requestAnimationFrame(snapshot)
 })
 await send('Move',stick(0,1))
 await send('Start',stick(0,1),cam)
 await send('Move',stick(0,1),{...cam,x:cam.x-84})
 await p.waitForTimeout(515)
 const walk=await sample('run')
 result.sprintFrames=await p.evaluate(()=>window.sprintSample.frames)
 assert(walk.walking&&walk.speed>2.8&&walk.stick.active&&walk.stick.y>.8)
 assert(Math.abs(walk.orbit-slow.orbit)>.05)
 await snap('walk-and-look')
 await send('Cancel');clearStick(await sample('walk cancel'))
 await p.waitForFunction(()=>rideQA.game.sim.state.speed===0,null,{timeout:1800})
 assert.equal((await sample('walk stopped')).speed,0)
 await send('Start',stick());await send('Move',stick(0,1))
 await controls('rotate-walk',844,390)
 clearStick(await sample('walk rotate'))
 await send('End')
 await controls('return-walk',390,844)
 await p.tap('#tools .packBtn');await p.tap('#panel.pocket [data-a="walk"]')
 await send('Start',await target('KeyW',1))
 await controls('rotate',844,390)
 assert.deepEqual((await sample('rotate')).held,[])
 await send('End')
 assert.deepEqual(result.errors,[])
 for(const v of result.views)assert.deepEqual(v.misses,[],v.name+' '+v.width+': '+v.misses.join(','))
 result.pass=true
 console.log('PASS drive pads, both layouts, slide, brake, cruise, simultaneous gestures, keyboard, cancellation and walking',out)
}finally{
 await writeFile(out+'/drive.json',JSON.stringify(result,null,2))
 await browser.close()
}
