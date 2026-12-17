import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function run({page,test,snap}){
 const click=s=>page.locator(s).first().click({timeout:4800})
 const key=k=>page.keyboard.press(k)
 const wait=s=>page.waitForSelector(s,{timeout:6000})
 const download=async (s,label)=>{
   const ready=page.waitForEvent('download',{timeout:4500})
   await click(s)
   const doc=await ready,bytes=await readFile(await doc.path())
   assert(bytes.length>40000&&doc.suggestedFilename().includes(label))
   console.log(doc.suggestedFilename(),bytes.length)
 }
 await snap('light-start')
 await key('n');await wait('.lightMenu')
 await snap('light-menu')
 assert.equal(await page.locator('.lightGrid button:disabled').count(),16)
 await click('[data-a=pace]')
 assert.equal(await test(()=>rideQA.game.tour.pace),1.5)
 await click('[data-a=pace]')
 assert.equal(await test(()=>rideQA.game.tour.pace),2)
 await click('[data-a=score]')
 await click('[data-a=lightAuto]')
 await wait('.inReel')
 await click('#reelPause')
 assert(await test(()=>rideQA.game.tour.hold))
 await snap('light-intro')
 await download('[data-a=print]','中门')
 await key('Escape')
 await wait('body:not(.inReel) #tBody')
 await key('w')
 await page.waitForFunction(()=>rideQA.game.wayfinding.mesh.visible)
 await snap('light-rider')
 await click('#watchHere')
 await wait('.inReel')
 await key('ArrowRight')
 await wait('body:not(.inReel) #tBody')
 assert(await test(()=>!rideQA.game.tour.auto))
 const original=await test(()=>{const p=rideQA.game.sim.state;return [p.x,p.z,p.yaw]})
 await key('m');await click('[data-stop="12"]');await click('.dest [data-room="12"]')
 await wait('.indoors');await key('r')
 assert(await test(()=>rideQA.game.tour.active))
 await key('q');await wait('body:not(.indoors) #tBody')
 assert.deepEqual(await test(()=>{const p=rideQA.game.sim.state;return [p.x,p.z,p.yaw]}),original)
 await click('#tAuto')
 assert(await test(()=>rideQA.game.tour.auto))
 // Advance the game simulation without waiting ten minutes. Each camera
 // still runs through the normal draw loop in the WebGL scene.
 for(let i=1;i<16;i++){
   const data=await page.evaluate(i=>{
     const {game,draw}=rideQA,t=game.tour
     for(let k=0;k<12000&&t.passed<i+1;k++)t.advance(1/60)
     if(t.shot?.index!==i)throw Error('Missing arrival '+i+' at '+t.d)
     t.hold=true;t.shot.t+=1.3;draw(.08);draw(.08)
     return [t.passed,t.shot.index,game.camera.position.toArray(),game.rider.root.visible,game.life.root.visible,game.renderer.getContext().getError()]
   },i)
   assert.equal(data[0],i+1)
   assert(!data[3]&&!data[4]&&!data[5])
   await snap('light-scene-'+i)
   if([2,3,12].includes(i)){
     await test(()=>{const {game,draw}=rideQA;game.tour.shot.t=game.tour.shot.end-1.2;draw(.04)})
     await snap('light-insert-'+i)
   }
   if(i===4){
     await click('[data-a=skip]')
     await wait('#interact.visible')
     assert(await test(()=>rideQA.game.tour.waiting>0))
     await click('#interact');await wait('.indoors')
     assert(await test(()=>rideQA.game.room.id==='library'))
     await snap('light-room')
     await key('q')
     await wait('body:not(.indoors) #tBody')
     assert(await test(()=>rideQA.game.tour.auto))
   }else {
     if(i===14)await download('[data-a=print]','水上音乐广场')
     await click('[data-a=skip]')
   }
 }
 await wait('#panel.arrival')
 await snap('light-arrived')
 await download('[data-a=souvenir]','十六站')
 await key('Escape')
 await page.reload();await page.waitForFunction(()=>!!window.rideQA)
 assert(await test(()=>rideQA.game.tour.unlocked===16&&rideQA.game.tour.photos===16385))
 for(const [width,height] of [[390,844],[844,390]]){
   await page.setViewportSize({width,height})
   await snap('light-'+width+'-free')
   await click('#tools .packBtn');await click('#panel.pocket [data-a="light"]')
   await snap('light-'+width+'-menu')
   await click('[data-a=jump13]')
   await wait('.inReel');await click('#reelPause')
   assert(await test(()=>rideQA.game.tour.shot.index===13))
   await snap('light-'+width+'-shot')
   await click('[data-a=skip]')
   await snap('light-'+width+'-ride')
   await click('#tBody');await click('[data-a=leaveTour]')
   await click('#tools .packBtn');await click('#panel.pocket [data-a="light"]');await click('[data-a=lightManual]')
   await wait('#watchHere')
   await snap('light-'+width+'-manual')
   await click('#tBody');await click('[data-a=leaveTour]')
 }
 console.log('PASS cinema UI, 16 shots, photo prints, library, persistence, station selection, manual and automatic modes')
}
