import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
export async function run({page,test,snap}){
 const btn=selector=>page.locator(selector).first().click({timeout:5000})
 const key=k=>page.keyboard.press(k)
 await mkdir('tmp/cut',{recursive:true})
 await writeFile('tmp/cut/current-blocks.json',await page.evaluate(()=>JSON.stringify(rideQA.colliders)))
 await snap('g-start')
 await key('b')
 await btn('#tStart');await snap('g-menu')
 await btn('[data-a=again]')
 await page.waitForSelector('.onRoute')
 await btn('#tAuto')
 assert(await test(()=>rideQA.game.tour.hold))
 await btn('#tAuto')
 await key('a')
 await page.waitForFunction(()=>window.rideQA.game.wayfinding.mesh.visible)
 assert(await test(()=>!rideQA.game.tour.auto))
 await key('p')
 await page.waitForFunction(()=>!window.rideQA.game.wayfinding.mesh.visible)
 await key('Escape')
 await btn('#tAuto')
 const result=await test(()=>{
   const {game}=rideQA,t=game.tour,s=game.sim.state
   const checkpoints=[],list=[]
   for(let i=0;i<12000;i++){
     if(!t.active||!t.auto)break
     if(i%10===0)list.push([s.x,s.z])
     t.advance(1/60)
     if(t.passed>checkpoints.length)checkpoints.push([t.passed,Math.round(t.d),i/60])
   }
   return {length:t.d,end:t.done,passed:checkpoints,last:[s.x,s.z],blocked:list.filter(([x,z])=>game.sim.blocked(x,z))}
 })
 console.log('seven-stop route',result)
 assert(result.end&&result.passed.length===7&&!result.blocked.length)
 await page.waitForSelector('#panel.arrival',{timeout:6000})
 await snap('g-end')
 const shot=page.waitForEvent('download',{timeout:9000})
 await btn('[data-a=souvenir]')
 const jpeg=await shot
 assert((await readFile(await jpeg.path())).length>35000)
 await key('Escape')
 for(const size of [{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(size)
   await btn('#tools .packBtn');await btn('#panel.pocket [data-a=journey]');await snap('g-'+size.width+'-menu')
   await btn('[data-a=manual]');await page.waitForTimeout(320);await snap('g-'+size.width+'-active')
   await btn('#tBody');await btn('[data-a=leaveTour]')
   await snap('g-'+size.width+'-free')
 }
 await page.setViewportSize({width:1280,height:720})
 await key('g');await btn('[data-a=again]')
 await test(()=>{const {game}=rideQA;for(let i=0;i<9600&&game.tour.passed<6&&game.tour.auto;i++)game.tour.advance(1/60)})
 assert(await test(()=>rideQA.game.tour.waiting>0))
 await key('e');assert(await test(()=>rideQA.game.room?.id==='library'))
 await key('q')
 await key('o')
 await page.waitForSelector('.recording')
 await page.waitForTimeout(900)
 await test(()=>{const {game}=rideQA;for(let i=0;i<2200;i++)game.tour.advance(1/60)})
 assert(await test(()=>rideQA.game.tour.done))
 await page.waitForSelector('#panel.replay video',{timeout:8000})
 await key('Escape')
 await page.waitForSelector('#panel.arrival',{timeout:6000})
 await key('Escape')
 await key('b')
 console.log('PASS seven stops, pause, steering takeover, return from library, souvenir, responsive layout')
}
