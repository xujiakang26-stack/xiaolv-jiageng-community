import * as T from 'three'
import {campus,rect,height,makeCanvas,TAU} from './geometry.js'

// Footprints follow the existing campus survey. Photo references:
// https://zzxq.xmu.edu.cn/xqgk/xyfg/4.htm — 北区田径场、风雨球馆.
// The south track uses a smaller provisional layout inside its surrounding roads.
export function customAthletics(b){ return b.id===472049102 || b.name==='风雨球馆' }

function field(root,B,r){
 const {x,z:z0,angle}=r,north=x>0,z=north?z0:z0-3.3,a=angle-Math.PI
 const H=north?42.2:28,R=north?47.2:27.4,lanes=north?8:6,lane=north?1.22:1.0
 const W=(H+R+1)*2,D=(R+1)*2,L=north?52.5:39,S=north?33.6:18.9
 const c=Math.cos(a),s=Math.sin(a),pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
 const map=makeCanvas(2048,1024,(g,p,q)=>{
   g.translate(p/2,q/2);g.scale(p/W,q/D)
   const oval=(radius,fill)=>{
     g.beginPath();g.arc(H,0,radius,-Math.PI/2,Math.PI/2)
     g.arc(-H,0,radius,Math.PI/2,3*Math.PI/2);g.closePath()
     if(fill){g.fillStyle=fill;g.fill()}else g.stroke()
   }
   const line=(u,v,i,j)=>{g.beginPath();g.moveTo(u,v);g.lineTo(i,j);g.stroke()}
   const dot=(i,j)=>{g.beginPath();g.arc(i,j,.23,0,TAU);g.fill()}
   oval(R+.45,'#d6b59b');oval(R+.18,'#ae3c42')
   g.strokeStyle='#ffeae1';g.lineWidth=.096
   for(let k=0;k<=lanes;k++)oval(R-k*lane)
   for(const side of [-1,1]){
     g.save();g.scale(side,side);g.fillStyle='#fff9e5';g.font='bold 1px sans-serif';g.textAlign='center'
     g.lineWidth=.16;line(H,R,H,R-lane*lanes)
     for(let i=0;i<lanes;i++){
       const t=R-(i+.5)*lane
       g.save();g.translate(H+1.72,t);g.rotate(-Math.PI/2);g.fillText(lanes-i,0,.36);g.restore()
       g.save();g.translate(H,0);g.rotate(-Math.PI*2*(lanes-i-1)*lane/t)
       line(0,t-lane/2,0,t+lane/2);g.restore()
     }
     g.restore()
   }
   oval(R-lanes*lane-.14,'#437c58')
   g.save();g.clip()
   for(let i=-8;i<8;i++){
     g.fillStyle=i%2?'#549959':'#49905c';g.fillRect(i*L/8,-S-1,L/8+.05,2*S+2)
   }
   g.restore()
   g.strokeStyle='#f9fae7';g.fillStyle='#fffde9';g.lineWidth=.155
   g.strokeRect(-L,-S,L*2,S*2);line(0,-S,0,S)
   const scale=north?1:.67
   g.beginPath();g.arc(0,0,9.15*scale,0,TAU);g.stroke();dot(0,0)
   for(let side of [-1,1]){
     g.save();g.translate(L*side,0);g.scale(-side*scale,scale)
     g.strokeRect(0,-20.16,16.5,40.32);g.strokeRect(0,-9.16,5.5,18.32)
     dot(11,0);g.beginPath();g.arc(11,0,9.15,-.925,.925);g.stroke();g.restore()
   }
 })
 const geo=new T.PlaneGeometry(W,D,64,36)
 geo.rotateX(-Math.PI/2);geo.rotateY(a);geo.translate(x,0,z)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i))+.105)
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,alphaTest:.45}))
 mesh.name=north?'北区田径场':'南区田径场';mesh.receiveShadow=true;root.add(mesh)
 for(let sign of [-1,1]){
   const [i,j]=pos(sign*L,0),h=height(i,j)+.12
   function post(u,y,v,dx,dy,dz,color=0xfffcf1){
     let [px,pz]=pos((L+u)*sign,v);B.box(px,y+h,pz,dx,dy,dz,color,a)
   }
   for(let t of [-3.66,3.66]){
     post(0,1.22,t,.14,2.44,.14);post(1.55,1,t,.064,2,.064)
     const [m,n]=pos(sign*(L+1.55),t),[k,l]=pos(sign*L,t)
     B.branch(new T.Vector3(m,h+2,n),new T.Vector3(k,h+2.44,l),.042,0xfaf5ed)
   }
   post(0,2.44,0,.14,.14,7.46)
   for(let i=-12;i<=12;i++)post(1.55,1,i*.3,.023,2,.023)
   for(let i=0;i<=7;i++)post(1.55,i*2/7,0,.025,.025,7.32)
 }
}

