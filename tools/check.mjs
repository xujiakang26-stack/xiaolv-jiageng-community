import {chromeLaunch} from './chrome-launch.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
mkdirSync(process.env.CAPTURE_DIR||'tmp',{recursive:true})
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch(chromeLaunch)
try{
const page=await browser.newPage({viewport:{width:1366,height:810},deviceScaleFactor:process.argv[2]==='quality-test'?2:1,hasTouch:process.argv[2]==='touch',isMobile:process.argv[2]==='touch'})
page.on('console',m=>{if(m.type()!=='log')console.log(m.type(),m.text().slice(0,300))})
const errors=[];page.on('pageerror',m=>errors.push(m.message))
await page.goto(pathToFileURL(resolve(process.env.SHOT_PAGE||'index.html'))+'?qa=1')
await page.waitForFunction(()=>!!window.rideQA,null,{timeout:15000})
const test=async (s)=>await page.evaluate(s)
const snap=async(name)=>{await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));await page.screenshot({path:(process.env.CAPTURE_DIR||'tmp')+'/jiageng-'+name+'.jpg',quality:91,timeout:30000})}
console.log(await test(()=>{const q=rideQA,s=q.game.sim;return [q.stats(),q.stops.map(p=>[p.name,s.blocked(p.x,p.z)])]}))
if(process.argv[2])await import('./'+process.argv[2]+'.mjs').then(m=>m.run({test,snap,page}))
else await snap('start')
console.log(await test(()=>rideQA.stats()))
if(errors.length)throw Error(errors.join(' | '))
} finally {
  // Chrome occasionally waits on the GPU process after all assertions have finished.
  await Promise.race([browser.close(),new Promise(resolve=>setTimeout(resolve,3000).unref())])
}
process.exit(process.exitCode||0)
