import * as T from 'three'

// The ids of daylight, sunset and twilight match the v1 photo tool.
// Each list contains sky, horizon, fog, sun, sky bounce, ground bounce,
// cloud rim light, mountains and water in sRGB. All mixing is linear-light.
const grades=[
 [[0x347ac3,0xcfe6ef,0xc9dbdf,0xffedd5,0xd8edff,0xf4d8c1,0xfffaf3,0x3c696c,0x316965],2.58,1.54,-.84,1.14,.81,.00166,0,0,0],
 [[0x445f9b,0xffbf80,0xf9ba8a,0xffb36a,0xc2d1ff,0xf2c5a0,0xffc88f,0x6b5c7a,0x35496a],2.88,1.34,.34,.18,-1,.0021,.32,0,1],
 [[0x1a2859,0xe59e9d,0xaf97b6,0xffc0a9,0x96bcff,0xba95c8,0xecafac,0x3c477d,0x2b4465],.74,1.39,.52,.12,-1,.00235,.85,.28,.55],
 [[0x5998c1,0xffdfbd,0xefdbcc,0xffd59e,0xc2dafe,0xfde1c8,0xffe6c4,0x637481,0x407674],2.64,1.43,-.38,.34,1,.00248,.03,0,.42],
 [[0x387bc2,0xffe7c9,0xe5d3b8,0xffd69e,0xe5edff,0xffcc9f,0xfff6dc,0x526878,0x355f63],2.91,1.49,-.78,.84,-.69,.00162,0,0,.2],
 [[0x080e2e,0x425f90,0x385585,0x9cbdff,0x82a8ea,0xa68891,0x7585b7,0x15264b,0x102443],.49,.86,-.51,.67,-.95,.00212,1,1,0]
].map(([rgb,sun,amb,x,y,z,fog,glow,night,dusk])=>({
 rgb:rgb.map(hex=>new T.Color(hex)),sun,amb,fog,glow,night,dusk,
 az:Math.atan2(x,z),alt:Math.atan2(y,Math.hypot(x,z))
}))
const sequence=[3,0,4,1,2,5]
const bandSeconds=120
export function sunCycle(scene,air,sun,hemi){
 const palette=[air.zenith.value,air.haze.value,air.fogTint.value,sun.color,hemi.color,hemi.groundColor,air.halo.value,air.hill.value,air.lakeTint.value]
 const cloudTone=new T.Color(),dir=air.sunDir.value
 let hour=1,weather=0,auto=false
 const phase=()=>sequence[Math.round(hour)%6]
 function apply(){
   const i=Math.floor(hour),a=grades[sequence[i]],b=grades[sequence[(i+1)%6]]
   const x=hour-i,k=x*x*(3-2*x),mix=(u,v)=>u+(v-u)*k
   for(let n=0;n<palette.length;n++)palette[n].lerpColors(a.rgb[n],b.rgb[n],k)
   const delta=b.az-a.az,az=a.az+Math.atan2(Math.sin(delta),Math.cos(delta))*k
   const altitude=mix(a.alt,b.alt),t=Math.cos(altitude)
   dir.set(t*Math.sin(az),Math.sin(altitude),t*Math.cos(az))
   const night=air.night.value=mix(a.night,b.night)
   air.lampGlow.value=mix(a.glow,b.glow)
   air.dusk.value=mix(a.dusk,b.dusk)
   const cloud=air.cloud.value=weather===1?1:weather===2?.57:0
   const mist=air.mist.value=weather===2?1:0
   const attenuation=1-.65*cloud-.19*mist
   sun.intensity=mix(a.sun,b.sun)*attenuation
   hemi.intensity=mix(a.amb,b.amb)*(1+.18*cloud+.06*mist)
   scene.fog.density=mix(a.fog,b.fog)+.00073*cloud+.0045*mist
   if(weather){
     cloudTone.copy(air.haze.value).lerp(air.zenith.value,.29)
     cloudTone.lerp(air.fogTint.value,.4).multiplyScalar(.88)
     air.zenith.value.lerp(cloudTone,cloud*.48+mist*.35)
     air.haze.value.lerp(cloudTone,.4*cloud+.42*mist)
     air.halo.value.lerp(cloudTone,.51*cloud+.49*mist)
     air.lakeTint.value.lerp(cloudTone,.064*cloud+.081*mist)
     air.fogTint.value.lerp(cloudTone,.48*mist+.37*cloud)
     air.hill.value.lerp(air.fogTint.value,.19*cloud+.63*mist)
     sun.color.lerp(hemi.color,.41*cloud+.14*mist)
     hemi.color.lerp(air.halo.value,.17*cloud*(1-night))
   }
   scene.fog.color.copy(air.fogTint.value)
 }
 apply()
 return {
   set(id){const index=sequence.indexOf(id);if(index>=0){hour=index;apply()}},
   setWeather(id){if(Number.isInteger(id)&&id>=0&&id<=2){weather=id;apply()}},
   get phase(){return phase()},
   get weather(){return weather},
   set auto(v){auto=!!v},get auto(){return auto},
   advance(dt){
     if(!auto||dt<=0)return
     hour=(hour+dt/bandSeconds)%6
     apply()
   },
   restore:apply,
   sun,hemi
 }
}

