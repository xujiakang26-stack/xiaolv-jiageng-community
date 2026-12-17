import {chromeLaunch} from './chrome-launch.mjs'
// Check all residence arrivals through the same public UI players see.
import {chromium} from 'playwright-core'
import {serve} from './serve-dist.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=process.env.RESIDENCE_OUT||'tmp/residences-'+Date.now()
await mkdir(out,{recursive:true})
const {url,server}=await serve()
const log={errors:[],arrivals:[]}
let browser
try{
 browser=await chromium.launch(chromeLaunch)
 const p=await browser.newPage({viewport:{width:1000,height:600}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>log.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,160))})
 await p.goto(url+'campus/')
 await p.click('body.ready #home [data-a=start]')
 const gardens=['南安','南光','群贤','丰庭','若谷','芙蓉','映雪','囊萤','笃行','博学','勤业','凌云']
 for(const [i,name] of gardens.entries()){
   await p.keyboard.press('m')
   await p.click('#guideTabs [data-mode="1"]')
   await p.fill('#findPlace',name)
   assert.equal(await p.locator('#guideList [data-stop]').count(),1,name)
   assert.ok((await p.innerText('#guideList [data-stop]')).includes(name))
   if(i%2)await p.press('#findPlace','Enter')
   else await p.click('#guideList [data-stop]')
   const detail=await p.innerText('.tripEnd strong')
   assert.ok(detail.includes(name))
   await p.click('[data-a=go]')
   await p.waitForFunction(s=>document.querySelector('#place b').textContent.includes(s),name)
   await p.waitForTimeout(480)
   const place=await p.innerText('#place b')
   await p.screenshot({path:out+'/'+i+'.jpg',quality:89})
   log.arrivals.push({name,place,detail})
   console.log(i,place,detail)
 }
 assert.deepEqual(log.errors,[])
 log.complete=true
}finally{
 await writeFile(out+'/arrivals.json',JSON.stringify(log,null,2))
 await browser?.close()
 server.close()
}
