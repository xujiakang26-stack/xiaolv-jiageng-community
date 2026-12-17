import * as T from 'three'
import {pose,VFOV} from './geoShots.js'
import {rideHeight} from './geometry.js'
// Render the shot without moving the visitor, logging a stamp or modifying the player's pose.
export function setupLens(game,world,shadow,getRoom,cull){
 const camera=new T.PerspectiveCamera(VFOV,4/3,.08,2350)
 const size=new T.Vector2(),pin=new T.Group()
 let selected=null
 const flat=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
 const arrow=new T.Shape()
 arrow.moveTo(0,4.2);arrow.lineTo(-1.1,1.75);arrow.lineTo(0,2.35);arrow.lineTo(1.1,1.75)
 const head=new T.Mesh(new T.ShapeGeometry(arrow),flat(0xff762b,.95))
 head.rotation.x=-Math.PI/2;head.position.y=.2;pin.add(head)
 const ring=new T.Mesh(new T.RingGeometry(1.03,1.39,64),flat(0xff782a,.98))
 ring.rotation.x=-Math.PI/2;ring.position.y=.16;pin.add(ring)
 const glow=new T.Mesh(new T.CylinderGeometry(.64,1.04,5.2,32,1,true),flat(0xffb343,.33))
 glow.position.y=2.64;pin.add(glow)
 const setPin=p=>{
   pin.removeFromParent();selected=p
   if(!p)return
   pin.position.set(p.x,p.room?0:rideHeight(p.x,p.z),p.z)
   pin.scale.setScalar(p.room?.31:1)
   pin.rotation.y=-Math.atan2(p.tx-p.x,p.z-p.tz)
   const where=p.room?getRoom(p.room).scene:world
   where.add(pin)
 }
 function render(point,width=1440,type='jpeg',quality=.93){
   const p=pose(point),{renderer,rider}=game
   const scene=p.room?getRoom(p.room).scene:world
   const height=width*3/4
   camera.position.set(p.x,p.y,p.z)
   camera.lookAt(p.tx,p.lookY,p.tz)
   const person=rider.root.visible,dark=shadow.visible,arrows=game.wayfinding.mesh.visible
   const ratio=renderer.getPixelRatio()
   renderer.getSize(size)
   game.wayfinding.mesh.visible=game.life.root.visible=pin.visible=rider.root.visible=shadow.visible=false
   try{
     world.userData.stillCapture=true
     if(!p.room){cull(p.x,p.z,true);game.sky.update(camera,camera.position,game.time)}
     renderer.setDrawingBufferSize(width,height,1)
     renderer.render(scene,camera)
     return renderer.domElement.toDataURL('image/'+type,quality)
   }finally{
     world.userData.stillCapture=false
     renderer.setDrawingBufferSize(size.x,size.y,ratio)
     rider.root.visible=person;shadow.visible=dark;game.life.root.visible=pin.visible=true;game.wayfinding.mesh.visible=arrows
     if(!game.room){
       cull(game.sim.state.x,game.sim.state.z,true)
       game.sky.update(game.camera,rider.root.position,game.time)
     }
     renderer.render(game.scene,game.camera)
   }
 }
 return {render,setPin,get pin(){return selected},check(p){return p.room?getRoom(p.room).blocked(p.x,p.z):game.sim.outdoorBlocked(p.x,p.z)}}
}

