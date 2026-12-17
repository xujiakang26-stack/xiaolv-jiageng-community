import * as T from 'three'
import {clamp} from './geometry.js'

// Two-way loops use the carriageways, separate from the footpaths.
// x, near z, far z, turning radius, speed, distance offset, outfit, altitude.
export const rides=[
 [-204.1,13,208,3.68,4.15,39,2,.057],
 [-204.1,13,208,3.68,4.15,208,4,.057],
 [-204.1,13,208,3.68,4.15,317,0,.057],
 [216,16,207,2.83,3.88,26,3,.05],
 [216,16,207,2.83,3.88,197,5,.05]
]
export function orbit(path,t,state){
 const [x,z0,z1,r,speed,offset]=path,length=z1-z0,turn=Math.PI*r
 const lap=length+turn,beat=t*speed+offset,leg=beat%(lap*2),d=leg%lap
 const u=Math.max(0,(d-length)/r)
 const s=leg<lap?1:-1
 const dir=s*Math.cos(u)
 state.x=x-r*dir
 state.z=(s>0?z0:z1)+s*(Math.min(d,length)+r*Math.sin(u))
 state.angle=u+(s===1?0:Math.PI)
 state.lean=-.14*Math.sin(u)
 state.beat=beat*1.29
}

// The additional students use the same instanced limbs and fabric as pedestrians.
// Rim and tyre share a single draw call for every bicycle in the neighbourhood.
export function cycles(batch,mat,part,ball,limb){
 const rims=batch(new T.TorusGeometry(.286,.033,5,24).rotateY(Math.PI/2),mat,rides.length*4)
 const dark=0x273238,silver=0xc3c4ad,green=0x179d68
 function rod(x,y,z,u,v,r,c){
   part(limb,x,(y+u)*.5,(z+v)*.5,r,Math.hypot(u-y,v-z)+r*.57,r,c,Math.atan2(v-z,u-y))
 }
 function frame(q,near){
   for(const sign of [-1,1]){
     const z=sign*.519
     part(rims,0,.319,z,1,1,1,dark)
     part(rims,0,.319,z,.8,.884,.884,silver)
     part(ball,0,.319,z,.129,.11,.11,dark)
     if(near)for(let j=0;j<4;j++)part(limb,0,.319,z,.008,.545,.008,silver,q.beat*2.43+j*.785398)
   }
   rod(0,.32,-.52,.36,.031,.063,green)
   rod(0,.32,-.52,.764,-.146,.045,green)
   rod(0,.36,.031,.847,-.163,.066,green)
   rod(0,.36,.031,.683,.389,.108,green)
   rod(0,.32,.52,1.074,.334,.054,green)
   rod(0,.54,-.06,.81,.389,.041,green)
   part(ball,0,.824,-.158,.218,.108,.283,dark)
   part(limb,0,1.077,.344,.036,.532,.036,dark,0,Math.PI*.5)
   part(limb,0,.83,.566,.36,.255,.295,0x48555a)
   part(ball,0,.867,.695,.104,.103,.062,0xffefb2)
 }
 function side(s,q,shirt,pants,skin,white){
   const a=q.beat, x=s*.147
   // The pelvis is .26 m above and .145 m behind a walker's origin.
   const fy=.14+s*Math.sin(a)*.149,fz=.193+s*Math.cos(a)*.149
   const dy=.668-fy,dz=fz+.01,d=Math.hypot(dy,dz)
   const knee=Math.sqrt(Math.max(.002,.371**2-(d*.5)**2))
   const ky=fy+dy*.5+dz/d*knee,kz=fz*.5+dy/d*knee
   rod(x,.67,-.01,ky,kz,.175,pants)
   rod(x,ky,kz,fy,fz,.163,pants)
   part(ball,x,fy-.025,fz+.034,.156,.12,.262,white)
   rod(s*.24,1.088,.049,.882,.219,.142,shirt)
   rod(s*.249,.882,.219,.823,.466,.102,skin)
   part(ball,s*.248,.821,.467,.115,.108,.121,skin)
 }
 return {rims,frame,side}
}

// The path never changes. Deviate to the side, checking the same static
// footprint grid as the human player. A look-ahead point starts the sidestep
// before the rider reaches the pedestrian. Avoidance is non-blocking.
export function sidestep(actor,index,group,sim,x,z,dt){
 const bike=actor.riding,span=bike?1.52:1.16
 // Pedestrians pivot at a path end. Keep their offset perpendicular to the
 // fixed path, not their changing gaze, so a turn cannot swap sidewalks.
 const basis=bike?actor.angle:actor.axis
 const tx=Math.sin(basis),tz=Math.cos(basis)
 const rider=sim.state,ahead=clamp(rider.speed*.48,-2,8)
 const dx=x-actor.x,dz=z-actor.z
 const ax=Math.sin(rider.yaw)*ahead,az=-Math.cos(rider.yaw)*ahead
 const u=clamp(-(dx*ax+dz*az)/(ax*ax+az*az+.001))
 const ex=dx+u*ax,ez=dz+u*az
 const d=Math.hypot(ex,ez)
 let shift=0
 if(d<4.4){
   const prev=actor.sign,side=ex*tz-ez*tx
   const sign=Math.abs(side)>.47?-Math.sign(side):(prev||(side>.005?-1:1))
   actor.sign=sign
   shift=sign*span*clamp((4.4-d)*.45)*clamp(2.15-Math.abs(side))
 }else actor.sign=0
 let avoid=actor.offset+(shift-actor.offset)*(1-Math.exp(-dt*7.5))
 const near=Math.min(1.75,span)
 for(let j=0;j<index;j++){
   const o=group[j]
   if(!o.visible||Math.abs(o.x-actor.x)>3.2||Math.abs(o.z-actor.z)>3.2)continue
   const ex=actor.x-o.x,ez=actor.z-o.z,side=ex*tz-ez*tx
   const clearance=(o.riding||bike)?1.2:.82
   if(Math.abs(ex*tx+ez*tz)>clearance)continue
   if(Math.abs(side+avoid)<clearance){
     const separation=side+o.offset
     avoid=clamp((separation>0?clearance:-clearance)-side,-near,near)
   }
 }
 if(Math.abs(avoid)>.01){
   const blocked=dist=>sim.outdoorBlocked(actor.x+dist*tz,actor.z-dist*tx)
   if(blocked(avoid)){
     if(!blocked(-avoid)){avoid=-avoid;actor.sign=Math.sign(avoid)}
     else avoid=0
   }
   actor.x+=avoid*tz;actor.z-=avoid*tx
 }
 actor.offset=avoid
}

