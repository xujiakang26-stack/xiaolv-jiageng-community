import * as T from 'three'
import {afterglow} from './afterglow.js'
import {stageLight} from '../tools/cinema/stage.js'
import {evening} from '../tools/cinema/lake.js'

// The seven exterior setups from 光落嘉庚, in linear light for time interpolation.
// The original sky owns the directional light, hemisphere and water uniforms.
const presets=[
 [0x4c8bc4,0xffe1bc,0xffd296,0xffddab,2.85,0xd4e8ff,0xffdbc0,1.45,-.79,.54,.82,0x486e76],
 [0x2776b9,0xe2f1f9,0xfff7e1,0xffe8c1,2.66,0xd7edff,0xffdfbf,1.58,-.87,.87,.89,0x42757c],
 [0x337cbe,0xdfeaed,0xfff9ec,0xffe6c3,2.73,0xd5eaff,0xffdaba,1.62,.73,.68,1,0x3c6e74],
 [0x5683b5,0xffdeba,0xffdda7,0xffcc91,3.06,0xe5edff,0xffc896,1.43,.86,.5,-.64,0x526576],
 [0x445b96,0xffc18e,0xffca94,0xffbc76,3.15,0xcad4fa,0xffbf90,1.42,.27,.19,-1,0x565883],
 [0x273069,0xf09283,0xf0a990,0xffaf71,1.15,0x90b0f6,0xf29796,1.1,-.63,.28,-.85,0x414373],
 [0x253a78,0xffa17c,0xffc089,0xffb071,1.86,0xadbeff,0xe6afab,1.23,.69,.24,-1,0x69638f]
].map(([zen,haze,halo,warm,intensity,upper,lower,ambient,x,y,z,hill],n)=>({
 colors:[zen,haze,halo,hill,n<4?0x376965:0x344d63,warm,upper,lower].map(v=>new T.Color(v)),
 dir:new T.Vector3(x,y,z).normalize(),intensity,ambient,fog:n===5?.00235:.00142
}))

// Drive the film's articulated egrets along a closed flight path over 栖霞湖.
// One batch for all window panes; body, beak, feet and four wing sections
// are instanced across the flock, including in the lake's reflection pass.
function lakeside(scene){
 const rig=new T.Group(),animate=evening(rig),root=rig.children[0]
 const panes=root.children.filter(o=>o.isMesh),bodies=root.children.filter(o=>o.isGroup)
 const windows=new T.InstancedMesh(panes[0].geometry,new T.MeshBasicMaterial({side:T.DoubleSide}),panes.length)
 windows.name='图书馆 · 窗灯'
 panes.forEach((o,i)=>{o.updateMatrix();windows.setMatrixAt(i,o.matrix);windows.setColorAt(i,o.material.color)})
 scene.add(windows)
 const flock=new T.Group()
 flock.name='栖霞湖 · 白鹭'
 scene.add(flock)
 const parts=new Map()
 for(const bird of bodies){
   let wing=0
   bird.traverse(o=>{
     if(!o.isMesh)return
     const key=o.geometry.type==='SphereGeometry'?o.material:wing++
     if(!parts.has(key))parts.set(key,[])
     parts.get(key).push(o)
   })
 }
 for(const body of bodies)body.scale.setScalar(1.12)
 const groups=[...parts.values()].map(nodes=>{
   const first=nodes[0]
   const batch=new T.InstancedMesh(first.geometry,first.material,nodes.length)
   // Moving poses must not inherit a bounding sphere from an earlier pass.
   batch.frustumCulled=false
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   flock.add(batch)
   return {batch,nodes}
 })
 return (time,near,lit,count)=>{
   windows.visible=!!lit;flock.visible=near
   if(lit)windows.material.color.setScalar(.34+.59*lit)
   if(!near)return
   animate({i:19,dt:time})
   for(let i=0;i<count;i++){
     const bird=bodies[i]
     const u=.211*time-.063*i
     const a=64+2.1*(i%3),b=30+2.1*(i%3)
     const sn=Math.sin(u),cs=Math.cos(u)
     bird.position.set(-14-a*sn,6.7+2.57*cs+1.56*Math.sin(u*2+i*1.63)+.11*Math.cos(10.2*time+i*1.47),-122-b*cs)
     bird.rotation.set(.17+.05*Math.sin(2*u),Math.atan2(b*sn,a*cs),.035*Math.cos(2*u+i*1.63),'YXZ')
     bird.updateMatrixWorld(true)
   }
   for(const {batch,nodes} of groups){
     batch.count=count*(nodes.length/bodies.length)
     for(let i=0;i<batch.count;i++)batch.setMatrixAt(i,nodes[i].matrixWorld)
     batch.instanceMatrix.needsUpdate=true
   }
 }
}

