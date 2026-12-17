import {moments} from './momentScenes.js'
import {stops} from './sim.js'
const id='jiageng-ride-v2'
const integer=(v,max,def=0)=>Number.isInteger(v)&&v>=0&&v<=max?v:def
const time=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000?v:0
function validThumb(src){
 if(typeof src!=='string'||src.length>78000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(src))return ''
 try{
   const bytes=atob(src.slice(23))
   if(bytes.length<100||!bytes.endsWith('\xff\xd9'))return ''
   for(let n=2;n<bytes.length-10;){
     if(bytes.charCodeAt(n)!==255)break
     const mark=bytes.charCodeAt(n+1)
     if(mark===192||mark===194){
       const dim=i=>bytes.charCodeAt(n+i)*256+bytes.charCodeAt(n+i+1)
       return dim(5)===155&&dim(7)===236?src:''
     }
     const len=bytes.charCodeAt(n+2)*256+bytes.charCodeAt(n+3)
     if(len<2)break
     n+=2+len
   }
 }catch{}
 return ''
}
function clean(input={}){
 const x=input||{},data={
  // RC3 stored the old left pedal default even when it was never chosen.
  driveLayout:4,mirrorDrive:x.driveLayout!==4||x.mirrorDrive!==false,gender:x.gender==='girl'?'girl':'boy',outfit:integer(x.outfit,2),
  stamps:[],times:{},images:{},moments:{},reel:{},
  phase:integer(x.phase,5),weather:integer(x.weather,2),cycle:x.cycle===true,
  audio:x.audio===true,levels:[65,78,78].map((v,i)=>integer(x.levels?.[i],100,v)),
  pace:[1,1.5,2].includes(x.pace)?x.pace:1,
  last:integer(x.last,15,-1)
 }
 for(let i=0;i<stops.length;i++){
   if(!Array.isArray(x.stamps)||!x.stamps.includes(i))continue
   data.stamps.push(i);data.times[i]=time(x.times?.[i])
   const src=validThumb(x.images?.[i])
   if(src)data.images[i]=src
 }
 for(let i=0;i<moments.length;i++){
   const t=time(x.moments?.[i])
   if(!t)continue
   data.moments[i]=t
   const src=validThumb(x.reel?.[i])
   if(src)data.reel[i]=src
 }
 return data
}
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
export function saved(){
 const current=read(id)
 return clean(Array.isArray(current?.stamps)?current:read('campus-ride-v1'))
}
export function persist(prefs){
 try{localStorage.setItem(id,JSON.stringify(prefs));return true}catch{return false}
}
export function download(name,url){
 const a=document.createElement('a');a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove()
}
export function backup(prefs,game){
 const {tour,quality}=game
 const file={app:'xujc-ride',version:2,prefs:clean(prefs),quality,unlocked:tour.unlocked,photos:tour.photos,lake:read('ride-lake')===1}
 const url=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))
 download('小绿漫游嘉庚_存档_'+Date.now()+'.json',url)
 setTimeout(()=>URL.revokeObjectURL(url),18000)
}
export async function restore(file){
 if(!file||file.size>2500000)throw Error()
 const x=JSON.parse(await file.text())
 if(x?.app!=='xujc-ride'||x.version!==2||!Array.isArray(x.prefs?.stamps)||!['girl','boy'].includes(x.prefs.gender)||!Number.isInteger(x.unlocked)||x.unlocked<0||x.unlocked>16||!Number.isInteger(x.photos)||x.photos<0||x.photos>65535)throw Error()
 const data=clean(x.prefs),count=x.unlocked
 // Merge earned progress. Never discard a later station or a newer local photo.
 const old=saved(),route=read('jiageng-light-v1')
 for(const i of old.stamps){
   if(!data.stamps.includes(i))data.stamps.push(i)
   data.times[i]=Math.min(data.times[i]||Infinity,old.times[i]||Infinity)
   if(!isFinite(data.times[i]))data.times[i]=0
   if(old.images[i])data.images[i]=old.images[i]
 }
 for(const [i,t] of Object.entries(old.moments))data.moments[i]=Math.min(data.moments[i]||Infinity,t)
 Object.assign(data.reel,old.reel)
 if(route?.unlocked>count&&old.last>=0)data.last=old.last
 const merged={unlocked:Math.max(integer(route?.unlocked,16),count),photos:(integer(route?.photos,65535)|(x.photos&((1<<count)-1)))}
 const writes=[[id,JSON.stringify(data)],['jiageng-light-v1',JSON.stringify(merged)],['ride-quality',String(integer(x.quality,2,1))]]
 if(x.lake===true)writes.push(['ride-lake','1'])
 const before=writes.map(([key])=>localStorage.getItem(key))
 let n=0
 try{
   for(const pair of writes){localStorage.setItem(...pair);n++}
 }catch(err){
   while(n>0){
     const key=writes[--n][0]
     if(before[n]==null)localStorage.removeItem(key)
     else localStorage.setItem(key,before[n])
   }
   throw err
 }
}
export function thumb(src){
 const c=document.createElement('canvas')
 c.width=236;c.height=155
 const k=Math.max(c.width/src.width,c.height/src.height)
 const g=c.getContext('2d');g.imageSmoothingQuality='high'
 g.drawImage(src,(236-src.width*k)/2,(155-src.height*k)/2,src.width*k,src.height*k)
 return c.toDataURL('image/jpeg',.78)
}
