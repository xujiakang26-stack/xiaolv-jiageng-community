import {campus,inside,TAU,clamp,nearRoad,isPlaza,wet,contains,rideHeight as height} from './geometry.js'
import {districts,localPins} from './districts.js'
export const stops=[
  {name:'嘉庚广场',x:-26.8,z:217,yaw:0,label:'广场',detail:'主楼群 · 涌泉池',rad:19},
  {name:'主校门',x:-3.7,z:280,yaw:0,label:'校门',detail:'中门 · 两座博士帽门亭',rad:20},
  {name:'南洋路',x:-204,z:43,yaw:0,label:'南洋',detail:'主一 · 林荫道'},
  {name:'公共教学楼一号',x:-247,z:-40,yaw:1.0,label:'公一',detail:'208 案例教室 · 弧形课桌',room:'classroom'},
  {name:'栖霞湖',x:-27,z:-42,yaw:-.22,label:'栖霞',detail:'至善大道 · 湖畔'},
  {name:'月亮桥',x:653,z:-73,yaw:1.54,label:'月桥',detail:'跨过湖面'},
  {name:'北区球场',x:776,z:3,yaw:-.36,label:'北区',detail:'绿茵田径场'},
  {name:'南强广场',x:868,z:-42,yaw:0,label:'南强',detail:'北区生活圈'},
  {name:'水上音乐广场',x:-238,z:-541,yaw:Math.PI,label:'音乐',detail:'红色弧顶舞台'},
  {name:'南区隧道',x:-645,z:-267,yaw:-2.23,label:'隧道',detail:'穿山而过'},
  {name:'南区操场',x:-599,z:222,yaw:0,label:'南区',detail:'南区生活圈'},
  {name:'中区食堂',x:367,z:-193,yaw:1.33,label:'中区',detail:'下课去吃饭'},
  {name:'图书馆',rad:14,x:0,z:105,yaw:0,label:'图书馆',detail:'主楼群 3 号楼 · 三楼中庭',room:'library'}
]
import {filmTrail} from './trail.js'
// Keep every original save index intact. Additional pins are sampled on the actual ride curve.
const angles=[0,0,0,.01,0,.1,-.10,-.16,-1.3,1.57,-1.06,-2.97,-.5]
for(const [i,detail] of [[2,'一主四从 · 红瓦与燕尾'],[3,'石拱门 · 廊下步行'],[5,'湖畔的教学楼'],[6,'沿校道看窗格'],[7,'主入口与楼前广场'],[8,'实验楼之间的连道'],[9,'弧形门厅'],[10,'园区外的林荫路'],[11,'球馆大屋面'],[12,'弯道旁的看台']]){
 const {x,z}=filmTrail.frameAt(filmTrail.gates[i])
 stops.push({name:filmTrail.names[i],x,z,yaw:angles[i],detail,rad:i===3||i===2?14:22,film:i})
}
export const entries=[
 {index:12,x:0,z:91,r:27},
 {index:12,x:0,z:-30,r:17},
 {index:3,x:-238,z:-49,r:23}
]
export function nearby(s){
 return entries.find(e=>Math.hypot(s.x-e.x,s.z-e.z)<e.r)
}
export function simulation(colliders) {
 // Keep touch input separate from the actor's heading. The view remains
 // independent after release, even when the walker is facing the camera.
 const stick={x:0,y:0,active:false,free:false,bearing:0,viewYaw:0}
 function resetStick(){
   stick.x=stick.y=stick.bearing=stick.viewYaw=0
   stick.active=stick.free=false
 }
 const state={x:-26.8,z:217,yaw:0,speed:0,steer:0,travel:0,odo:0,brake:false,cruise:false,boost:false,walking:false,room:null,steps:0,drive:0,impact:0,coast:false}
 let room=null
 const cells=new Map()
 const key=(x,z)=>Math.floor(x/36)*1000+Math.floor(z/36)
 for(let b of colliders){
   b.sin=Math.sin(b.angle||0);b.cos=Math.cos(b.angle||0)
   const r=Math.ceil(Math.hypot(b.w,b.d)*.5/36+.1),k=key(b.x,b.z)
   for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){
     let id=k+i*1000+j
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(b)
   }
 }
 function blocked(x,z,camera=false){
   return room?room.blocked(x,z,camera):outdoorBlocked(x,z,camera)
 }
 function outdoorBlocked(x,z,camera=false){
   if(!camera&&nearRoad(x,z).d>0){
     if(!isPlaza(x,z)&&!inside(x,z,campus.boundary))return true
     if(wet(x,z))return true
   }
   let list=cells.get(key(x,z))
   if(list)for(const o of list){
     if(camera&&lowRail(o))continue
     if(contains(o,x,z,camera?.12:.46)){
       return true
     }
   }
   return false
 }
 // Aim a swept boom through the same rotated footprints as the rider.
 // Thin trunks matter, but the low parapet of a bridge is below the eye.
 const lowRail=o=>o.w===.45&&o.d>1||o.w===1.18&&o.d===.78||o.w===2.65&&o.d===.66
 function boom(x,z,dx,dz,max){
   let reach=max
   if(room){
     for(let t=.1;t<max+.1;t+=.1){
       if(room.blocked(x+dx*Math.min(t,max),z+dz*Math.min(t,max),true))
         return Math.max(0,t-.18)
     }
     return max
   }
   // Clip a ray in each obstacle's local frame. Constant work on normal
   // chase shots. Longer zooms query all cells crossed by the boom.
   const x1=Math.floor(x/36),x2=Math.floor((x+dx*max)/36)
   const z1=Math.floor(z/36),z2=Math.floor((z+dz*max)/36)
   for(let i=Math.min(x1,x2);i<=Math.max(x1,x2);i++)
    for(let j=Math.min(z1,z2);j<=Math.max(z1,z2);j++){
     const list=cells.get(i*1000+j)
     if(!list)continue
     for(const o of list){
       const u=x-o.x,v=z-o.z
       if(Math.abs(u)+Math.abs(v)>reach*1.415+o.w+o.d+.62||lowRail(o))continue
       const a=u*o.cos-v*o.sin,b=u*o.sin+v*o.cos
       const da=dx*o.cos-dz*o.sin||1e-12,db=dx*o.sin+dz*o.cos||1e-12
       const h=o.w*.5+.2,k=o.d*.5+.2
       const a0=(-h-a)/da,a1=(h-a)/da,b0=(-k-b)/db,b1=(k-b)/db
       const start=Math.max(0,Math.min(a0,a1),Math.min(b0,b1))
       if(start<=Math.min(reach,Math.max(a0,a1),Math.max(b0,b1)))reach=Math.max(0,start-.045)
     }
   }
   return reach
 }
 function spawn(dest,interior=null){
   resetStick()
   room=interior
   let {x,z,yaw}=dest
   if(!room&&blocked(x,z)){
     find: for(let r=1;r<=62;r++)for(let j=0;j<24;j++){
       const u=x+Math.cos(j/24*TAU)*r,v=z+Math.sin(j/24*TAU)*r
       if(!blocked(u,v)&&nearRoad(u,v).d<-.25){x=u;z=v;break find}
     }
   }
   Object.assign(state,{x,z,yaw,speed:0,steer:0,brake:false,cruise:false,boost:false,walking:!!room,drive:0,impact:0,coast:false,room:room?.id??null})
 }
 const held=new Set(),down=(...args)=>args.some(c=>held.has(c))
 function step(dt,viewYaw=stick.free?stick.viewYaw:state.yaw){
   const s=state,throttle=down('KeyW','ArrowUp'),reverse=down('KeyS','ArrowDown')
   const target=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'))
   s.brake=down('Space')
   s.boost=!s.brake&&!reverse&&down('ShiftLeft','ShiftRight','Boost')
   if(s.walking&&stick.active){
     if(!stick.free){stick.bearing=s.yaw;s.speed=0}
     stick.viewYaw=viewYaw
     stick.free=true
   }else if(!s.walking||throttle||reverse||target||s.boost)stick.free=false
   const analog=s.walking&&stick.free
   const push=analog&&stick.active&&!s.brake?clamp(Math.hypot(stick.x,stick.y)):0
   if(analog)s.boost=push>.73
   if(s.brake||reverse||s.walking)s.cruise=false
   const moving=analog?push>0:throttle||s.cruise||s.boost
   s.impact*=Math.exp(-dt*9)
   s.coast=!moving&&!s.walking&&!reverse&&!s.brake
   s.drive+=((moving&&!s.brake&&!reverse?1:0)-s.drive)*(1-Math.exp(-dt*9))
   // Release faster than entry so a quick tap has a predictable end.
   const rate=s.walking?16:!target||s.steer*target<0?15.5:11.5
   s.steer+=(target-s.steer)*(1-Math.exp(-dt*rate))
   if(analog){
     s.steer=0
     if(push>0){
       stick.bearing=viewYaw+Math.atan2(stick.x,stick.y)
       const delta=stick.bearing-s.yaw
       s.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*18))
     }
     // The inner 70% covers a normal walking pace. Run only at the edge.
     const wish=4*push+6*Math.max(0,push-.7)
     s.speed+=clamp(wish-s.speed,-54*dt,23*dt)
   }else if(s.walking){
     const wish=s.brake?0:reverse?-2:moving?(s.boost?5.8:2.8):0
     s.speed+=clamp(wish-s.speed,-22*dt,17*dt)
   }else{
     const pavement=nearRoad(s.x,s.z).d<1||isPlaza(s.x,s.z)
     const normal=pavement?15:9.5
     // Boost is a held acceleration, independent of the normal riding speed.
     // A proportional brake makes it possible to stop even after a long sprint.
     if(s.boost)s.speed+=dt*(13.4+Math.max(0,s.speed)*.155)*(.42+.58*s.drive)
     else{
       const wish=s.brake?0:reverse?-3.75:moving?normal:0
       const v=Math.abs(s.speed),over=Math.max(0,v-normal)
       const decel=s.brake?25+v*4.5:reverse?17+v*2.5:
           moving?8+over*1.9:(pavement?1.38+.075*v:3.16+.09*v)+over*1.64
       s.speed+=clamp(wish-s.speed,-decel*dt,(s.brake?25:s.speed<0?8.2:8.6*(.4+.6*s.drive))*dt)
     }
     if(Math.abs(s.speed)>.45&&!s.brake){
       const grade=height(s.x+Math.sin(s.yaw),s.z-Math.cos(s.yaw))-height(s.x,s.z)
       s.speed-=clamp(grade,-.19,.19)*9.8*dt
     }
   }
   const pace=Math.abs(s.speed)
   const turn=s.walking?2.78:clamp(pace*.18+1.18,1.18,2.03)/Math.sqrt(1+Math.max(0,pace-13)*.054)
   s.yaw+=s.steer*turn*(s.speed<-.1&&!s.walking?-1:1)*dt
   if(s.speed===0)return
   // Never skip across a thin wall, a row of desks or a lake at high speed.
   const n=Math.ceil(Math.abs(s.speed*dt)/.29)
   const bearing=analog?stick.bearing:s.yaw
   const dx=Math.sin(bearing),dz=-Math.cos(bearing)
   const advance=s.speed>=0?.572:-.572
   const nose=(x,z)=>{
     if(s.walking||room)return false
     const u=x+dx*advance,v=z+dz*advance,list=cells.get(key(u,v))
     if(list)for(const o of list)if(contains(o,u,v,.245))return true
     return false
   }
   for(let i=0;i<n;i++){
     let len=s.speed*dt/n,x=s.x+dx*len,z=s.z+dz*len
     if(blocked(x,z)||nose(x,z)){
       // Slide through a grazing contact, stop at a head-on one. Wheel
       // motion measures the actual chord, even while sliding.
       let slide=0
       if(Math.abs(dz)>.12&&!blocked(s.x,z)&&!nose(s.x,z)){x=s.x;slide=Math.abs(dz)}
       else if(Math.abs(dx)>.12&&!blocked(x,s.z)&&!nose(x,s.z)){z=s.z;slide=Math.abs(dx)}
       if(!s.walking)s.impact=Math.max(s.impact,clamp((Math.abs(s.speed)*(1-slide)-1.4)/10))
       if(!slide){s.speed=s.drive=0;s.cruise=false;break}
       if(!s.walking)s.speed*=.998*slide
       if(Math.abs(s.speed)<.03){s.speed=0;s.cruise=false;break}
     }
     const d=Math.hypot(x-s.x,z-s.z)
     s.travel+=Math.sign(len)*d
     if(s.walking)s.steps+=d
     else s.odo+=d
     s.x=x;s.z=z
   }
 }
 function location(){
   if(room)return room.name
   const s=state
   let place=null,radius=17
   for(const p of stops){
     const d=Math.hypot(p.x-s.x,p.z-s.z)
     if(d<radius){place=p;radius=d}
   }
   for(const p of districts){
     const d=Math.hypot(p.x-s.x,p.z-s.z)
     if(d<radius){place=p;radius=d}
   }
   for(const p of localPins){
     const d=Math.hypot(p.x-s.x,p.z-s.z)
     if(d<radius){place=p;radius=d}
   }
   if(place)return place.name
   if(nearby(s)?.index===12)return '图书馆'
   if(isPlaza(s.x,s.z))return s.z>=245?'主校门':'嘉庚广场'
   const r=nearRoad(s.x,s.z)
   if(r.road?.name&&r.d<3.2)return r.road.name
   let nearest=66,name=s.x>580?'北区':s.x< -380?'南区':'中区'
   for(const p of campus.pois){
     let d=Math.hypot(p.x-s.x,p.z-s.z)
     if(d<nearest){nearest=d;name=p.name.includes('图书馆')?'图书馆':p.name}
   }
   return name
 }
 return {state,held,stick,resetStick,spawn,step,blocked,outdoorBlocked,location,boom}
}
