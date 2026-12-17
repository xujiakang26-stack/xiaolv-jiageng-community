// The PR check runs against a fresh build, never a committed executable.
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {chromeLaunch} from './chrome-launch.mjs'
import {serve} from './serve-dist.mjs'
import './audit-dist.mjs'

const text=f=>readFile(f,'utf8')
const notices=await text('LICENSES.txt')
const dir=process.env.DIST||'dist'
assert.equal(notices,await text(dir+'/LICENSES.txt'),'署名清单过期，请运行 npm run portable 更新')
for(const f of ['LICENSE','ASSET_LICENSE.md','THIRD_PARTY_NOTICES.md','CONTRIBUTORS.md'])
  assert(notices.includes(await text(f)),f+' missing from game')
assert.equal((await text('.github/CODEOWNERS')).split('\n').filter(x=>x&&!x.startsWith('#')).join('\n'),'* @xujiakang26-stack')
const flow=await text('.github/workflows/community.yml')
assert(flow.includes('name: community-check')&&flow.includes('contents: read')&&flow.includes('persist-credentials: false'))
assert(!/pull_request_target|write-all|self-hosted|secrets\.|id-token:|contents: write/.test(flow))
const data=JSON.parse(await text('data/campus.json'))
const html=pathToFileURL(resolve(process.env.OFFLINE||'output/小绿漫游嘉庚-2.0-RC5.html')).href
const {url,server}=await serve(dir)
let browser
try{
  browser=await chromium.launch(chromeLaunch)
  for(const [name,address,width,height,touch] of [['offline',html,1280,760,false],['touch',url+'campus/',844,390,true]]){
    const errors=[]
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,acceptDownloads:true})
    p.setDefaultTimeout(45000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(![touch?url:html,'data:','blob:'].some(s=>r.url().startsWith(s)))errors.push('unexpected request')})
    if(!touch)await p.context().setOffline(true)
    await p.goto(address)
    await p.waitForSelector('body.ready')
    assert(!await p.evaluate(()=>!!window.rideQA))
    const click=sel=>touch?p.locator(sel).tap():p.locator(sel).click()
    await click('#home [data-a=help]')
    await click('#community > summary')
    await click('#community details summary')
    const body=p.locator('#community pre')
    assert(await body.isVisible())
    assert.equal((await body.textContent()).trim(),notices.trim())
    assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'许可超出可视宽度')
    if(process.env.COMMUNITY_EVIDENCE){
      await mkdir(process.env.COMMUNITY_EVIDENCE,{recursive:true})
      await p.locator('#community > summary').evaluate(e=>e.scrollIntoView({block:'start'}))
      await p.screenshot({path:process.env.COMMUNITY_EVIDENCE+'/'+name+'.jpg',quality:85})
    }
    const downloading=p.waitForEvent('download')
    await click('#panel [data-a=osm]')
    const dl=await downloading
    assert.equal(dl.suggestedFilename(),'campus-ODbL.json')
    const {source,attribution,license,licenseUrl,...geo}=JSON.parse(await text(await dl.path()))
    // JSON.stringify serializes -0 as 0, e.g. the origin of the main building.
    assert.deepEqual(geo,JSON.parse(JSON.stringify(data)))
    assert.equal(source,'© OpenStreetMap contributors')
    assert.equal(license,'ODbL 1.0')
    assert.equal(attribution,'https://www.openstreetmap.org/copyright')
    assert.equal(licenseUrl,'https://opendatacommons.org/licenses/odbl/1-0/')
    await p.keyboard.press('Escape')
    await click('#home [data-a=start]')
    await p.waitForSelector('body:not(.atHome)')
    await p.keyboard.press('q')
    await p.waitForSelector('body.walking')
    assert.deepEqual(errors,[])
    await p.close()
    console.log('PASS',name,'notices / database / ride / walk')
  }
}finally{
  server.close()
  await browser?.close()
}
