import * as T from 'three'
import {campus,makeCanvas,Surface,height,rect} from './geometry.js'

// Zhangzhou campus gallery: 远眺丰庭园区 / 若谷园 (p.2), 凌云宿舍 (p.3).
// Only the public exterior is reconstructed. Other dormitories borrow these
// details. Their floor counts and massing remain those of the footprint data.
function balcony(tint){
 const map=makeCanvas(1024,256,g=>{
   const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
   for(let i=0;i<4;i++){
     g.save();g.translate(i*256,0)
     rect(i===2?'#e9dcca':tint,0,0,256,256)
     for(let j=0;j<24;j++){
       rect('#ffeee34a',0,11*j,256,1)
       for(let k=0;k<10;k++)rect('#ead0bc47',28*k+(j%2)*14,11*j,1,11)
     }
     rect('#72443660',0,4,256,17)
     rect('#fbf4e8',25,32,206,177)
     rect('#696c70',31,39,194,166)
     const glass=g.createLinearGradient(0,42,0,201)
     glass.addColorStop(0,'#15242d');glass.addColorStop(.46,'#465a60');glass.addColorStop(1,'#879aa0')
     rect(glass,36,43,184,153)
     const drape=['#dfd7c7ba','#a7cbd88a','#98a5aa80','#d2c394ac'][i]
     rect(drape,i%2===0?42:155,81,23+12*i,104)
     for(let v=0;v<=3;v++)rect('#e9e4de',34+61*v,41,4,157)
     rect('#d7dede',36,76,181,4)
     rect('#fff9ed',23,185,210,27)
     rect('#584e4b6c',21,212,215,6)
     for(let k=0;k<15;k++)rect('#333c42',27+k*14,132,2,55)
     rect('#253d46',23,130,211,4)
     rect('#a9b4b6',23,128,211,2)
     const p=i%2===0?16:180
     rect('#735c50',p+3,208,60,43);rect('#e9e8df',p,206,60,37)
     for(let k=0;k<8;k++)rect('#9ca2a2',p+5,210+4*k,46,2)
     rect('#f5eee3',0,250,256,6)
     g.restore()
   }
 })
 map.repeat.x=.25
 return map
}
export function buildResidences(root,B,colliders){
 const surfaces=[new Surface(),new Surface(),new Surface()]
 const ivory=0xfff9eb,grey=0xc5c1b7,deep=0x364959
 for(const b of campus.buildings){
   if(b.kind!=='dormitory')continue
   const {x,z,w,d,angle:a}=rect(b.pts),c=Math.cos(a),s=Math.sin(a),floor=height(x,z)
   // The three isolated short rectangular footprints match the slender
   // high-rise silhouettes in the night view. Heights are visual estimates.
   const tower=[1311387360,1311387361,1311387362].includes(b.id)
   const pink=x>900&&z<-360,zone=pink?1:x>300&&x<700?0:2
   const tint=tower?0xce6e53:pink?0xe8b2a4:zone===0?0xbf6140:0xc88066
   const lv=tower?14:b.levels||6,step=tower?3.15:3.37,h=lv*step+1.1
   const P=(u,y,v)=>[x+c*u+s*v,y+floor,z-s*u+c*v]
   const box=(u,y,v,l,t,k,col,tilt=0)=>B.box(...P(u,y,v),l,t,k,col,tilt?[0,a,tilt,'YXZ']:a)
   if(b.id<0&&b.id>=-7)box(0,-3.3,0,w+.1,6.59,d+.1,0xa69686)
   box(0,h*.5-1,0,w,h+2,d,tint)
   box(0,.43,0,w+.37,1.45,d+.37,grey)
   box(0,h,0,w+.91,.5,d+.94,ivory)
   box(0,h+.27,0,w-.6,.17,d-.6,0x99968a)
   for(const side of [-1,1]){
     const front=side*(d/2+.036),count=Math.round(w/3.85)
     const face=(u,y)=>P(u*side,y,front)
     surfaces[zone].quad(face(-w/2,1.1),face(w/2,1.1),face(w/2,h),face(-w/2,h),[[0,0],[count,0],[count,lv],[0,lv]])
     for(let j=1;j<lv;j++)box(0,1.12+step*j,side*(d*.5+.17),w+.31,.16,.46,ivory)
     for(let i=0;i<=count;i+=2)box(w*(i/count-.5),h*.5,front,.42,h,.54,ivory)
     box(0,1.74,front,4.11,3.45,.29,deep)
     box(0,3.73,front,5.6,.37,1.9,ivory)
     for(const j of [-1,0,1])box(j*1.03,1.74,front+side*.164,.074,3.46,.058,grey)
     box(0,2.66,front+side*.164,3.98,.08,.054,grey)
     box(0,.87,front+side*.16,3.98,1.69,.045,0x233337)
     for(const f of [-1,1])box(f*2.16,1.7,front,.32,3.49,.72,ivory)
     // Ground-floor portico and projecting stair bays, with thin coping.
     const bays=tower?[0]:pink?[-w*.34,0,w*.34]:[-w*.28,w*.28]
     for(const u of bays){
       const top=h+(tower?1.4:1.04)
       const bay=Math.min(w*.19,5.32)
       const wall=tower||pink?ivory:0xbe6347
       box(u,(top+4)*.5,front,bay,top-4,.66,wall)
       for(let j=1;j<lv;j++){
         box(u,2.77+j*step,front+side*.34,bay*.68,1.63,.07,deep)
         box(u,2.77+j*step,front+side*.4,.12,1.71,.11,grey)
         if(!tower){
           box(u,1.93+j*step,front+side*.53,bay*.715,.18,.78,0xf3e6cd)
           box(u,2.24+j*step,front+side*.863,bay*.715,.61,.14,pink?0xcc8e71:0xe8d7b4)
           box(u,2.56+j*step,front+side*.873,bay*.74,.085,.19,0xfff6e3)
         }
       }
       box(u,top+.027,front,bay*.724,.57,.67,wall)
       for(const f of [-1,1])box(u+f*bay*.25,top+.25,front,bay*.55,.235,.89,ivory,-f*.245)
       for(let j=-3;j<=3;j++){
         const rise=.575*Math.sqrt(1-(j/3.5)**2)
         box(u+j*.207,top-.43+rise*.5,front,.215,rise,.707,0x68584a)
       }
     }
     const tip=w/2*side
     // Pale end walls with brick courses and a raised gable interrupt
     // the long rows of balconies on the campus reference photographs.
     const gable=!tower&&w>26
     if(gable){
       const span=d*.464
       box(tip,h*.49,0,.32,h*.98,d*.935,0xf0e5ce)
       for(let j=1;j<lv;j++)box(tip,.93+j*step,0,.37,.245,d*.938,0xc07155)
       // Cream, mostly blank end walls, a canted parapet and a lunette just below the ridge.
       box(tip,h+.38,0,.37,1.24,d*.936,0xf0e5ce)
       for(let j=0;j<6;j++)box(tip,h+1+j*.15,0,.36,.183,span*(1.77-j*.281),0xf0e5ce)
       for(const edge of [-1,1])B.box(...P(tip,h+1.43,edge*span*.47),.56,.16,span*1.01,0xc8baaa,[edge*.193,a,0,'YXZ'])
       for(let k=-4;k<=4;k++){
         const rise=.671*Math.sqrt(1-(k/4.5)**2)
         box(tip,h+.29+.5*rise,k*.16,.4,rise,.176,0x59605b)
       }
       box(tip,h+.26,0,.5,.107,1.53,ivory)
       box(tip,h+.58,0,.436,.66,.057,0xc4bba7)
     }else{
       box(tip,h*.49,0,.32,h*.98,d*.36,ivory)
       if(!tower)for(let j=1;j<lv;j++)box(tip,.93+j*step,0,.375,.22,d,0xac614b)
       for(let j=0;j<lv;j++){
         box(tip,2.61+step*j,0,.4,1.56,d*.253,ivory)
         box(tip,2.61+step*j,0,.44,1.36,d*.24,deep)
         box(tip,2.61+step*j,0,.46,1.43,.084,grey)
         box(tip,2.93+step*j,0,.46,.071,d*.24,grey)
         if(tower){
           box(tip,1.08+step*j,0,.43,.15,d,ivory)
           for(const f of [-1,1]){
             box(tip,2.61+step*j,f*d*.314,.46,1.47,1.45,ivory)
             box(tip,2.61+step*j,f*d*.314,.48,1.29,1.28,deep)
             box(tip,2.61+step*j,f*d*.314,.51,1.29,.076,ivory)
           }
         }
       }
     }

   }
   if(tower){
     // White open crown, cut through so the hill is visible between frames.
     box(0,h+7.4,0,w*.86,1.14,1.32,0xb7bfbe)
     for(let j=-3;j<=3;j++){
       const u=j*w*.128
       for(const f of [-1,1]){
         const p=new T.Vector3(...P(u,h+.48,f*d*.39))
         const q=new T.Vector3(...P(u,h+7.4,0))
         B.branch(p,q,.47,ivory)
       }
     }
   }else{
     // Two shallow clay-tile planes terminate against the cream parapets.
     const rise=d*.101
     for(const f of [-1,1]){
       B.box(...P(0,h+.41+rise*.5,f*d*.248),w-.14,.21,d*.513,zone===0?0xca6347:0xb95b43,[f*.201,a,0,'YXZ'])
       box(0,h+.4,f*(d/2-.18),w,.33,.28,ivory)
     }
     box(0,h+.51+rise,0,w,.245,.29,0xe28759)
     box(-w*.28,h+1.11,0,5.1,1.92,3.51,0xdfd6c5)
   }
   colliders.push({x,z,w:w+.6,d:d+.6,angle:a})
 }
 for(const [i,s] of surfaces.entries())s.build(root,{map:balcony(['#c67252','#d98a7f','#c87a5e'][i])})
}
