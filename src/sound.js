import {filmMusic,freeMusic} from './filmMusic.js'
import {clamp,isPlaza,nearRoad} from './geometry.js'

// All voices are original synthesis. Three independent buses share the same
// output limiter, user mute envelope and recording tap. No device input.
export function sound(){
 let ctx,master,groups,playing=false,timer,score,cinema,phrase,next=0,tour
 let levels=[65,78,78],texture,loops,step=-1,birds=0,coast=0,splash=0,brake=false,impact=0,lastTap=-1
 let mood=0,roomMix=0
 const active=()=>playing&&!document.hidden
 const target=(param,v,t=.055)=>param.setTargetAtTime(v,ctx.currentTime,t)
 function setLevels(values){
   for(let i=0;i<3;i++){
     const n=values?.[i]
     if(Number.isFinite(n))levels[i]=clamp(n,0,100)
     if(groups)target(groups[i].gain,levels[i]*.01,.029)
   }
 }
 function ready(){
   if(!ctx){
     const Context=window.AudioContext||window.webkitAudioContext
     if(!Context)return false
     try{ctx=new Context()}catch{return false}
     const limiter=ctx.createDynamicsCompressor()
     limiter.threshold.value=-9;limiter.knee.value=5;limiter.ratio.value=10
     limiter.attack.value=.002;limiter.release.value=.175
     const mix=ctx.createGain()
     mix.gain.value=.29;mix.connect(limiter)
     groups=levels.map(value=>{
       const gain=ctx.createGain()
       gain.gain.value=value*.01;gain.connect(mix)
       return gain
     })
     master=ctx.createGain();master.gain.value=0
     limiter.connect(master);master.connect(ctx.destination)
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
   return ctx.state!=='closed'
 }
 function route(node,index,pan){
   if(pan&&ctx.createStereoPanner){
     const stereo=ctx.createStereoPanner()
     stereo.pan.value=pan;node.connect(stereo);stereo.connect(groups[index])
   }else node.connect(groups[index])
 }
 function pulse(hz,dur,vol,delay=0,end=hz,bus=2,pan=0,attack=.01){
   if(!ctx||!active()||!levels[bus])return
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay
   osc.frequency.setValueAtTime(hz,t)
   if(end!==hz)osc.frequency.exponentialRampToValueAtTime(end,t+dur*.77)
   osc.connect(gain);route(gain,bus,pan)
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.linearRampToValueAtTime(vol,t+attack)
   gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
   osc.start(t);osc.stop(t+dur+.025)
 }
 function bell(){
   if(!active()||!ready())return
   // The hammer and the two slightly detuned strikes have distinct decays.
   pulse(420,.072,.22,0,153)
   for(const d of [0,.128])for(let i=0;i<4;i++){
     const f=(d?1108:1111)*[1,1.014,2.68,4.16][i]
     pulse(f,1.61-i*.32,[.54,.13,.18,.065][i]*(d?.76:1),d,f*.998,2,.09,.004)
   }
 }
 function tap(){
   if(!active()||!ready()||ctx.currentTime-lastTap<.085)return
   lastTap=ctx.currentTime
   pulse(590,.113,.116,0,445);pulse(884,.10,.042,.008,665)
 }
 function fadeMusic(){
   if(!score)return
   const old=score
   target(old.gain,0,.062)
   setTimeout(()=>old.disconnect(),580)
   phrase=score=null
 }
 function schedule(){
   if(!active()){fadeMusic();return}
   const filmed=!!tour?.active&&tour.kind==='cinema',now=ctx.currentTime
   if(!score||cinema!==filmed){
     fadeMusic();cinema=filmed
     score=ctx.createGain();score.connect(groups[0])
     score.gain.value=0;target(score.gain,1,.09)
     phrase=filmed?filmMusic(ctx):freeMusic(ctx)
     next=now+.035
   }
   if(next>now+.21)return
   next=Math.max(next,now+.017)
   if(cinema){phrase(score,next,tour.passed);next+=4}
   else next+=phrase(score,next,mood,roomMix)
 }
 function field(){
   // Distinct playback rates and offsets keep the noise beds out of phase.
   texture=ctx.createBuffer(1,Math.floor(ctx.sampleRate*4.7),ctx.sampleRate)
   const data=texture.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   function loop(bus,hz,q,rate,pan=0){
     const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
     src.buffer=texture;src.loop=true;src.playbackRate.value=rate
     filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0
     src.connect(filter);filter.connect(gain);route(gain,bus,pan)
     src.start(0,Math.random()*3)
     return (level,freq,lag=.16)=>{
        target(gain.gain,level,lag)
        if(freq)target(filter.frequency,freq,lag)
     }
   }
   loops=[loop(2,460,.8,.89),loop(1,950,.57,1.04,-.31),loop(1,1920,.7,.83,.34),
     loop(1,1730,.65,.96,-.18),loop(2,620,4,.94),loop(1,340,1.1,.68,.18)]
 }
 function silence(){
   if(!ctx)return
   target(master.gain,0,.028)
   fadeMusic()
   for(const voice of loops||[])voice(0,0,.04)
 }
 function start(){
   target(master.gain,1,.045);schedule()
 }
 document.addEventListener('visibilitychange',()=>{
   if(!playing)return
   if(document.hidden)silence()
   else if(ready())start()
 })
 function ambience(game,t){
   tour=game.tour
   if(!ctx||!active())return
   if(!loops)field()
   const now=ctx.currentTime,s=game.sim.state,speed=Math.abs(s.speed),x=s.x,z=s.z
   const inside=!!game.room||tour?.shot?.index===4
   const still=game.paused||tour?.hold||!!tour?.shot
   const fall=(u,v,r)=>Math.max(0,1-Math.hypot(x-u,z-v)/r)
   const lake=Math.max(fall(0,-79,80),fall(650,-74,91),fall(-237,-535,72),fall(137,-163,57))
   const fountain=fall(0,176,53),trees=fall(-204,clamp(z,-27,220),28)
   const night=game.scene.userData.atmosphere?.night.value||0
   const roll=still||s.walking?0:Math.min(1,speed*.072)
   const surface=roll?nearRoad(x,z):null,wood=surface?.road?.id===-35
   const gravel=surface&&surface.d>1&&!isPlaza(x,z),gust=.74+.14*Math.sin(.62*t)+.11*Math.sin(t*1.13)
   mood=night
   roomMix=inside?1:0
   const [road,wind,leaves,water,rub,room]=loops
   road((wood?.15:gravel?.23:.125)*roll,(wood?123:gravel?505:270)+390*roll)
   wind(inside?.006:(.043+.053*roll)*gust,330+225*gust+roll*189)
   leaves(inside?.003:(.024+.062*trees)*gust*(1-.49*night),1370+650*gust)
   water(inside?0:(lake*.15+fountain*.21)*(.8+.19*Math.sin(t*1.62)),1100+390*gust,.31)
   const stopping=!!s.brake&&roll>.018
   rub(stopping?.26*roll:0,720+630*roll,.043)
   room(inside?.033:.006,inside?270:487)
   if(!still){
     if(stopping&&!brake)pulse(720+roll*340,.26,.035+.074*roll,0,335)
     if(s.impact>.3&&now>impact){
       impact=now+.6
       pulse(195,.235,.31*s.impact,0,60);pulse(659,.14,.16*s.impact,.011,347)
     }
     if(roll>.15&&now>coast&&(s.coast||wood)){
       coast=now+Math.max(.112,.26-roll*.156)
       pulse(wood?172:856,.076,wood?.1:.038,0,wood?110:518)
     }
     if(s.walking&&speed>.2&&Math.floor(s.steps/(speed>4?1.085:.76))!==step){
       step=Math.floor(s.steps/(speed>4?1.085:.76))
       const f=step%2?172:183,pan=step%2?.135:-.135
       pulse(f,.166,.277,0,78,2,pan)
       pulse(476,.13,.076,.018,213,2,pan)
       if(inside){
         const delay=game.room?.id==='library'?.104:.061
         pulse(f*.95,.32,.094,delay,92,2,-pan*3)
         pulse(404,.294,.031,delay*1.54,237,2,pan*3)
       }
     }
   }
   brake=stopping
   if(!inside&&lake>.13&&now>splash){
     splash=now+1+Math.random()*2.2
     const f=305+Math.random()*178
     pulse(f,.27,lake*.055,0,f*1.73,1,-.32,.037)
     pulse(f*.81,.34,lake*.04,.11,f*1.21,1,.23,.049)
   }
   if(!inside&&now>birds&&speed<14){
     birds=now+7+Math.random()*9
     const pan=Math.random()*1.3-.65
     if(night<.63){
       const pitch=1490+580*Math.random()
       for(let i=0;i<3;i++){
         const f=pitch*(i===1?1.22:1)
         pulse(f,.21,.041,.18*i,f*(i===1?.78:1.51),1,pan,.044)
       }
     }else for(let i=0;i<5;i++)pulse(3350,.103,.012,i*.114,3540,1,pan,.025)
   }
 }
 return {setLevels,tap,bell,ambience,
   capture(){
     if(!ready()||!ctx.createMediaStreamDestination)return null
     const dest=ctx.createMediaStreamDestination()
     master.connect(dest)
     return {track:dest.stream.getAudioTracks()[0],dispose:()=>master.disconnect(dest)}
   },
   stamp(){[587,740,880].forEach((f,i)=>pulse(f,.62,.33,.092*i))},
   toggle(){
     if(!ready())return false
     playing=!playing
     if(playing){start();timer=setInterval(schedule,85)}
     else{clearInterval(timer);silence()}
     return playing
   }
 }
}
