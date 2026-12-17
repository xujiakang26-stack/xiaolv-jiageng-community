import {cameraKit} from './photo.js'
import * as T from 'three'
import {rideHeight as height,batch,clamp,makeCanvas,segments,campus,nearRoad} from './geometry.js'
import {buildLandmarks} from './landmarks.js'
import {createRider} from './rider.js'
import {follow} from './follow.js'
import {landscape} from './landscape.js'
import {atmosphere} from './sky.js'
import {createLibrary} from './library.js'
import {createClassroom} from './classroom.js'
import {simulation,stops,nearby} from './sim.js'
import {wayfinding} from './wayfinding.js'
import {makeLife} from './life.js'
import {makeTour} from './trail.js'
import {filmLook} from './filmLook.js'
import {filmLight} from './filmLight.js'
import {pose} from '../tools/cinema/sequence.js'
import {setupLens} from './lens.js'
import {preload} from './preload.js'
import {renderBudget} from './renderBudget.js'
import {interfaceUI} from './ui.js'

async function startCampus(){
 const stage=async(n,s)=>{
   window.campusLoad?.(n,s)
   await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))
 }
 await stage(57,'唤醒天空…')
const mobile=matchMedia('(pointer: coarse)').matches||innerWidth<760
const view=document.querySelector('#ride')
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const camera=new T.PerspectiveCamera(51,1,.07,2350)
const scene=new T.Scene(),sky=atmosphere(scene,mobile)
scene.userData.renderTier=1
const budget=renderBudget(renderer,mobile)
const terrain=new T.Group();scene.add(terrain)
await stage(65,"搭建嘉庚楼群…")
const landmarks=buildLandmarks(terrain)
const {colliders}=landmarks
await stage(74,"铺设南洋路，栽下树荫…")
landscape(terrain,batch(terrain),colliders)
terrain.updateMatrixWorld(true)
const crops=[],detailMeshes=[],bikes=[]
terrain.traverse(m=>{
 if(m.geometry?.userData.parked)bikes.push(m)
 if(m.userData.crop)crops.push(m.userData.crop)
 if(!m.isInstancedMesh&&m.isMesh&&m.material.vertexColors){
   if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
   const s=m.geometry.boundingSphere
   detailMeshes.push({m,c:s.center.clone().applyMatrix4(m.matrixWorld),r:s.radius})
 }
})
const lighting=filmLight(scene,terrain,sky,mobile),renderReel=filmLook(renderer)
let cx=Infinity,cz=Infinity,wide=false
function cull(x=p.x,z=p.z,force=false,shot=false){
 if(!force&&shot===wide&&(cx-x)**2+(cz-z)**2<64)return
 cx=x;cz=z;wide=shot
 if(force)sky.sun.shadow.needsUpdate=true
 for(const m of bikes)m.visible=true
 for(const fn of crops)fn(cx,cz,shot?(game.quality===0?1.1:1.59):game.quality===0?.74:1)
 if(shot)for(const m of bikes)m.visible=false
 for(const {m,c,r} of detailMeshes)m.visible=Math.hypot(cx-c.x,cz-c.z)<r+405
}
await stage(86,'调好车座和镜头…')
const rider=createRider();scene.add(rider.root)
const sim=simulation(colliders),p=sim.state
const shadow=new T.Mesh(new T.PlaneGeometry(1.52,2.92),new T.MeshBasicMaterial({
 map:makeCanvas(128,128,g=>{
   let fill=g.createRadialGradient(64,64,0,64,64,64);fill.addColorStop(0,'#382e21a6')
   fill.addColorStop(.44,'#43342655');fill.addColorStop(1,'#302b2600');g.fillStyle=fill;g.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false,opacity:.7}))
scene.add(shadow)
let lastMenuFrame=-Infinity
function resize(){
 lastMenuFrame=-Infinity
 budget.reset(scene.userData.renderTier)
 const sunShadow=sky.sun.shadow
 const side=mobile?1024:scene.userData.renderTier===2?2048:1536
 sunShadow.mapSize.setScalar(side)
 sunShadow.map?.setSize(side,side)
 sunShadow.needsUpdate=true
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
const spaces=new Map()
const roomDefs={
 library:{name:'图书馆 · 三楼',build:createLibrary},
 classroom:{name:'公一 · 208',build:createClassroom}
}
function getRoom(id){
 if(!spaces.has(id)){
    const def=roomDefs[id]
    spaces.set(id,{...def.build(),name:def.name,id,index:stops.findIndex(p=>p.room===id)})
 }
 return spaces.get(id)
}
const game={camera,renderer,rider,sky,sim,scene,mode:0,zoom:1,orbit:.17,tilt:0,paused:false,closet:false,
 photo:false,tool:false,hidePerson:false,room:null,parked:null,
 walk(value){
   if(!value&&sim.stick.free){
     // Mount along the last walking direction without cutting the view.
     const offset=(this.followYaw??p.yaw)+this.orbit-p.yaw
     this.followYaw=p.yaw
     this.orbit=Math.atan2(Math.sin(offset),Math.cos(offset))
   }
   sim.resetStick()
   p.walking=value;p.cruise=p.boost=false;p.speed=p.steer=0
   rider.setWalking(value);sim.held.clear()
   shadow.scale.set(value?.8:1,value?.47:1,1)
 },
 enter(index){
   const dest=stops[index],id=dest.room
   if(!id)return
   getRoom(id)
   if(!this.room&&nearby(p)?.index===index)this.parked={x:p.x,z:p.z,yaw:p.yaw+Math.PI,walking:p.walking}
   else if(this.room?.id!==id)this.parked={...dest,yaw:dest.yaw+Math.PI}
   this.room=spaces.get(id)
   this.scene=this.room.scene;this.scene.add(rider.root,shadow)
   sim.spawn(this.room.spawn,this.room);this.walk(true);this.resetCam()
 },
 leave(){
   const dest=this.parked
   this.travel(dest)
   if(dest.walking)this.walk(true)
 },
 point(){
   return this.room?.points.map(v=>({...v,d:Math.hypot(p.x-v.x,p.z-v.z)})).sort((a,b)=>a.d-b.d)[0]
 },
 tracking(){
   return this.room?{...this.parked,yaw:p.yaw}:p
 },
 quality:1,time:0,
 resizeQuality(q){
   this.quality=scene.userData.renderTier=q
   cx=Infinity;renderer.shadowMap.enabled=q!==0
   resize()
   try{localStorage.setItem('ride-quality',String(q))}catch{}
 },
 resetCam(){this.followYaw=undefined;this.orbit=this.tilt=0;this.zoom=1;this.mode=0},
 recover(){
   if(this.room){this.enter(this.room.index);return}
   const options=[]
   for(let {p:a,q:b} of segments){
     let dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz||1))
     let x=a[0]+u*dx,z=a[1]+u*dz
     let yaw=Math.atan2(dx,-dz)
     if(Math.cos(p.yaw-yaw)<0)yaw+=Math.PI
     if(!sim.blocked(x,z))options.push({x,z,yaw,d:Math.hypot(p.x-x,p.z-z)})
   }
   this.travel(options.sort((a,b)=>a.d-b.d)[0]||stops[0])
 },
 travel(dest){
   if(this.room){
     this.room=null;this.parked=null;this.scene=scene;scene.add(rider.root,shadow)
   }
   this.walk(false);sim.spawn(dest);this.resetCam();if(dest===stops[0])this.orbit=.17;sim.held.clear()},
 renderShot(aspect=0){
   // Reproject the crop as a full detail render, even on a small phone display.
   const w=innerWidth,h=innerHeight,a=aspect||w/h,ratio=renderer.getPixelRatio()
   const cw=Math.min(w,h*a),ch=Math.min(h,w/a)
   const out=document.createElement('canvas')
   const scale=(mobile?2304:3200)/Math.max(cw,ch)
   out.width=Math.round(cw*scale);out.height=Math.round(ch*scale)
   try{
     scene.userData.stillCapture=true
     sky.sun.shadow.needsUpdate=true
     camera.setViewOffset(w,h,(w-cw)/2,(h-ch)/2,cw,ch)
     renderer.setDrawingBufferSize(out.width,out.height,1)
     game.cameraKit.render(game.scene,camera)
     out.getContext('2d').drawImage(view,0,0)
   }finally{
     scene.userData.stillCapture=false
     camera.clearViewOffset()
     renderer.setDrawingBufferSize(w,h,ratio)
     game.cameraKit.render(game.scene,camera)
   }
   return out
 }
}
try{
 const saved=localStorage.getItem('ride-quality')
 if(saved==='0'||saved==='2')game.resizeQuality(+saved)
}catch{}
game.cameraKit=cameraKit(renderer)
game.life=makeLife(scene,sim)
game.wayfinding=wayfinding(scene)
game.tour=makeTour(game)
game.lens=setupLens(game,scene,shadow,getRoom,cull)
await stage(94,"在中门等你…")
const ui=interfaceUI(game)
const look=new T.Vector3(),focus=new T.Vector3()
const clock=new T.Clock()
let time=0,avg=0,peak=0
let lens=0,lastShot=-1,lastShadow=-1
function draw(raw){
 const dt=Math.min(.09,raw)
 time+=dt;game.time=time
 if(!game.paused){
   const t=game.tour
   // Keep camera cues and library stops at real speed, including on the fast setting.
   const fast=t.cinema&&t.auto&&!t.shot&&!game.room&&!t.waiting?t.pace:1
   const steps=Math.max(1,Math.ceil(dt*fast/.018))
   for(let k=0;k<steps;k++){
     const pace=t.shot||t.waiting?1:fast
     if(!t.advance(dt*pace/steps))sim.step(dt/steps,
       game.followYaw==null&&sim.stick.free?sim.stick.viewYaw:(game.followYaw??p.yaw)+game.orbit)
   }
   if(!t.auto)t.manual()
 }else if(sim.stick.free){
   p.speed=0;p.boost=false
 }
 const {x,z,yaw,speed,steer}=p
 const room=game.room,walk=p.walking,tour=game.tour,trail=tour.route
 const shot=game.homePose?.(time,camera.aspect<.9)??(tour.shot&&!room&&!game.photo&&!game.closet?pose(tour.shot.t,camera.aspect<.9):null)
 const guided=game.tour.auto&&!room&&!game.photo&&!game.closet
 const ground=room?0:height(x,z)+.086
 const dx=Math.sin(yaw),dz=-Math.cos(yaw)
 const slope=room?0:Math.atan(clamp((height(x+dx*.525,z+dz*.525)-height(x-dx*.525,z-dz*.525))/1.05,-.19,.19))
 rider.root.position.set(x,ground,z)
 const resetPose=game.followYaw==null
 const followZoom=follow.mount(game,dt,guided,slope)
 if(!shot)rider.update(game.paused?0:dt,game.paused?0:speed,p.travel,steer,time,p.brake,game,resetPose)
 rider.root.visible=shadow.visible=!game.hidePerson
 rider.root.getObjectByName('Student').visible=game.mode!==1||game.closet||!walk
 if(walk&&game.mode===1&&!game.closet)shadow.visible=false
 shadow.position.set(x,ground+.009,z);shadow.rotation.set(-Math.PI/2+slope,-yaw,0,'YXZ')
 if(Math.abs(speed)>.6&&!game.tool&&!game.photo&&!sim.stick.free&&Math.abs(game.orbit)+Math.abs(game.tilt)>.001){
   game.orbit*=Math.exp(-2*dt);game.tilt*=Math.exp(-2*dt)
 }
 let a=game.followYaw+game.orbit
 const portrait=camera.aspect<.9
 let pitch=game.tilt,gateView=0,facade=0,entryView=0
 if(game.tour.active&&!guided&&!room&&!game.photo&&!game.closet&&game.mode===0&&!game.tool){
   // Widen the opening frame on narrow displays to fit the entrance plaque.
   gateView=Math.exp(-(((game.tour.d-2)/12)**2))*clamp(1-game.tour.off/15)
   pitch+=gateView*.13
 }
 if(guided&&game.mode===0&&!game.tool){
   const d=game.tour.d
   const peak=(mid,width)=>Math.exp(-(((d-mid)/width)**2))
   gateView=peak(2,12)
   facade=peak(trail.gates[2]-10,25)
   entryView=peak(trail.gates[trail.library],4.3)
   a+=.19*peak(82,50)+.27*peak(302,32)-.15*peak(542,40)
   const frameSubject=(tx,tz,weight)=>{
     const delta=Math.atan2(tx-x,z-tz)-a
     a+=Math.atan2(Math.sin(delta),Math.cos(delta))*weight
   }
   frameSubject(0,65,.94*facade)
   if(d<trail.gates[trail.library])frameSubject(0,-23,entryView)
   else {
     // Leave the sign in the same direction as the curve to the lakeside.
     const angle=Math.atan2(Math.sin(a),Math.cos(a))
     if(d<trail.gates[trail.library]+10)a=angle+(Math.PI+.01-angle)*entryView
   }
   pitch+=(portrait?.105:.207)*facade+.175*gateView+.218*entryView
 }
 let fov=(portrait?66:room?61:55)+(portrait?12:7)*gateView+7*facade+10*entryView
 const surge=walk||game.paused?0:clamp((Math.abs(speed)-7)/37)
 lens+=(surge-lens)*(1-Math.exp(-dt*6))
 const heightFactor=portrait?1.08:1
 if(shot){
   camera.position.fromArray(shot.eye)
   look.fromArray(shot.look)
 }else if(game.closet){
   let c=yaw+2.52
   const r=room?2.7:portrait?3.46:3.53
   for(let i=0;i<10;i++){
     const a=yaw+2.52+(i%2?1:-1)*Math.ceil(i/2)*.6
     if([1,2,3,r].every(d=>!sim.blocked(x-Math.sin(a)*d,z+Math.cos(a)*d,true))){c=a;break}
   }
   camera.position.set(x-Math.sin(c)*r,ground+1.45,z+Math.cos(c)*r)
   const shift=portrait?0:.59
   look.set(x+shift*Math.cos(c),ground+(portrait?.48:.97),z+shift*Math.sin(c))
   fov=portrait?54:42
 }else if(game.mode===1){
   const rear=walk?0:sim.boom(x,z,-dx,-dz,.135)
   camera.position.set(x-dx*rear,ground+(walk?1.53:1.44),z-dz*rear)
   look.set(camera.position.x+Math.sin(a)*10,camera.position.y-(walk?1.0:1.6)+pitch*7+(walk?0:slope*7),camera.position.z-Math.cos(a)*10)
   fov=walk?72:77
 }else{
   let radius=(walk?(game.mode===2?5.4:3.64):(game.mode===2?13.2:5.54))*followZoom*heightFactor*(1+.19*lens)
   if(guided&&walk&&game.mode===0)radius*=.89+.76*entryView
   radius+=gateView*(portrait?2.2:1.1)
   let rise=(game.mode===2?(walk?2.25:6.4):.87+.42*lens)*followZoom-pitch*radius
   fov+=follow.place(game,shadow,look,a,pitch,radius,rise,ground,portrait,dt)
 }
 // A cutaway borrows the reel camera and never moves the player or their parked bike.
 const space=shot?.mode===-1?getRoom('library'):room
 game.life.root.visible=!shot
 if(shot){
   rider.root.visible=shadow.visible=false
   focus.fromArray(shot.center)
 }else focus.copy(rider.root.position)
 camera.fov=shot?shot.fov:fov+13*lens
 if(game.photo){
   const kit=game.cameraKit
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(12/kit.focal))*(portrait?1.14:1)
   const newY=clamp(camera.position.y+kit.rise,room?.36:height(camera.position.x,camera.position.z)+.46,room?room.id==='classroom'?4:5.6:100)
   look.y+=newY-camera.position.y;camera.position.y=newY
 }
 camera.filmOffset=shot?.home&&camera.aspect>=.9?-camera.getFilmWidth()*(camera.aspect>1.3?.152:.11):0
 camera.updateProjectionMatrix();camera.lookAt(look)
 if(space)space.update?.(time,shot?4:sky.phase)
 else{
   if(!shot)game.life.update(time,x,z)
   const graded=tour.active&&tour.cinema&&!tour.lightOverride
   const mode=shot?'shot':graded?'ride':'free'
   lighting.update(shot?.mode??(graded?tour.preset:sky.phase),time,focus.x,focus.z,game.quality,mode)
   sky.update(camera,focus,time);landmarks.update?.(time)
   // Reel shots use a fixed shadow volume. Only the camera moves. Reuse
   // that map, but refresh it on cuts, on a new light or on returning to play.
   const id=shot?.i??-1,shadow=sky.sun.shadow
   shadow.autoUpdate=!shot&&game.quality===2
   const shadowInterval=shot?.42:guided?.055:Math.abs(speed)>10?.05:.095
   const lightKey=mode+':'+(graded?tour.preset:sky.phase)
   if(id!==lastShot||lightKey!==game.lastSun||time-lastShadow>shadowInterval||Math.abs(focus.x-(game.lastX??Infinity))+Math.abs(focus.z-(game.lastZ??0))>2.5){
     game.lastSun=lightKey;game.lastX=focus.x;game.lastZ=focus.z
     shadow.needsUpdate=true
     lastShadow=time
   }
   lastShot=id
   scene.userData.cinematic=!!shot
   cull(focus.x,focus.z,false,!!shot)
 }
 ui.tick(dt,time)
 game.wayfinding.update(game,time)
 const stage=space?.scene??scene
 const capture=game.onFrame
 const render=()=>game.photo?game.cameraKit.render(stage,camera):shot&&!mobile&&game.quality>0?renderReel(stage,camera,shot):renderer.render(stage,camera)
 render()
 if(capture){
   game.onFrame=null
   // Render the souvenir at the original display density even while riding
   // at a reduced resolution. Keep the live canvas intact for the recorder.
   const ratio=renderer.getPixelRatio(),still=Math.min(mobile?1.65:2,devicePixelRatio)
   if(shot&&still>ratio){
     try{
       scene.userData.stillCapture=true
       renderer.setDrawingBufferSize(innerWidth,innerHeight,still)
       render();capture(view,shot)
     }finally{
       scene.userData.stillCapture=false
       renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
       render()
     }
   }else capture(view,shot)
 }
 ui.afterRender()
 if(!peak){performance.mark("campus-ready");document.body.classList.add('ready');peak=1}
 if(!document.hidden)avg=avg*.93+raw*.07
}
function frame(now=0){
 const elapsed=clock.getDelta()
 if(!game.manual&&!game.surveying&&(!document.hidden||!peak)){
   const menu=game.paused&&!game.photo&&!game.closet&&(!game.homePose||document.body.classList.contains("inPanel"))
   const live=!menu&&!game.paused&&!game.tour.hold&&!game.onFrame&&!document.body.classList.contains('recording')
   budget.sample(elapsed,live)
   if(!menu||now-lastMenuFrame>=250||game.onFrame){
     try{draw(elapsed)}catch(error){if(__DEV__)throw error;window.campusFailure?.("画面渲染中断，请重新载入。已保存的进度可继续使用。");return}
     lastMenuFrame=menu?now:-Infinity
   }
 }
 requestAnimationFrame(frame)
}
frame()
game.prepareLibrary=preload(renderer,camera,scene,()=>getRoom('library').scene,game)
if(__DEV__&&location.search.includes('qa=1'))window.rideQA={budget,draw,shadow,cull,landmarks,game,stops,ui,roads:campus.roads,stats:()=>({...renderer.info.render,fps:1/avg,colliders:colliders.length}),colliders}
}
startCampus().catch(error=>{window.campusFailure?.('校园启动中断，请检查图形加速后重试。');if(__DEV__)console.error(error)})
