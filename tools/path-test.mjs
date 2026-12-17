import {chromeLaunch} from './chrome-launch.mjs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const dir=process.env.EVIDENCE||'tmp/paths-'+Date.now()
await mkdir(dir,{recursive:true})
const code=await build({entryPoints:['src/itinerary.js'],bundle:true,write:false,format:'iife',globalName:'routeTest'})
const b=await chromium.launch(chromeLaunch)
try{
 const p=await b.newPage({viewport:{width:920,height:520}})
 await p.goto(pathToFileURL(process.env.SHOT_PAGE||'index.html').href+'?qa=1')
 await p.waitForFunction(()=>window.rideQA)
 await p.evaluate(()=>{rideQA.game.manual=true})
 await p.addScriptTag({content:code.outputFiles[0].text})
 const result=await p.evaluate(()=>{
   const {sim}=rideQA.game,{places,planner}=routeTest
   const g=planner(sim),fromGate=[],missing=[],blocked=[],names=[]
   let total=0,samples=0
   const old={...sim.state}
   for(const [i,t] of places.entries()){
     Object.assign(sim.state,t)
     if(sim.location()!==t.name)names.push([t.name,sim.location()])
     for(const [k,a] of places.entries()){
       if(i===k)continue
       const r=g.plan(a,i)
       total++
       if(!r){missing.push([k,i]);continue}
       if(k===1)fromGate.push([t.name,Math.round(r.length)])
       // Validate every approach to every destination from the main gate.
       // For other pairs validate joins and passable network with a coarser spacing.
       for(let d=0;d<r.length;d+=k===1?.5:4){
         const q=r.at(d)
         samples++
         if(sim.outdoorBlocked(...q)){blocked.push([k,i,Math.round(d),q]);break}
       }
     }
   }
   Object.assign(sim.state,old)
   const first=g.track(places[1],23,0),before=first.route
   const second=g.track(places[5],23,3)
   const reroute=before!==second.route&&second.route?.length>0
   return {total,fromGate,missing,blocked,names,samples,reroute}
 })
 await writeFile(dir+'/paths.json',JSON.stringify(result,null,2))
 console.log(result.total,result.samples,result.missing.length,result.blocked.length,result.names,result.reroute)
 assert.equal(result.total,37*36);assert.equal(result.missing.length,0);assert.equal(result.blocked.length,0)
 assert.equal(result.names.length,0);assert(result.reroute)
}finally{await b.close()}
