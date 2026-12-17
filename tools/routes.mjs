import assert from 'node:assert/strict'
export async function run({test}){
 const report=await test(()=>{
   const {game,stops,roads}=rideQA,sim=game.sim,s=sim.state
   const course=(name,origin,waypoints)=>{
     game.travel(origin)
     let start=s.odo
     for(let [x,z] of waypoints){
       let count=0
       while(Math.hypot(s.x-x,s.z-z)>2.65){
         let d=Math.hypot(s.x-x,s.z-z)
         let ang=Math.atan2(x-s.x,s.z-z)-s.yaw
         let turn=Math.atan2(Math.sin(ang),Math.cos(ang))
         sim.held.clear()
         if(Math.abs(turn)>.014)sim.held.add(turn>0?'KeyD':'KeyA')
         if(Math.abs(turn)>.28||d<6){if(s.speed>3)sim.held.add('Space');else if(Math.abs(turn)<.36)sim.held.add('KeyW')}
         else sim.held.add('KeyW')
         sim.step(1/60)
         if(++count>5400)return {name,stop:[x,z],stuck:[s.x,s.z]}
       }
     }
     sim.held.clear()
     return {name,meters:Math.round(s.odo-start)}
   }
   return [course('主校门经嘉庚大道、南洋路到公一',stops[1],[[0,235],[-58,230],[-204,231],[-204,-18],[-221,-27],[-242,-36],[-247,-40]]),
    course('穿过南区隧道',stops[9],[[-649,-265],[-747,-188],[-765,-173]]),
    course('月亮桥', {x:616,z:-66,yaw:1.9},[[631,-72],[673,-74],[733,-74]]),
    course('从北区到嘉庚广场',{x:864,z:8,yaw:-1.56},[[805,3],[390,2],[275,-11],[216,-23],[216,23],[216,241],[115,240],[59,239],[0,235],[-26,217]])]
 })
 console.log(report);assert(report.every(v=>v.meters>50))
}