export function filmLight(scene,terrain,sky,mobile=false){
 const {sun,hemi}=sky,air=scene.userData.atmosphere
 const colors=[air.zenith.value,air.haze.value,air.halo.value,air.hill.value,air.lakeTint.value,sun.color,hemi.color,hemi.groundColor]
 const direction=new T.Vector3()
 const frustum=sun.shadow.camera
 const radius0=frustum.right
 // Register the lamps and flock before the idle shader pass, while still hidden.
 const stage=stageLight(terrain),lake=lakeside(scene),glow=afterglow(terrain,air)
 stage(0,false);lake(0,false,false,0)
 let previous='',last=0,px=0,pz=0
 function shadowRange(r){
   if(frustum.right===r)return
   Object.assign(frustum,{left:-r,right:r,bottom:-r,top:r})
   frustum.updateProjectionMatrix()
 }
 function reset(){
   if(previous==='ride'||previous==='shot')sky.restore()
   shadowRange(radius0)
   stage(0,false)
   lake(0,false,false,0)
   previous=''
 }
 function update(preset,time,x,z,quality,mode){
   const free=mode==='free',shot=mode==='shot'
   if(!free&&!presets[preset]){reset();return}
   const low=quality===0||mobile&&quality!==2
   if(free){
     if(previous&&previous!=='free')reset()
     if(previous==='free')sky.advance(Math.min(.1,time-last))
   }else{
     const p=presets[preset],dt=time-last
     air.night.value=air.mist.value=air.cloud.value=0
     const snap=shot||previous!=='ride'||dt<0||Math.hypot(x-px,z-pz)>45
     const f=snap?1:1-Math.exp(-dt/1.28)
     air.dusk.value+=((preset>=4?.93:0)-air.dusk.value)*f
     air.lampGlow.value+=((preset===5?.94:preset>=4?.55:0)-air.lampGlow.value)*f
     for(let i=0;i<colors.length;i++)colors[i].lerp(p.colors[i],f)
     direction.lerp(p.dir,f)
     air.sunDir.value.copy(direction).normalize()
     sun.intensity+=(p.intensity-sun.intensity)*f
     hemi.intensity+=(p.ambient-hemi.intensity)*f
     scene.fog.density+=(p.fog-scene.fog.density)*f
     scene.fog.color.copy(air.haze.value)
     air.fogTint.value.copy(scene.fog.color)
     shadowRange(shot?(low?58:86):radius0)
   }
   const twilight=air.lampGlow.value>.18
   if(glow)glow.visible=air.lampGlow.value>.04
   terrain.userData.streetLamp?.color.setScalar(.55+.9*air.lampGlow.value)
   const showStage=twilight&&Math.hypot(x+235,z+496)<(low?178:315)
   stage(time,showStage)
   const near=Math.hypot(x+14,z+122)<(low?160:258)
   const lit=twilight&&Math.hypot(x,z+26)<(low?235:376)
   lake(time,near,lit?air.lampGlow.value:0,low?3:5)
   previous=mode;last=time;px=x;pz=z
 }
 return {update,reset}
}
