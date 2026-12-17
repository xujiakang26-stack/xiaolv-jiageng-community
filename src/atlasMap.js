import {campus,bounds,TAU,clamp} from './geometry.js'
import {indoorFront} from './geoShots.js'
const ink='#0e3e36',jade='#06765d',orange='#dd4918'
const footprints=campus.buildings.map((p,i)=>({...p,...bounds(p.pts),
 label:p.name?.replace('厦门大学嘉庚学院图书馆 主楼群3号楼','主三 · 图书馆').replace('主楼群','主').replace('号楼','').replace('公共教学楼1','公一')||((p.pts[0][0]<-350?'S':p.pts[0][0]>690?'N':'C')+String(i+1).padStart(2,'0'))}))
export function focus(p,w,h){
 const dx=(p.tx-p.x),dz=p.tz-p.z
 const longView=Math.min(
    w/Math.max(p.room?11:84,1.65*Math.abs(p.room?dx:dz)+1),
    h/Math.max(p.room?8:64,1.75*Math.abs(p.room?dz:dx)+1),
    Math.min(w,h)/(p.room?(p.room==='library'?21:16):p.id==='A01'?182:162))
 // Near doorways and column bases the aim and station must remain visually distinct.
 const closeView=Math.min(63,.22*Math.min(w,h))/Math.max(.01,Math.hypot(dx,dz))
 return {x:p.x+dx*.39,z:p.z+dz*.39,k:Math.max(longView,closeView)}
}
export function chart(canvas,p,points,stats={},state=null,gps=null,mini=false){
 const w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height
 const density=Math.min(2.5,Math.max(1.6,devicePixelRatio||1))
 canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
 const g=canvas.getContext('2d');g.scale(density,density)
 const {x:cx,z:cz,k}=state||focus(p,w,h)
 const project=(x,z)=>p.room?[w/2+(x-cx)*k,h/2+(z-cz)*k]:[w/2+(z-cz)*k,h/2-(x-cx)*k]
 const [x,z]=project(p.x,p.z),[tx,tz]=project(p.tx,p.tz)
 g.lineCap='round';g.lineJoin='round'
 g.fillStyle=p.room?'#e7e9df':'#e3eee0';g.fillRect(0,0,w,h)
 const path=(pts,col,stroke,l=1)=>{
   g.beginPath()
   for(const [i,[a,b]] of pts.entries())g[i?'lineTo':'moveTo'](...project(a,b))
   if(col){g.closePath();g.fillStyle=col;g.fill()}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke()}
 }
 // Keep letters clear of both camera marks and the viewing axis.
 const taken=[],len=Math.hypot(tx-x,tz-z),steps=Math.ceil(len/9)
 if(steps<1500)for(let i=0;steps&&i<=steps;i++)taken.push([x+(tx-x)*i/steps,z+(tz-z)*i/steps,i===0?15:5])
 taken.push([x,clamp(z+(tz>z+len*.1?-24:24),16,h-18),18])
 const text=(label,a,b,size,color,override=false)=>{
   if(!label)return
   g.font='bold '+size+'px "PingFang SC",sans-serif'
   const ww=g.measureText(label).width/2+4
   const allowed=(u,v)=>u>=ww&&u<=w-ww&&v>=size/2+2&&v<=h-12&&
      !taken.some(([i,j,m])=>Math.abs(i-u)<m+ww&&Math.abs(j-v)<size+4)
   if(!override&&!allowed(a,b)){
     const offsets=label==='铜像'||label==='大台阶'||label==='中庭'||label==='双梯'||label==='投影墙'?
       [[0,-21],[0,21],[ww+9,0],[-ww-9,0],[ww+9,-14],[-ww-9,-14]]:
       [[0,-16],[0,16]]
     const move=offsets.find(([du,dv])=>allowed(a+du,b+dv))
     if(!move)return
     a+=move[0];b+=move[1]
   }
   if(a<ww||a>w-ww||b<size/2||b>h-12)return
   taken.push([a,b,ww])
   g.lineWidth=3.2;g.strokeStyle='#fffef1f5';g.textAlign='center';g.textBaseline='middle';g.strokeText(label,a,b)
   g.fillStyle=color;g.fillText(label,a,b)
 }
 const circle=(a,b,r,fill,border,weight=2)=>{
   g.beginPath();g.arc(a,b,r,0,TAU);g.fillStyle=fill;g.fill()
   if(border){g.strokeStyle=border;g.lineWidth=weight;g.stroke()}
 }
 const box=(u,v,width,depth,color,stroke)=>{
   const l=u-width/2,t=v-depth/2
   path([[l,t],[l+width,t],[l+width,t+depth],[l,t+depth]],color,stroke)
 }
 if(!p.room){
   path(campus.boundary,'#cfdfc6','#aac8a0',2)
   for(const p of campus.pitches)path(p.pts,'#94c8a7','#f6faed')
   for(const p of campus.waters)path(p.pts,'#8dcadc','#76bfce')
   for(const fill of [false,true])for(const r of campus.roads){
     const color=r.tunnel?'#cbb8b3':r.kind==='footway'?'#fffbe7':'#fffffa'
     path(r.pts,null,fill?color:'#c1cdb7',Math.max(1.8,k*r.width)+(fill?0:1.8))
   }
   box(0,163,88,142,'#f4e8d3')
   box(0,260,86,34,'#f3e9d3')
   box(0,135,71,2,'#e1c3a2');box(0,215,72,2,'#e1c3a2')
   for(const d of [-1,1]){
     box(23*d,176,1.2,96,'#d9b088')
     box(40*d,169,8,120,'#a4c681')
     box(45.5*d,62,45,5.5,'#ae846a')
     box(121*d,65,40,5.5,'#ae846a')
     if(k>.8)for(let j=0;j<10;j++){
       const [px,pz]=project(d*38,100+j*13.2)
       circle(px,pz,k*2.4,'#72a26a','#95bf75',1)
       circle(px-.47*k,pz-k*.48,k*1.4,'#9ac97d')
     }
   }
   box(0,207.5,15,10,'#bc8b60')
   if(k>.9){
     text('铜像',...project(0,207.5),10,ink)

   }
   box(0,176,35,48,'#78cbd2','#fff');if(k>1)text('涌泉池',...project(0,176),10,ink)
   box(0,80,56,19,'#ccbaa5')
   for(let i=0;i<6;i++)box(0,74+i*2.7,50,.7,'#f4ebdc')
   for(const b of footprints){
     path(b.pts,b.id===p.bid?'#f4b17c':b.id<0?'#ddd1ba':'#e5c9ac',b.id===p.bid?'#bc622e':'#cead8c',1)
   }
   for(const s of [-1,1]){
     box(12.55*s,259,12,11,'#789579')
     for(const a of [-1,1])for(const b of [-1,1])box(12.55*s+a*3.4,259+b*3,2.4,2.4,'#f9eccd')
   }
   if(k>.9)text('大台阶',...project(0,81),11,ink)
   if(k>1.1){
     for(const b of footprints)text(b.label,...project(b.x,b.z),mini?10:12,'#69513e')
   }
   for(const n of ['图书馆','嘉庚广场','公一','栖霞湖','南区操场','翠湖','北区食堂','经管大楼','主校门','水上音乐广场','南光园区','月亮桥','丰庭园区','南强广场','理工大楼','博学园区','生化大楼','北门','南门','人文大楼','中区食堂','玉兰广场','南区食堂','至善亭']){
     if(k>1.1&&['图书馆','公一'].includes(n))continue
     const b=campus.pois.find(a=>a.name===n)
     if(b)text(n,...project(b.x,b.z),mini?10:12,'#306d5b')
   }
   if(k>.7){
     for(const seg of campus.roads){
       if(!seg.name)continue
       for(let i=1;i<seg.pts.length;i++){
         const [a,b]=seg.pts[i],[m,n]=seg.pts[i-1]
         if(Math.hypot(a-m,b-n)*k<78)continue
         text(seg.name,...project((a+m)*.5,(b+n)*.5),mini?9:11,'#517064')
       }
     }
   }
 }else if(p.room==='library'){
   box(0,0,46,40,'#fff9e9','#66958e')
   box(0,8.5,18,13,'#adc7c2','#53978a')
   for(const dir of [-1,1]){
     box(dir*7.45,-11.25,2.66,7.5,'#829a93')
     for(let i=0;i<10;i++){
       box(dir*7.45,-14.5+i*.72,2.66,.13,'#e0ebe3')
       box(dir*16.45,i*3-13.5,5.15,.78,'#af8461')
     }
     for(let i=-12.5;i<=12.5;i+=5)for(const m of [11.8,21])box(dir*m,i,2.87,2.31,'#e6c9a7')
     box(dir*4.28,-9.24,1.58,.91,'#ce8457')
   }
   for(const [label,a,b] of [['中庭',0,-5.5],['挑空',0,8],['双梯',0,-13],['书库',16.5,-4.5],['书库',-16.5,-4.5],['窗边',21,5],['窗边',-21,5],['展板',-4.3,-9.3]])text(label,...project(a,b),11,ink)
 }else{
   box(0,0,16.8,15.3,'#fff9e9','#66958e')
   box(0,-7.3,8,.4,ink);box(-2.35,-5.42,1.7,.91,'#a88055')
   for(let j=0;j<5;j++)for(let i=0;i<19;i++){
     const a=(i-9)*.631+(i<9?-1.11:.73)
     box(a,-1.62+1.39*j-.038*a*a,.63,.67,'#c69a76')
     box(a,-1.1+1.39*j-.038*a*a,.49,.37,'#50867e')
   }
   text('投影墙',...project(0,-7.3),11,ink);text('讲台',...project(-2.35,-5.42),10,ink)
   text('窗',...project(-7.9,0),11,ink)
   for(const u of [-6,6])text('门',...project(u,7.2),11,ink)
 }
 const pick=[]
 const showAll=points.length>35&&(p.room?k<8:k<1.9)
 if(!mini)for(const a of points){
   if(a.room!==p.room||a.id===p.id)continue
   const [u,v]=project(a.x,a.z)
   if(u<0||v<0||u>w||v>h)continue
   const r=showAll?4:7
   const color=stats[a.id]?.flag==='done'?'#08775a':stats[a.id]?.flag==='redo'?'#c04229':a.priority===1?'#153f37':'#638183'
   circle(u,v,r,color,'white',1.5)
   if(!showAll&&Math.hypot(u-x,v-z)>27)text(a.id,u,v-15,10,ink)
   pick.push({u,v,id:a.id})
 }
 if(gps&&!p.room){
   const [u,v]=project(gps.x,gps.z)
   circle(u,v,k*gps.r,'#0c79ff26','#1081f18a',1)
   circle(u,v,6,'#1081f1','white',2)
 }
 const a=Math.atan2(tz-z,tx-x),radius=Math.min(Math.hypot(tx-x,tz-z),Math.min(w,h)*.53)
 g.beginPath();g.moveTo(x,z);g.arc(x,z,radius,a-.602,a+.602);g.closePath()
 g.fillStyle='#ff923638';g.fill();g.strokeStyle='#e18b4494';g.lineWidth=1;g.stroke()
 g.beginPath();g.moveTo(x,z);g.lineTo(tx,tz);g.strokeStyle='#fff';g.lineWidth=5;g.stroke()
 g.strokeStyle=orange;g.lineWidth=2.5;g.setLineDash([5,4]);g.stroke();g.setLineDash([])
 circle(tx,tz,6,'white',orange,2.6);circle(tx,tz,2,orange)
 g.save();g.translate(x,z);g.rotate(a)
 circle(0,0,mini?10:13,orange,'#fff',3)
 g.beginPath();g.moveTo(18,0);g.lineTo(6,-6);g.lineTo(6,6);g.closePath();g.fillStyle=orange;g.fill()
 g.beginPath();g.moveTo(6,0);g.lineTo(-4,4.5);g.lineTo(-2,0);g.lineTo(-4,-4.5);g.closePath();g.fillStyle='#fff';g.fill();g.restore()
 text(p.id,x,clamp(z+(Math.sin(a)>.1?-24:24),16,h-18),12,'#b13f1a',true)
 const unit=[.5,1,2,5,10,20,50,100,200,500].filter(n=>n*k<=w*.23).pop()||.5
 const bar=unit*k
 g.fillStyle='#fffff3ea';g.fillRect(9,h-28,bar+50,20)
 g.fillStyle=ink;g.fillRect(15,h-18,bar,2);g.fillRect(15,h-22,1.5,6);g.fillRect(15+bar,h-22,1.5,6)
 g.font='bold 11px sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText(unit+' m',bar+22,h-17)
 if(!p.room){
   circle(w-25,24,16,'#fffc',ink,1);g.fillStyle=ink;g.textAlign='center';g.font='bold 12px sans-serif';g.fillText('N',w-25,27)
   g.beginPath();g.moveTo(w-25,10);g.lineTo(w-29,18);g.lineTo(w-21,18);g.fill()
 }else text('↑ '+indoorFront(p.room),w-43,17,12,ink,true)
 return pick
}

