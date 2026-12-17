// node tools/check.mjs cinema-test
import assert from 'node:assert/strict'

export async function run({test}){
 const result=await test(()=>{
   const {game}=rideQA,{tour:t,sim}=game,s=sim.state,dt=1/60
   const check=(ok,message)=>{
     if(!ok)throw Error(message+' at '+t.d.toFixed(2)+' m, passed '+t.passed)
   }
   const rounded=n=>Math.round(n*100)/100
   // Paired visits to the same stretches near the library, science buildings,
   // labs and sports hall. Several pairs share the very same centre line.
   const switches=[719,1161,1361,2011,2326,3430,4512,4866,6192]
   function ride(interrupt){
     t.start(true,'cinema')
     const {length,gates}=t.route
     check(length>6000&&length<7000,'Unexpected cinema route length')
     check(gates.length===16&&gates[0]===0&&gates[15]===length,'Missing route endpoints')
     for(let i=1;i<16;i++)check(gates[i]>gates[i-1],'Reversed or missing stop '+i)
     const shots=[],walks=[],handoffs=[]
     let frame=0,prevShot,walking=false
     function sample(){
       const index=t.shot?.index
       if(index!=null&&index!==prevShot)shots.push({index,seconds:rounded(frame*dt),meters:rounded(t.d)})
       prevShot=index
       check(Number.isFinite(s.x+s.z+s.yaw+t.d),'Non-finite rider pose')
       check(!sim.blocked(s.x,s.z),'Collision at '+s.x+', '+s.z)
     }
     sample()
     while(!t.done&&frame<60*1200){
       check(t.active&&t.auto,'Automatic tour stopped')
       const d=t.d
       t.advance(dt)
       frame++
       sample()
       check(t.d>=d&&t.d<=length,'Invalid route progress')
       if(t.d>d){
         if(s.walking&&!walking)walks.push([rounded(d)])
         if(s.walking)walks.at(-1)[1]=rounded(t.d)
         walking=s.walking
       }
       if(interrupt&&t.d>=switches[handoffs.length]){
         const before=t.d,{passed}=t,{x,z}=s
         t.takeOver()
         check(t.active&&!t.auto,'Takeover failed')
         t.manual()
         check(Math.abs(t.d-before)<1&&t.passed===passed,'Manual tracking selected the wrong leg')
         t.resume()
         check(t.active&&t.auto&&t.passed===passed,'Resume changed the checkpoint')
         check(Math.abs(t.d-before)<1&&Math.hypot(x-s.x,z-s.z)<1,'Resume jumped to a different leg')
         handoffs.push([rounded(before),rounded(t.d)])
       }
     }
     check(t.done&&Math.abs(t.d-length)<1,'Did not reach Qixia Lake within 20 simulated minutes')
     check(t.passed===16&&t.unlocked===16,'Incomplete visit or unlock count')
     return {meters:rounded(length),seconds:rounded(frame*dt),gates:gates.map(rounded),shots,walks,handoffs}
   }
   const full=ride(false),resumed=ride(true)
   t.start(false,'cinema')
   for(let i=1;i<16;i++){
     Object.assign(s,t.route.frameAt(t.route.gates[i]))
     t.manual()
     check(t.passed===i+1,'Missing manual stop')
     if(i<15)check(!t.shot,'Manual ride interrupted before arrival')
   }
   check(t.shot?.index===15&&!t.done,'Last photograph unavailable')
   t.skip()
   check(t.done&&!t.active,'Manual arrival failed')
   return {full,resumed,switches}
 })
 const {full,resumed,switches}=result
 console.log('Cinema ride',full,'takeover / resume (m)',resumed.handoffs)
 assert.equal(resumed.handoffs.length,switches.length)
 for(const run of [full,resumed]){
   assert.deepEqual(run.shots.map(s=>s.index),Array.from({length:16},(_,i)=>i))
   assert(run.seconds>run.meters/60&&run.seconds<1200,'Unexpected duration')
   for(const [i,s] of run.shots.entries()){
     if(i)assert(s.seconds>run.shots[i-1].seconds,'Shot times out of order')
     assert(Math.abs(s.meters-run.gates[i])<1,'Shot away from stop '+i)
   }
   for(const d of [run.gates[3]+6,run.gates[4],run.meters-5]){
     assert(run.walks.some(([a,b])=>a<=d&&b>=d),'Expected walking at '+d+' m')
   }
 }
 console.log('PASS 16 cinema stops, collision checks, walking, unlocks and overlapping route legs')
}
