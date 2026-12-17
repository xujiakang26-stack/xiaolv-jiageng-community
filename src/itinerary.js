import {campus,clamp} from './geometry.js'
import {filmTrail,trail} from './trail.js'
import {stops} from './sim.js'
import {districts,localPins} from './districts.js'

// Extra entrances deliberately do not renumber the 23 legacy stamp IDs.
export const places=[...stops,...districts,...localPins]
export const gardens=[...districts.map((_,i)=>stops.length+i),20]
export const meters=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const pair=p=>[p.x,p.z]
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
// Collect short road sections and the two authored tours, including the passages
// through the plaza. Intersections are joined only after a collision check.
export function planner(sim){
 const points=[],adj=[],grid=new Map(),tree=new Map()
 const cell=(x,z)=>Math.floor(x/10)*10000+Math.floor(z/10)
 const free=(a,b)=>{
   const n=Math.ceil(distance(a,b)/.54)
   for(let i=1;i<n;i++){
     const t=i/n
     if(sim.outdoorBlocked(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false
   }
   return true
 }
 function connect(i,j,bridge=false){
   const d=distance(points[i],points[j])
   const link={valid:bridge?null:true,cost:d*(bridge?1.12:1)}
   adj[i].push([j,link]);adj[j].push([i,link])
 }
 function init(){
   if(points.length)return
   const ways=campus.roads.map(r=>r.pts)
   for(const t of [trail,filmTrail])ways.push(t.path.filter((p,i)=>i%4===0||i===t.path.length-1))
   for(const way of ways){
     const lo=points.length
     function add(p){
       const id=points.length,key=cell(...p)
       points.push(p);adj.push([])
       if(id>lo)connect(id-1,id)
       for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
         const list=grid.get(key+x*10000+z)
         if(!list)continue
         for(const j of list)if((j<lo||id-j>5)&&distance(points[j],p)<6.4)connect(id,j,true)
       }
       if(!grid.has(key))grid.set(key,[])
       grid.get(key).push(id)
     }
     add(way[0])
     for(let i=1;i<way.length;i++){
       const a=way[i-1],b=way[i],n=Math.ceil(distance(a,b)/6.2)
       for(let k=1;k<=n;k++)add(mix(a,b,k/n))
     }
   }
 }
 // Attach an arbitrary position to the nearest visible road. Do not snap
 // through a building just because its far side is geometrically closer.
 function join(p){
   let limit=120
   const near=[]
   for(let i=0;i<points.length;i++){
     const q=points[i],dx=q[0]-p[0],dz=q[1]-p[1]
     if(dx*dx+dz*dz<=limit*limit)near.push([i,Math.hypot(dx,dz)])
   }
   near.sort((a,b)=>a[1]-b[1])
   const result=[]
   for(const [i,d] of near){
     if(d>limit||result.length>=9)break
     if(!free(p,points[i]))continue
     result.push([i,d]);limit=Math.min(limit,d+11)
   }
   return result
 }
 function paths(id){
   if(tree.has(id))return tree.get(id)
   init()
   const cost=new Float64Array(points.length).fill(Infinity),next=new Int32Array(points.length).fill(-1)
   const queue=[],pending=new Uint8Array(points.length)
   function set(i,d,to){
     cost[i]=d;next[i]=to
     if(!pending[i]){queue.push(i);pending[i]=1}
   }
   for(const [i,d] of join(pair(places[id])))set(i,d,-1)
   for(let n=0;n<queue.length;n++){
     const i=queue[n];pending[i]=0
     for(const [j,e] of adj[i]){
       const d=cost[i]+e.cost
       if(d>=cost[j]-.001)continue
       if(e.valid==null)e.valid=free(points[i],points[j])
       if(e.valid)set(j,d,i)
     }
   }
   const value={cost,next}
   if(tree.size>=5)tree.delete(tree.keys().next().value)
   tree.set(id,value);return value
 }
 function plan(player,id){
   const a=pair(player),b=pair(places[id])
   if(distance(a,b)<33&&free(a,b))return line([a,b])
   const {cost,next}=paths(id)
   let j=-1,min=Infinity
   for(const [i,d] of join(a))if(d+cost[i]<min){min=d+cost[i];j=i}
   if(j===-1)return null
   const route=[a]
   while(j!==-1){route.push(points[j]);j=next[j]}
   route.push(b)
   return line(route)
 }
 function line(pts){
   const path=[pts[0]],s=[0]
   for(let i=1;i<pts.length;i++){
     const d=distance(path.at(-1),pts[i])
     if(d<.01&&i!==pts.length-1)continue
     s.push(s.at(-1)+d);path.push(pts[i])
   }
   const length=s.at(-1)
   function at(d){
     d=clamp(d,0,length)
     let l=0,r=s.length-1
     while(r-l>1){const m=(l+r)>>1;if(s[m]<=d)l=m;else r=m}
     return mix(path[l],path[r],(d-s[l])/(s[r]-s[l]||1))
   }
   function frameAt(d){
     const [x,z]=at(d),a=at(d-1),b=at(d+1)
     return {x,z,yaw:Math.atan2(b[0]-a[0],a[1]-b[1])}
   }
   return {path,s,length,at,frameAt}
 }
 let current=null,retry=0
 function track(player,id,time){
   if(id<0){current=null;retry=0;return null}
   if(!current||current.id!==id){current={id,route:plan(player,id),d:0,off:0};retry=time+.6}
   const r=current,p=pair(player)
   let nearest=Infinity,index=0
   if(r.route){
     const pts=r.route.path
     for(let i=1;i<pts.length;i++){
       const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1]
       const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1))
       const d=Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)
       if(d<nearest){nearest=d;index=i;r.d=r.route.s[i-1]+t*(r.route.s[i]-r.route.s[i-1])}
     }
   }
   if(nearest>13&&time>=retry){
     r.route=plan(player,id);r.d=0;nearest=0;index=1;retry=time+.65
   }
   r.off=nearest;r.index=index
   r.next=r.route?r.route.at(r.d+clamp(9+Math.abs(player.speed)*.45,9,26)):pair(places[id])
   r.remaining=r.route?r.route.length-r.d+nearest:distance(p,r.next)
   return r
 }
 return {plan,track}
}
