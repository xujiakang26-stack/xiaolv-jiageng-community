import * as T from 'three'
import {rides,orbit,cycles,sidestep} from './commute.js'
import {classmates} from './classmates.js'
import {clamp,height,makeCanvas,smooth} from './geometry.js'

// Paired paths keep classmates together. All tracks stay on pedestrian
// paving, clear of the route's turns, road crossings, steps and bicycle bays.
// x, z, destination x/z, speed, initial progress, uniform, pavement height
const walks=[
 [-30.5,213,-30.5,144,1.15,.22,0,.026],[-31.55,213.4,-31.55,144.4,1.15,.22,1,.026],
 [-22.4,141,-22.4,213,1.24,.41,2,.026],
 [25,214,25,126,1.31,.67,3,.026],[31,122,31,215,1.17,.65,5,.026],
 [-18,100,24,100,1.13,.34,4,.026],
 [-211.86,129,-211.86,66,1.26,.1,2,.043],[-211.84,14,-211.84,56,1.09,.54,1,.043],
 [-196.48,106,-196.48,144,1.02,.34,0,.043],[-196.46,86,-196.46,22,1.24,.53,4,.043],
 [-211.87,152,-211.87,204,1.07,.71,5,.043],
 [-39,-65,-12,-65,1.18,.45,0,.026],[14,-54,39,-54,1.36,.38,2,.026],
 [-12,-54,-42,-54,1.11,.2,3,.026],[-12.3,-55.05,-42.3,-55.05,1.11,.2,4,.026],
 [47,-65,14,-65,1.21,.68,1,.025],
 [51,68,51,-28,1.07,.39,0,.027],[-51,-27,-51,68,1.34,.56,5,.027],
 [-4.7,-75.5,-4.7,-75.5,0,.7,2,.024],[3.8,-75.91,3.8,-75.91,0,.93,4,.024],
]
const wardrobe=[
 [0xe88f64,0x424f70,0xffe9af,0x452c24],
 [0x74a0d0,0x333c53,0x345066,0x251d24],
 [0xf9f1dd,0x396280,0xb2593f,0x3b3029],
 [0xffd269,0x6a5554,0x3b5f5a,0x392324],
 [0x6daa93,0x474c5b,0xefd79f,0x211d23],
 [0xcaa3d3,0x484064,0x745961,0x57332c],
]
export function makeLife(scene,sim){
 const root=new T.Group();root.name='课间 · 同学';scene.add(root)
 const cloth=new T.MeshLambertMaterial()
 const paths=[...walks,...rides,...classmates],locals=walks.length+rides.length
 const actors=paths.map((path,i)=>({
   riding:i>=walks.length&&i<locals,visible:false,axis:0,offset:0,sign:0,x:0,z:0,angle:0,lean:0,beat:0,
   wave:0,hello:-100,glance:0,rest:path[4]===0
 }))
 function batch(g,m,n){
   const b=new T.InstancedMesh(g,m,n)
   b.count=0;b.frustumCulled=false;b.castShadow=m===cloth;b.receiveShadow=m===cloth
   b.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(b)
   return b
 }
 const ball=batch(new T.SphereGeometry(.5,10,7),cloth,actors.length*38)
 const limb=batch(new T.CapsuleGeometry(.5,.8,3,7).scale(1,1/1.8,1),cloth,actors.length*24)
 const prop=batch(new T.BoxGeometry(1,1,1),cloth,classmates.length*5)
 const contact=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,map:makeCanvas(64,64,g=>{
     const c=g.createRadialGradient(32,32,0,32,32,32)
     c.addColorStop(0,'#2b25349e');c.addColorStop(1,'#2b253400')
     g.fillStyle=c;g.fillRect(0,0,64,64)
   })
 }),actors.length)
 const world=new T.Object3D(),piece=new T.Object3D(),color=new T.Color()
 function part(mesh,x,y,z,w,h,d,tint,tilt=0,lean=0){
   piece.position.set(x,y,z);piece.rotation.set(tilt,0,lean)
   piece.scale.set(w,h,d);piece.updateMatrix();piece.matrix.premultiply(world.matrix)
   mesh.setMatrixAt(mesh.count,piece.matrix)
   if(tint!=null)mesh.setColorAt(mesh.count,color.setHex(tint))
   mesh.count++
 }
 // A capsule between animated joints. Use one scratch quaternion and the
 // same instanced cloth as the regular gait, with no per-arm scene nodes.
 const up=new T.Vector3(0,1,0),dir=new T.Vector3()
 function bone(x,y,z,a,b,c,r,tint){
   dir.set(a-x,b-y,c-z)
   const l=dir.length()
   piece.position.set((x+a)*.5,(y+b)*.5,(z+c)*.5)
   piece.quaternion.setFromUnitVectors(up,dir.normalize())
   piece.scale.set(r,l+r*.55,r);piece.updateMatrix();piece.matrix.premultiply(world.matrix)
   limb.setMatrixAt(limb.count,piece.matrix)
   limb.setColorAt(limb.count++,color.setHex(tint))
 }
 function arm(s,bob,phase,skin,shirt,wave,age,carry){
   const grip=!!carry
   let ex=s*.261,ey=.875+bob,wx=s*(grip?.177:.271),wy=(grip?.903:.679)+bob
   if(wave){
     // Swing the shoulder and bend the elbow along circular arcs rather
     // than blending wrist positions straight through the forearm.
     const upper=.17+1.63*wave,lower=.05+wave*(2.98+.33*Math.sin(age*10.7))
     ex=s*(.223+.218*Math.sin(upper));ey=1.09+bob-.218*Math.cos(upper)
     wx=ex+s*.238*Math.sin(lower);wy=ey-(.196+.042*wave)*Math.cos(lower)
   }
   const ez=grip?.058:-.124*phase*(1-wave)+.066*wave
   const wz=grip?.291:.069-.20*phase*(1-wave)+.052*wave
   bone(s*.223,1.09+bob,0,ex,ey,ez,.149,shirt)
   bone(ex,ey,ez,wx,wy,wz,.109,skin)
   part(ball,wx,wy,wz,.118+.004*wave,.139+.021*wave,.115,skin)
   if(carry==='book'){
     part(prop,-.126,1.003+bob,.229,.247,.316,.064,0x466e8c,-.18)
     part(prop,-.121,1.004+bob,.231,.24,.301,.044,0xffecc3,-.18)
     part(prop,-.117,1.076+bob,.251,.151,.039,.01,0xffdf99,-.18)
   }else if(carry==='tea'){
     part(limb,-.222,1.003+bob,.271,.124,.215,.124,0xe9bc86)
     part(ball,-.222,1.085+bob,.271,.137,.034,.137,0xfff8e9)
     part(limb,-.201,1.124+bob,.268,.019,.118,.019,0x33806f,-.23)
   }else if(carry==='ball'){
     part(ball,-.255,1.024+bob,.238,.265,.265,.265,0xd57539)
     part(ball,-.255,1.024+bob,.238,.269,.014,.27,0x683724,0,.42)
     part(ball,-.255,1.024+bob,.238,.012,.271,.271,0x683724,0,.42)
   }
 }
 const bicycles=cycles(batch,cloth,part,ball,limb)
 let prev=0,nextWalk=0,nextBell=0,lastX=Infinity,lastZ=Infinity
 // Choose a single nearby classmate in front of the rider, without
 // interrupting cyclists or triggering a response through building walls.
 function greet(onFoot=false){
   const p=sim.state
   if(p.room||!root.visible||prev<(onFoot?nextWalk:nextBell))return 0
   if(onFoot){
     nextWalk=prev+.32
     // Do not start a procession of greetings while the player stands still.
     if((p.x-lastX)**2+(p.z-lastZ)**2<12.25)return 0
   }
   let best=Infinity,who=-1
   const sx=Math.sin(p.yaw),sz=-Math.cos(p.yaw)
   for(let i=0;i<actors.length;i++){
     const a=actors[i]
     if(!a.visible||a.riding||prev-a.hello<(onFoot?26:5))continue
     const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)
     if(d<1.05||d>(onFoot?5.5:16))continue
     const look=(dx*sx+dz*sz)/d
     if(look<.28)continue
     const facing=-(dx*Math.sin(a.angle)+dz*Math.cos(a.angle))/d
     if(facing<(a.rest?-.41:.09))continue
     const score=d+2*(1-look)+(a.rest?0:1.55)-facing*.65
     if(score>=best||sim.boom(p.x,p.z,dx/d,dz/d,d)<d-.2)continue
     best=score;who=i
   }
   if(who<0)return 0
   actors[who].hello=prev+.11+(who%5)*.037
   lastX=p.x;lastZ=p.z;nextWalk=prev+6;nextBell=prev+2.1
   return 1
 }
 function update(t,x=sim.state.x,z=sim.state.z){
   const dt=clamp(t-prev,0,.1)
   prev=t
   ball.count=limb.count=contact.count=prop.count=bicycles.rims.count=0
   for(let i=0;i<actors.length;i++){
     const actor=actors[i],bike=actor.riding
     const path=paths[i],local=i>=locals
     actor.visible=false
     const [a,b,c,d,speed,offset,k,y,heading,propKind]=path
     const age=t-actor.hello
     actor.wave=age>0&&age<1.91?smooth(age/.42)*smooth((1.91-age)/.5):0
     if(local&&(Math.abs(a-x)>98||Math.abs(b-z)>98)){actor.sign=actor.offset=actor.glance=0;continue}
     let active=0
     if(bike)orbit(path,t,actor)
     else if(speed===0){
       actor.x=a;actor.z=b;actor.axis=heading??Math.PI;actor.angle=actor.axis+Math.sin(t*.47+offset*12)*.21
     }else{
       const span=Math.hypot(c-a,d-b),duration=span/speed,lap=duration+1.36
       const u=(t+offset*duration)%(2*lap),back=u>=lap,sec=u%lap
       const turn=clamp((sec-duration-.12)/1.1)
       const f=clamp(sec/duration),q=back?1-f:f
       actor.x=a+(c-a)*q;actor.z=b+(d-b)*q
       actor.axis=Math.atan2(c-a,d-b)
       actor.angle=actor.axis+Math.PI*((back?1:0)+turn*turn*(3-2*turn))
       actor.beat=6.283185*f*span/1.36+i*1.78
       active=clamp(Math.min(sec,duration-sec)*4)
     }
     const dist=Math.hypot(actor.x-x,actor.z-z)
     if(dist>(local?74:125)){actor.sign=actor.offset=actor.glance=0;continue}
     if(dist<14||Math.abs(actor.offset)>.001)sidestep(actor,i,actors,sim,x,z,dt)
     if(actor.wave>0||Math.abs(actor.glance)>.001){
       const diff=Math.atan2(x-actor.x,z-actor.z)-actor.angle
       const turn=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-1.85,1.85)
       actor.glance+=(turn*actor.wave-actor.glance)*(1-Math.exp(-dt*11))
       if(actor.rest)actor.angle+=actor.glance*.79
     }
     actor.visible=true
     const scale=.94+(i*7%11)*.012
     world.position.set(actor.x,y+(local?height(actor.x,actor.z):0),actor.z)
     world.rotation.set(0,actor.angle,actor.lean,'YXZ');world.scale.setScalar(scale);world.updateMatrix()
     part(contact,0,.012,0,1.03,1,bike?2:.87)
     if(bike){
       bicycles.frame(actor,dist<43)
       world.translateY(.26*scale);world.translateZ(-.145*scale);world.updateMatrix()
     }
     const beat=actor.beat
     const bob=(bike?.012:.037*active)*Math.cos(beat)**2+.006*Math.sin(t*2+i)
     const [shirt,pants,pack,hair]=wardrobe[k],skin=i%3===1?0xeab18b:0xffcfaa,white=0xfff8ee
     const close=dist<49,pony=i%3===0||k===5
     part(limb,0,.93+bob,.013,.49,.6,.345,shirt,.072)
     part(ball,0,.68+bob,0,.43,.24,.31,pants)
     part(limb,0,.93+bob,-.194,.427,.52,.26,pack,.1)
     if(close){
       part(ball,0,.857+bob,-.298,.349,.267,.112,pack)
       part(ball,.061,.897+bob,-.352,.112,.058,.018,white)
     }
     const glance=actor.glance*(actor.rest?.21:.61)
     if(glance){world.rotation.y+=glance;world.updateMatrix()}
     part(ball,0,1.412+bob,.023,.58,.54,.535,skin)
     part(ball,0,1.51+bob,-.04,.633,.535,.57,hair)
     if(pony)part(limb,0,1.401+bob,-.316,.185,.442,.199,hair,.25+.12*active*Math.cos(beat))
     if(close){
       part(ball,-.096,1.573+bob,.211,.377,.173,.138,hair,0,.39)
       part(ball,.147,1.576+bob,.189,.264,.182,.159,hair,0,-.52)
       part(ball,0,1.329+bob,.277,.059+.019*actor.wave,.017+.018*actor.wave,.022,0x9c5147)
       for(const s of [-1,1]){
         part(ball,s*.111,1.402+bob,.269,.042,.067,.032,0x302125)
         part(ball,s*.165,1.366+bob,.234,.064,.027,.023,0xf6a194)
         part(ball,s*.259,1.403+bob,.008,.112,.127,.096,skin)
       }
     }
     if(glance){world.rotation.y=actor.angle;world.updateMatrix()}
     for(const side of [-1,1]){
       const phase=side*Math.sin(beat)*active
       if(bike)bicycles.side(side,actor,shirt,pants,skin,white)
       else{
       const dx=side*.11,raise=Math.max(0,Math.cos(beat)*side)*active
       const foot=.23*phase,knee=foot*.46+raise*.114
       part(limb,dx,.482+bob,knee*.5,.192,.403,.185,pants,-Math.atan2(knee,.31))
       part(limb,dx,.256+raise*.058,(foot+knee)*.5,.173,.411,.167,pants,-Math.atan2(foot-knee,.297))
       part(ball,dx,.077+.117*raise,foot+.032,.188,.146,.297,white)
       if(close)arm(side,bob,phase,skin,shirt,side===1?actor.wave:0,age,side<0?propKind:null)
       else{
         part(limb,side*.244,.99+bob,-.083*phase,.157,.326,.156,shirt,.48*phase,.126*side)
         part(limb,side*.268,.79+bob,-.196*phase+.03,.112,.246,.109,skin,.43*phase-.26)
       }
       }
       if(close){
         part(limb,side*.167,1.05+bob,.12,.052,.32,.049,pack,-.16,side*.09)
       }
     }
   }
   if(sim.state.walking&&Math.abs(sim.state.speed)<3.25&&t>=nextWalk)greet(true)
   for(const mesh of root.children){
     mesh.visible=mesh.count>0
     mesh.instanceMatrix.needsUpdate=true
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
 }
 update(0)
 return {root,update,actors,greet}
}
