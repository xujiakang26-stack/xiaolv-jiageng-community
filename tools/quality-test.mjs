import assert from 'node:assert/strict'
export async function run({page,test}){
 const key=k=>page.keyboard.press(k)
 const choose=n=>page.locator('[data-quality="'+n+'"]').click()
 const dimensions=()=>test(()=>{
   const {game,budget}=rideQA
   const {width,height}=game.renderer.domElement
   return {width,height,level:budget.level,tier:game.quality}
 })
 const start=await dimensions()
 assert.equal(start.tier,1)
 assert(start.width*start.height<=1320000&&start.width>=1300)
 await key('h')
 await choose(0)
 const low=await dimensions()
 assert(low.width<start.width&&low.tier===0)
 await page.reload()
 await page.waitForFunction(()=>!!window.rideQA)
 assert.equal((await dimensions()).tier,0)
 await key('h')
 await choose(2)
 assert.equal((await dimensions()).width,2732)
 await choose(1)
 await key('Escape')
 const result=await test(()=>{
   const {budget,game,draw}=rideQA
   game.manual=true
   budget.reset(1)
   const rb=game.renderer.domElement
   // The one-off stall shouldn't trigger a resolution change.
   budget.sample(.45,true)
   const initial=rb.width
   for(let i=0;i<185;i++)budget.sample(1/30,true)
   const capped=rb.width
   budget.sample(0,false)
   for(let i=0;i<96;i++)budget.sample(.04,true)
   const stressed=rb.width
   for(let i=0;i<100;i++)budget.sample(.06,false)
   const held=rb.width
   draw(.016)
   const shot=game.renderShot(16/9)
   const restored=rb.width
   for(let i=0;i<700;i++)budget.sample(1/60,true)
   const recovering=rb.width
   for(let i=0;i<700;i++)budget.sample(1/60,true)
   const recovered=rb.width
   draw(.016)
   game.manual=false
   return {initial,capped,stressed,held,shot:[shot.width,shot.height],restored,recovering,recovered,err:game.renderer.getContext().getError()}
 })
 assert.equal(result.capped,result.initial)
 assert(result.initial===start.width&&result.stressed<result.initial)
 assert.equal(result.stressed,result.held)
 assert.equal(result.held,result.restored)
 assert(result.recovering>result.stressed&&result.recovering<result.initial)
 assert.equal(result.recovered,result.initial)
 assert.deepEqual(result.shot,[3200,1800])
 assert.equal(result.err,0)
 await page.locator('#lightStart').click()
 await page.waitForTimeout(350)
 const idle=await test(()=>rideQA.game.renderer.info.render.frame)
 await page.waitForTimeout(1050)
 const redraws=await test(()=>rideQA.game.renderer.info.render.frame)-idle
 assert(redraws<=7,'Menu still renders at game speed')
 await page.locator('[data-a=lightAuto]').click()
 await page.locator('#reelPause').click()
 const ready=page.waitForEvent('download',{timeout:9000})
 await key('Enter')
 const photo=await ready
 assert(photo.suggestedFilename().includes('中门'))
 assert.equal((await dimensions()).width,start.width)
 await key('Escape')
 await page.keyboard.down('w');await page.waitForTimeout(300);await page.keyboard.up('w')
 assert(await test(()=>rideQA.game.sim.state.speed>0))
 console.log('PASS adaptive resolution, saved quality, capture and live buffer restore, paused menu, input',result,{redraws})
}
