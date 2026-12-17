import {rideHeight} from './geometry.js'
export const HFOV=69, eye=1.55
export const VFOV=360/Math.PI*Math.atan(Math.tan(HFOV*Math.PI/360)*.75)
export function position(x,z){
 return {lat:+(24.369505+x/110770).toFixed(6),lon:+(118.042534+z/101450).toFixed(6)}
}
export const compass=(deg,room)=>(room?['正前','右前','右侧','右后','背后','左后','左侧','左前']:['北','东北','东','东南','南','西南','西','西北'])[Math.round(deg/45)%8]
export const indoorFront=room=>room==='library'?'双梯':'投影墙'
export function pose(p){
 const dx=p.tx-p.x,dz=p.tz-p.z,d=Math.hypot(dx,dz)
 const ground=p.room?0:rideHeight(p.x,p.z),target=p.room?0:rideHeight(p.tx,p.tz)
 const y=ground+eye,lookY=target+p.ty
 const heading=(Math.atan2(p.room?dx:dz,p.room?-dz:dx)*180/Math.PI+360)%360
 const angle=Math.round(heading)%360,pitch=Math.round(Math.atan2(lookY-y,d)*180/Math.PI)
 return {...p,y,lookY,heading,angle,pitch,dir:compass(angle,p.room),
   elevation:pitch===0?'平视':(pitch>0?'上仰 ':'下俯 ')+Math.abs(pitch)+'°',
   distance:d<10?d.toFixed(1):String(Math.round(d)),...(p.room?{}:position(p.x,p.z))}
}
export const zoneOrder=['广场与校门','主楼群','图书馆三楼','公一','公一208','教学与实验楼','生活与文体楼','湖桥与广场','运动场外围','校道与路口','中区宿舍外围','北区宿舍外围','南区宿舍外围']
export function sortPoints(a,b){
 return zoneOrder.indexOf(a.zone)-zoneOrder.indexOf(b.zone)||a.id.localeCompare(b.id)
}