// The hall has a single broad curved roof with an exposed silver frame.
// The brick stairs face the playing fields. Heights and stair runs are estimates.
function hall(B,colliders,b){
 const {x,z}=rect(b.pts),white=0xf4f0e6,silver=0xb6b9b7,red=0xc5543b,glass=0x355668
 const box=(u,y,v,w,h,d,color,rot=0)=>B.box(x+u,y,z+v,w,h,d,color,rot)
 const rod=(u,y,v,m,h,n,r,color)=>B.branch(new T.Vector3(x+u,y,z+v),new T.Vector3(x+m,h,z+n),r,color)
 // The approach and landing are kept below the existing photo cameras.
 box(0,.028,-49,53,.06,22,0xe3d8c2)
 box(0,.027,-31,59,.058,15,0xdccfb8)
 box(0,.028,-64,12,.06,8,0xe5d8c6)
 for(let i=-6;i<=6;i++)box(i*4,.06,-49,.08,.009,22,0xbfae99)
 for(let i=0;i<5;i++)box(0,.06,-59+i*4,53,.01,.09,0xbfae99)
 for(let sign of [-1,1]){
   box(25.62*sign,.032,0,7.9,.07,70,0xe3d8c3)
   box(16.5*sign,.19,-45.4,8,.38,1.62,0xc1b09d)
   for(let i=0;i<11;i++){
     B.ball(x+sign*(13+i*.7),.64,z-45.4,.81,.52+.19*Math.sin(i),.78,i%2?0x65943a:0x8da445)
   }
   box(5.2*sign,2.49,-34.37,.21,4.82,.22,silver)
   for(let k=0;k<=3;k++){
     box((k+1)*1.3*sign,2.32,-34.32,.088,4.6,.08,white)
     box((k+1)*1.3*sign,7.01,-34.32,.088,4.6,.08,white)
   }
   for(let j=-3;j<=4;j++){
     box(sign*24.61,2.19,j*8.4,.77,4.38,.82,white)
     for(let k=1;k<=3;k++)box(sign*24.59,2.19,j*8.4-8.4+k*2.1,.12,4.38,.11,silver)
   }
   for(let j=1;j<4;j++)box(sign*24.62,1.84+j*.7,0,.12,.1,67,silver)
 }
 const top=u=>21.9-3.3*(u/32)**2+.68*Math.cos(u/6.2)
 box(0,7.4,0,49,14.8,68,glass)
 box(0,15.8,0,47.7,3,66.7,0x283842)
 box(0,1,0,49.4,2,68.4,0xd2c8af)
 for(let i=-20;i<20;i++){
   const u=(i+.5)*1.6,y=top(u),slope=(top(u+.8)-top(u-.8))/1.6,rot=[0,0,Math.atan(slope)]
   box(u,y,0,1.66*Math.hypot(1,slope),1.34,86,0xd8d6cc,rot)
   box(u,y+.66,0,1.66*Math.hypot(1,slope),.16,86.2,white,rot)
 }
 for(let t of [-1,1]){
   for(let k=-4;k<=4;k++){
     box(t*24.6,7.55,k*8.4,.9,15.1,.78,white)
     rod(27.2*t,0,k*8.4,28*t,top(28)-.4,k*8.4,.47,silver)
   }
   for(let k=0;k<=12;k++)box(24.89*t,5.42+k*.704,0,.65,.27,67.5,0xe5dcb8)
   for(let h of [4.7,9.3,14.55])box(24.85*t,h,0,.81,.6,68.5,white)
   for(let h of [14.9,16.2])box(27.6*t,h,0,.24,.22,68,white)
   for(let k=-8;k<8;k++)rod(27.6*t,k%2?14.9:16.2,k*4.2,27.6*t,k%2?16.2:14.9,(k+1)*4.2,.086,white)
   for(let k=-3;k<=3;k++){
     box(k*7.9,7.6,34*t,.94,15.2,.81,white)
     if(k%2!==0)box(k*7.9,17,34*t,1.15,5.6,1.04,white)
   }
   for(let h of [4.8,9.4,14.65])box(0,h,34.18*t,49,.81,.74,white)
   for(let sign of [-1,1]){
     for(let k=0;k<11;k++)box(16*sign,5.85+k*.75,34.44*t,15.7,.25,.4,0xe5dfc9)
     for(let k=0;k<3;k++)box(sign*(4+k*3.7),9.8,34.53*t,.16,9.4,.16,silver)
   }
 }
 box(0,10.1,-34.6,6.7,9.4,.72,white)
 for(let sign of [-1,1]){
   for(let i=0;i<3;i++)rod(0,7.95+i*1.35,-35.04,2.45*sign,10.28+i*1.35,-35.04,.13,0xdabf88)
   box(sign*9,2.54,-37,1.1,5.08,4.8,red)
   box(sign*19.25,2.39,-35.76,7.4,4.78,2.5,red)
   for(let y of [1.58,3.21])box(sign*19.25,y,-37.06,7.25,.55,.19,white)
   for(let i=0;i<26;i++){
     const h=(i+1)*.19
     box((19.7-i*.42)*sign,h/2,-40.5,.43,h,4.9,0xd7c7ad)
     box((19.7-i*.42)*sign,h/2+.22,-42.92,.45,h+.44,.42,red)
   }
   rod(20*sign,1.02,-42.97,9.1*sign,5.9,-42.97,.105,silver)
 }
 box(0,4.72,-38.5,18.8,.62,9,red)
 box(0,5.28,-42.85,18.8,.64,.4,red)
 box(0,5.92,-42.85,18.8,.095,.14,silver)
 for(let k=-8;k<=8;k+=2)box(k,5.69,-42.85,.07,.52,.07,silver)
 colliders.push({x,z,w:55.7,d:68.9,angle:0},{x,z:z-38.7,w:41,d:9,angle:0})
}

export function buildAthletics(root,B,colliders){
 const building=campus.buildings.find(customAthletics)
 if(building)hall(B,colliders,building)
 for(const p of campus.pitches){
   const r=rect(p.pts),{x,z,w,d,angle}=r
   if(p.kind==='soccer'&&w>70)field(root,B,r)
   if(p.kind!=='tennis'&&p.kind!=='volleyball')continue
   const tennis=p.kind==='tennis',h=tennis?1.09:2.43,y=height(x,z)+.08,l=d*.78
   for(let s of [-1,1]){
     const i=x+s*Math.sin(angle)*l/2,j=z+s*Math.cos(angle)*l/2
     B.stick(i,y+h/2,j,.075,h,.075,0x285352)
   }
   B.box(x,y+h,z,.072,.083,l,0xfffff2,angle)
   for(let i=1;i<=6;i++)B.box(x,y+h-i*.14,z,.026,.028,l,0x344e50,angle)
 }
}
