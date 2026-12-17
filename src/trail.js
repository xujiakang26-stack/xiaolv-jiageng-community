// Surveyed in game coordinates. The path is rounded within the clear widths of the gates.
import {clamp} from './geometry.js'
import {filmPath} from './filmPath.js'
import {reel} from '../tools/cinema/sequence.js'
const route=[
 [-3.7,281,0,0],[-3.7,246,6],[-26.6,225,4],[-26.6,217,5,1],[-26.6,157,10],[-25,142,7],
 [-11,118,12,2],[-30.5,101,7],[-40.5,88,7],[-40.5,77,3,3],
 [-40.5,62,2.45],[-55.5,62,2.45],[-55.5,78,5],[-55.5,105,6],
 [-95,115,9],[-128,121,12],[-172,138,12],[-204.16,147,12,4],[-204.16,38,14],
 [-204.16,-17.97,12],[-165.63,-28.28,11],[-128.95,-34.53,10],[-92.57,-40.48,11],[-63.04,-42.66,10],
 [-46.56,-42.04,10],[-14,-42,5],[-5,-42,3],[-.2,-32.2,3.2,5],[5.6,-32.2,2.7],[5.6,-51,4],[2,-63,4],[.5,-69,0,6]
]
export const chapters=['主校门','嘉庚广场','主楼群','主三连廊','南洋路','图书馆','栖霞湖']
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
// Film chapters are the titled shots, including any subsequent insert.
const cues=reel.filter(s=>s[1])
function course(route,names,library,cinema=false){
const track=[],metric=[],gates=[]
let meters=0
function add(pt){
 if(track.length)meters+=dist(track.at(-1),pt)
 track.push(pt);metric.push(meters)
}
for(const [i,c] of route.entries()){
 const a=route[i-1],b=route[i+1]
 if(!a||!b){add(c.slice(0,2));gates[c[3]]=meters;continue}
 const r=Math.min(c[2],dist(a,c)*.48,dist(b,c)*.48)
 const start=mix(c,a,r/dist(a,c)),end=mix(c,b,r/dist(b,c))
 for(let j=0;j<=20;j++){
   const k=j/20
   add(mix(mix(start,c,k),mix(c,end,k),k))
   if(c[3]!==undefined&&j===10)gates[c[3]]=meters
 }
}
const length=meters
function at(d){
 d=clamp(d,0,meters)
 let lo=0,hi=metric.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(metric[m]>d)hi=m;else lo=m}
 return mix(track[lo],track[hi],(d-metric[lo])/(metric[hi]-metric[lo]||1))
}
const heading=(d,k)=>{const a=at(d-k),b=at(d+k);return Math.atan2(b[0]-a[0],a[1]-b[1])}
const onFoot=[[gates[3]-3,gates[3]+37],[gates[library]-19,cinema?gates[library]+23:length+1]]
if(cinema)onFoot.push([gates[14]-25,gates[14]+68],[length-24,length+1])
function frameAt(d){
 const [x,z]=at(d)
 return {x,z,yaw:heading(d,.5),walking:onFoot.some(([a,b])=>d>=a&&d<b)}
}
const path=Array.from({length:Math.ceil(length)+1},(_,i)=>at(i))
// Resolve close parallel lanes and repeated roads in the current leg only.
function nearest(s,passed,last){
 const from=Math.floor(gates[passed-1]),to=Math.ceil(gates[passed]??length)
 let e=Infinity,k=from,off=Infinity
 for(let i=from;i<=to;i++){
   const [x,z]=path[i],sep=(s.x-x)**2+(s.z-z)**2
   const score=sep+Math.min(100,((i-last)*.11)**2)
   if(score<e){e=score;k=i;off=Math.sqrt(sep)}
 }
 return {d:clamp(k,gates[passed-1],gates[passed]??length),off}
}
const brakes=cinema?[...onFoot.map(([a])=>[a,2.4]),...gates.slice(1).map(d=>[d,.72])]:
 [[gates[2],3.7],[gates[3]-3,1.7],[gates[4],4],[gates[5]-19,1.5],[gates[5],.5],[length,.3]]
