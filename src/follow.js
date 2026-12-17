// A physical camera boom in metres. Compress immediately at an obstruction
// and damp the release. The chase camera lags heading, never the vehicle's
// translation, so even a very fast boost keeps the avatar centred.
import {clamp,nearRoad,rideHeight as height,smooth} from './geometry.js'
const approach=(n,target,h)=>n+(target-n)*(1-Math.exp(-h))
function newRig(){
 let boom,mode,lean=0,wheelSlope=0,zoom=1,first=false
 return {
   mount(game,dt,guided,slope){
     const {sim:{state:s},rider,room}=game
     const pace=Math.abs(s.speed),walk=s.walking,reset=game.followYaw==null
     if(reset||mode!==game.mode){boom=undefined;first=false;mode=game.mode;zoom=game.zoom}
     zoom=game.photo||game.tool?game.zoom:approach(zoom,game.zoom,dt*14)
     const target=-s.steer*clamp(s.speed*.18,-1,1)*(.16+.16*clamp(pace/17))
     lean=reset||walk?0:approach(lean,target,dt*10)
     wheelSlope=reset||walk?0:approach(wheelSlope,slope,dt*23)
     rider.root.rotation.set(wheelSlope,-s.yaw,lean,'YXZ')
     // Translation follows the walker as usual. Rotating the boom with
     // the walker would feed the joystick's own heading back into it.
     if(walk&&game.sim.stick.free&&!guided){
       game.followYaw??=game.sim.stick.viewYaw-game.orbit
       return zoom
     }
     const turn=s.yaw-(game.followYaw??s.yaw)
     const rate=guided?(walk?6.8:5.5):walk?13:9.3+2.4*clamp(pace/15)
     game.followYaw=game.mode===1&&!guided||game.photo||reset?s.yaw:
       game.followYaw+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-rate*dt))
     return zoom
   },
   place(game,shadow,look,a,pitch,radius,rise,ground,portrait,dt){
     const {sim,room,camera,rider}=game,{x,z,walking:walk}=sim.state
     const high=game.mode===2,sx=Math.sin(a),cz=Math.cos(a)
     const allowed=sim.boom(x,z,-sx,cz,radius)
     // Extend the arm over ~0.35s once the obstruction is clear.
     if(boom===undefined||game.photo)boom=allowed
     boom=Math.min(allowed,approach(boom,allowed,dt*(game.tool?16:8)))
     const camX=x-sx*boom,camZ=z+cz*boom
     let eye=Math.max(.47,rise*(boom/radius)+1.24)
     if(!room&&x< -600&&nearRoad(camX,camZ).road?.tunnel)eye=Math.min(eye,4.82)
     if(!room&&Math.abs(x)<86&&z>42&&z<83)eye=Math.min(eye,3.18)
     // Keep an unobstructed sight line in tight stacks and near facades.
     // At a wall the camera becomes an eye-level first-person view. The
     // small deadband prevents toggling while sliding across a pillar.
     const close=1-smooth((boom-.82)/1.22)
     first=boom<(first?1.13:.95)
     if(first){
       rider.root.visible=shadow.visible=false
     }
     eye+=close*(1.54-eye)
     if(room)eye=clamp(eye,.45,room.id==='classroom'?4.14:Math.abs(camX)>8.8||Math.abs(camZ)>14.8?3.25:5.65)
     const y=room?eye:Math.max(ground+eye,height(camX,camZ)+.48)
     camera.position.set(camX,y,camZ)
     let offset=walk?(high?1.08:room?.id==='library'?1.74:1.51)+(portrait?.16:0):
       (high?1.35:Math.min(1.99,1.22+boom*.14))+(portrait?.32:0)
     if(!walk&&!high&&!portrait&&!game.photo)offset-=.48*smooth((.96-zoom)/.45)
     look.set(x+sx*5*close,ground+offset+(1.28+pitch*4-offset)*close,z-cz*5*close)
     return 9*close
   }
 }
}
export const follow=newRig()
