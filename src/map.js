import {campus,TAU,rect} from './geometry.js'
import {stops} from './sim.js'
function path(pts){
 const p=new Path2D()
 pts.forEach(([x,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z))
 return p
}
export const mapImage=document.createElement('canvas')
const k=matchMedia('(pointer:coarse)').matches?1.15:1.65,ox=1150,oz=740
mapImage.width=2400*k;mapImage.height=1200*k
const g=mapImage.getContext('2d')
g.scale(k,k);g.translate(ox,oz)
function fill(ps,color){g.fillStyle=color;g.fill(path(ps))}
function line(ps,color,w){g.lineWidth=w;g.strokeStyle=color;g.stroke(path(ps))}
g.fillStyle='#bfdfb8';g.fillRect(-1150,-740,2400,1200)
g.fillStyle='#a2dae7';g.fillRect(-1150,315,2400,160)
fill(campus.boundary,'#d6e7b7')
line(campus.boundary,'#9ac496',4)
g.fillStyle='#f4e7c8';g.fillRect(-54,56,108,212)
for(const w of campus.waters)fill(w.pts,'#75c9cd')
for(const p of campus.pitches){
 const {x,z,w,d,angle}=rect(p.pts)
 if(p.kind!=='soccer'&&p.kind!=='basketball'){fill(p.pts,'#8dcab4');continue}
 const track=p.kind==='soccer'&&w>70
 g.save();g.translate(x,z-(track&&x<0?3.3:0));g.rotate(-angle)
 if(track){
   const H=x>0?42.2:28,R=x>0?47.2:27.4
   for(const [r,c] of [[R,'#cc8871'],[R-3,'#f5d7ad'],[R-4,'#cc8871'],[R-(x>0?10:6),'#88bf92']]){
     g.beginPath();g.arc(H,0,r,-Math.PI/2,Math.PI/2);g.arc(-H,0,r,Math.PI/2,Math.PI*1.5);g.closePath()
     g.fillStyle=c;g.fill()
   }
 }else{g.fillStyle=p.kind==='basketball'?'#81bcb4':'#86bb89';g.fillRect(-w/2,-d/2,w,d)}
 const W=track?(x>0?105:78):w-2,D=track?(x>0?67:38):d-2
 g.strokeStyle='#eef4cf';g.lineWidth=.86;g.strokeRect(-W/2,-D/2,W,D)
 line([[0,-D/2],[0,D/2]],'#eef4cf',.86)
 g.beginPath();g.arc(0,0,D*.14,0,TAU);g.stroke();g.restore()
}
g.lineCap='round';g.lineJoin='round'
for(const r of campus.roads)line(r.pts,'#aec9a7',r.width+4)
for(const r of campus.roads)line(r.pts,r.tunnel?'#95bfa4':'#fffdf4',r.width+1.6)
for(const r of campus.roads){
 if(r.id===729878291||r.id===729878290){
   g.lineCap='butt';line(r.pts,'#826c54',r.width+3);line(r.pts,'#fff2ce',r.width)
   g.lineCap='round'
 }
}
for(const b of campus.buildings){fill(b.pts,b.name.includes('主楼群')?'#db855d':'#e9af80');line(b.pts,'#ffedd4',1.6)}
g.fillStyle='#74c3d0';g.fillRect(-17,152,34,48)
g.fillStyle='#568f7f';g.fillRect(-24.5,253,16,12);g.fillRect(8.5,253,16,12)
export function map(canvas,player,book,selected=-1,mini=false,tour=null,guide=null,heading=player.yaw) {
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 c.clearRect(0,0,w,h)
 let scale=mini?w/(tour?.active?145:405):Math.min(w/2350,h/1180)
 let turn=mini?-heading:0
 const center=mini?[player.x,player.z]:[60,-128]
 const project=(x,z)=>[(x-center[0])*scale+w/2,(z-center[1])*scale+h/2]
 const labels=mini?null:[]
 if(!mini){
   // Displace close pins around the same building and keep hit targets attached to their labels.
   for(const p of stops){
     const [x,y]=project(p.x,p.z)
     let a=x,b=y
     for(let j=0;j<80&&labels.some(([u,v])=>(u-a)**2+(v-b)**2<51**2);j++){
       const r=35+Math.floor(j/10)*18,ang=j*.62832-.3
       a=x+Math.cos(ang)*r;b=y+Math.sin(ang)*r
     }
     labels.push([a,b])
   }
 }
 c.save();c.translate(w/2,h/2);c.rotate(turn);c.scale(scale,scale);c.translate(-center[0],-center[1])
 c.fillStyle='#b7d8b2';c.fillRect(-2600,-2400,5200,4800)
 c.drawImage(mapImage,-ox,-oz,mapImage.width/k,mapImage.height/k)
 c.restore()
 if(!mini){
   c.font='800 27px sans-serif';c.textAlign='center'
   for(const [n,x,z] of [['南 区',-750,-450],['中 区',165,-535],['北 区',948,-510],['厦 门 湾',90,381]]){
     const [u,v]=project(x,z);c.fillStyle='#517760aa';c.fillText(n,u,v)
   }
 }
 c.save()
 c.translate(w/2,h/2);c.rotate(turn);c.translate(-w/2,-h/2)
 if(tour?.active){
   const trail=tour.route,route=new Path2D()
   // Draw only the current leg on the mini map where outbound and return roads overlap.
   const start=mini?Math.max(0,Math.floor(tour.d)-35):0
   const end=mini?Math.min(trail.path.length-1,Math.ceil(trail.gates[tour.passed]??trail.length),start+170):trail.path.length-1
   for(let i=start;i<=end;i++)route[i===start?'moveTo':'lineTo'](...project(...trail.path[i]))
   c.lineCap=c.lineJoin='round'
   c.strokeStyle='#fffff5';c.lineWidth=mini?13:8;c.stroke(route)
   c.strokeStyle='#e3702e';c.lineWidth=mini?8:5;c.stroke(route)
   const next=trail.path[Math.round(trail.gates[tour.passed])]
   if(next){
     c.beginPath();c.arc(...project(...next),mini?14:13,0,Math.PI*2)
     c.fillStyle='#165242';c.fill();c.lineWidth=4;c.strokeStyle='#dcff8b';c.stroke()
   }
 }
 if(mini&&guide?.route&&!tour?.active){
   const pts=guide.route.path
   c.lineCap=c.lineJoin='round';c.beginPath()
   c.moveTo(...project(player.x,player.z))
   for(let j=guide.index;j<pts.length;j++){
     const q=pts[j];c.lineTo(...project(...q))
     if(Math.hypot(q[0]-player.x,q[1]-player.z)>300)break
   }
   c.strokeStyle='#fffff0';c.lineWidth=14;c.stroke()
   c.strokeStyle='#ef6b28';c.lineWidth=8;c.stroke()
   const q=pts.at(-1)
   c.beginPath();c.arc(...project(...q),14,0,TAU);c.fillStyle='#d45230';c.fill();c.lineWidth=4;c.strokeStyle='#fff';c.stroke()
 }
 if(labels)labels.forEach(([u,v],i)=>{
   const p=stops[i],[x,y]=project(p.x,p.z)
   if(x===u&&y===v)return
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle='#254b408c';c.lineWidth=3;c.stroke()
 })
 for(let i=0;i<stops.length;i++){
   if((tour?.active||guide?.route)&&mini)continue
   const p=stops[i],pos=labels?.[i]??project(p.x,p.z),[x,y]=pos
   if(mini&&(Math.hypot(x-w/2,y-h/2)<35||Math.hypot(x-w/2,y-h/2)>w*.46))continue
   let color=selected===i?'#f57738':book.has(i)?'#1baf77':'#265148'
   c.beginPath();c.arc(x,y,mini?10:selected===i?26:21,0,TAU)
   c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=mini?4:5;c.stroke()
   if(!mini){
     c.font='900 24px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(i+1,x,y+8)
   }
 }
 if(mini){
   c.textAlign='center';c.font='1000 31px Arial'
   c.save();c.translate(w*.88,h/2);c.rotate(-turn)
   c.strokeStyle='#fcfff0';c.lineWidth=7;c.strokeText('N',0,10);c.fillStyle='#195446';c.fillText('N',0,10);c.restore()
 }
 c.restore()
 let [x,y]=project(player.x,player.z)
 c.save();c.translate(x,y)
 const size=mini?26:17
 if(mini){
   c.fillStyle='#339e743b';c.beginPath();c.moveTo(0,0);c.arc(0,0,100,-2.08,-1.06);c.fill()
 }
 c.rotate(player.yaw+turn)
 c.lineJoin='round';c.strokeStyle='#fff';c.lineWidth=mini?8:5
 c.fillStyle='#f37442';c.beginPath();c.moveTo(0,-size);c.lineTo(size*.78,size*.76);c.lineTo(0,size*.42);c.lineTo(-size*.78,size*.76);c.closePath();c.stroke();c.fill();c.restore()
 return (px,py)=>{
   const dist=stops.map((p,i)=>{let [x,y]=labels?.[i]??project(p.x,p.z);return Math.hypot(x-px,y-py)})
   return Math.min(...dist)<50?dist.indexOf(Math.min(...dist)):-1
 }
}

// Show floor obstacles at the same scale and position used by walking physics.
// Cache a single lightweight plan for each visited floor.
const plans=new WeakMap()
export function floorMap(canvas,room,player,heading=player.yaw){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const k=room.id==='classroom'?18:8
 if(!plans.has(room)){
   const plan=document.createElement('canvas')
   plan.width=w;plan.height=h
   const c=plan.getContext('2d')
   c.fillStyle='#a2c2af';c.fillRect(0,0,w,h)
   c.fillStyle='#fff0ca'
   for(let x=0;x<w;x+=2)for(let z=0;z<h;z+=2){
     if(!room.blocked((x-w/2)/k,(z-h/2)/k))c.fillRect(x,z,2,2)
   }
   plans.set(room,plan)
 }
 g.save();g.translate(w/2,h/2);g.rotate(-heading)
 g.fillStyle='#a2c2af';g.fillRect(-w,-h,w*2,h*2)
 g.drawImage(plans.get(room),-w/2-player.x*k,-h/2-player.z*k)
 for(const p of room.points){
   const x=(p.x-player.x)*k,z=(p.z-player.z)*k
   g.beginPath();g.arc(x,z,12,0,TAU);g.fillStyle='#146d59';g.fill()
   g.lineWidth=4;g.strokeStyle='#ffffec';g.stroke()
 }
 g.restore()
 g.save();g.translate(w/2,h/2);g.rotate(player.yaw-heading);g.translate(-w/2,-h/2)
 g.fillStyle='#ec693a';g.lineWidth=7;g.lineJoin='round'
 g.strokeStyle='#fff'
 g.beginPath();g.moveTo(w/2,h/2-24);g.lineTo(w/2+19,h/2+19)
 g.lineTo(w/2,h/2+10);g.lineTo(w/2-19,h/2+19);g.closePath();g.stroke();g.fill();g.restore()
}