return {track,metric,gates,path,length,names,library,frameAt,nearest,heading,at,brakes}
}
export const trail=course(route,chapters,5)
export const filmTrail=course(filmPath,cues.map(c=>c[1]),4,true)
export const {frameAt,length}=trail
const storageKey='jiageng-light-v1'
export function makeTour(game){
 const sim=game.sim,p=sim.state
 let unlocked=0,photos=0
 try{
   const saved=JSON.parse(localStorage.getItem(storageKey))
   if(Number.isInteger(saved?.unlocked))unlocked=clamp(saved.unlocked,0,cues.length)
   if(Number.isInteger(saved?.photos))photos=saved.photos&((1<<unlocked)-1)
 }catch{}
 const tour={active:false,auto:false,hold:false,done:false,passed:0,d:0,off:0,waiting:0,awarded:false,
  kind:'classic',route:trail,pace:1,shot:null,unlocked,photos,lightOverride:false,
  get cinema(){return this.kind==='cinema'},
  get preset(){
    const {gates}=this.route,k=this.passed,remaining=gates[k]-this.d
    const i=k<cues.length&&remaining<(gates[k]-gates[k-1])*.42?k:k-1
    const light=cues[i]?.[2]??0
    return light<0?1:light
  },
  save(){
    this.unlocked=Math.max(this.unlocked,this.passed)
    game.checkpoint?.(this.passed-1)
    try{localStorage.setItem(storageKey,JSON.stringify({unlocked:this.unlocked,photos:this.photos}))}catch{}
  },
  start(auto,kind='classic',index=0){
    this.kind=kind;this.route=this.cinema?filmTrail:trail
    const i=this.cinema&&Number.isInteger(index)?clamp(index,0,Math.max(0,this.unlocked-1)):0
    const d=this.route.gates[i],a=this.route.frameAt(d)
    game.travel(a)
    if(a.walking)game.walk(true)
    Object.assign(this,{active:true,auto,hold:false,done:false,d,off:0,passed:i+1,waiting:0,awarded:false,shot:null,motion:0,lightOverride:false})
    game.lens.setPin(null)
    if(this.cinema){
      this.save()
      if(auto||i===cues.length-1)this.view()
    }
  },
  view(){
    if(!this.active||!this.cinema||game.room)return
    const i=this.passed-1
    this.shot={index:i,t:cues[i][0],start:cues[i][0],end:cues[i+1]?.[0]??60}
    this.motion=p.speed=p.steer=0;p.cruise=p.boost=this.hold=false
    sim.held.clear()
  },
  skip(){
    if(!this.shot)return
    this.shot=null;this.hold=false
    if(this.passed===this.route.gates.length)this.finish()
    else if(this.auto&&this.passed-1===this.route.library)this.waiting=6
  },
  finish(){
    if(this.auto){p.speed=this.motion=p.steer=0;p.yaw=0}
    this.done=true;this.end()
  },
  end(){this.active=this.auto=this.hold=false;this.shot=null;this.waiting=0;p.cruise=false;sim.held.clear()},
  takeOver(){this.auto=this.hold=false;this.skip();this.waiting=0},
  resume(){
    if(game.room)game.leave()
    const {nearest,gates,frameAt}=this.route
    const {d,off}=nearest(p,this.passed,this.d)
    this.d=off<18?d:gates[this.passed-1]
    this.auto=true;this.hold=false;this.waiting=0;this.motion=this.off=0
    const a=frameAt(this.d);game.walk(a.walking);Object.assign(p,a)
    game.resetCam();sim.held.clear()
  },
  manual(){
    if(!this.active||game.room||this.shot)return
    const {d,off}=this.route.nearest(p,this.passed,this.d)
    this.d=d;this.off=off
    this.updateProgress()
  },
  updateProgress(){
    const k=this.passed,{gates,at,library}=this.route
    if(!this.active||k>=gates.length)return
    const [x,z]=at(gates[k])
    const radius=k===library||k===3?11:k===gates.length-1?8:18
    if(this.auto?this.d>=gates[k]:Math.hypot(p.x-x,p.z-z)<radius){
       this.passed++
       if(this.cinema){
         this.save()
         if(this.auto||k===gates.length-1){this.view();return}
       }
       if(k===library&&this.auto){this.waiting=4;this.motion=p.speed=0}
       if(k===gates.length-1)this.finish()
    }
  },
  advance(dt){
    if(!this.active||game.room)return false
    if(this.shot){
      if(!this.hold){
        this.shot.t+=dt
        if(this.shot.t>=this.shot.end)this.skip()
      }
      return true
    }
    if(!this.auto)return false
    if(this.hold||this.waiting>0){p.speed=p.steer=0;if(!this.hold)this.waiting=Math.max(0,this.waiting-dt);return true}
    const {frameAt,heading,gates,brakes}=this.route
    const d=this.d,foot=frameAt(d).walking
    if(p.walking!==foot){game.walk(foot);this.motion=foot?2.05:1.3}
    const goal=foot?(this.cinema?2.95:2.24):d<gates[2]?8.7:this.cinema?15:10.8
    const bend=heading(d+3,1)-heading(d,1)
    const turn=Math.abs(Math.atan2(Math.sin(bend),Math.cos(bend)))
    let speed=Math.min(goal,(foot?2.2:7)/Math.max(.25,2.4*turn))
    for(const [a,v] of brakes){
       if(a>d)speed=Math.min(speed,Math.sqrt(v*v+2*(foot?1.65:4.1)*(a-d)))
    }
    this.motion+=clamp(speed-this.motion,-dt*6,dt*(this.cinema?4.8:3.5))
    const n=Math.min(gates[this.passed],d+dt*this.motion),a=frameAt(n)
    if(sim.outdoorBlocked(a.x,a.z)){this.takeOver();p.speed=0;return true}
    let diff=a.yaw-p.yaw
    diff=Math.atan2(Math.sin(diff),Math.cos(diff))
    Object.assign(p,{x:a.x,z:a.z,yaw:a.yaw,speed:this.motion,steer:clamp(diff/(1.85*dt||1),-1,1),brake:false,boost:false,cruise:false})
    p.travel+=n-d
    if(foot)p.steps+=n-d;else p.odo+=n-d
    this.d=n;this.off=0
    this.updateProgress()
    return true
  }
 }
 return tour
}
