import {gardenAtlas,qinyeStone,trimPanel} from './gardenFinish.js'
import {Surface,makeCanvas,height} from './geometry.js'
import {districts} from './districts.js'

// Public forecourts derived from the college's student life gallery. The
// meeting points remain on the roads, outside these non-enterable entrances.
const sites=[
 ['南安',-719.4,44.2,1.46,'glass'],
 ['南光',-447.8,154.456,-Math.PI*5/6,'arches'],
 ['芙蓉',984,-190.7,0,'stairs'],
 ['映雪',1005.8,-94.6,0,'stairs'],
 ['囊萤',1004.4,-6.2,0,'glass'],
 ['笃行',1089.4,-93.6,0,'stairs'],
 ['博学',1085.8,-7.3,0,'glass'],
 ['若谷',960.1,-337.9,-.35,'name'],
 ['凌云',1086.1,-183,-1,'name'],
 ['勤业',1049.5,18.2,-2.65,'name'],
 ['丰庭',524,-275.3,.45,'name'],
 ['群贤',-932.6,-172.8,.85,'name']
]
function qunxian(root,B,colliders){
 // Plan mark 44, beyond the playable perimeter. Three cream slab towers
 // share a window atlas and the campus batch. No interior or access route.
 const facade=new Surface()
 const t=makeCanvas(256,128,(g,w,h)=>{
   g.fillStyle='#c9c7bc';g.fillRect(0,0,w,h)
   for(let i=0;i<4;i++){
     const u=i*64
     g.fillStyle='#e5e1d7';g.fillRect(u+4,3,56,124)
     g.fillStyle=['#526774','#465e69','#36515f','#4b697c'][i];g.fillRect(u+6,24,52,99)
     g.fillStyle='#afbdc3';g.fillRect(u+31,24,2,99);g.fillRect(u+6,78,52,2)
     g.fillStyle='#243f5450';g.fillRect(u+6,90,52,32)
   }
 })
 for(const [x,z,w,lv] of [[-1044,-146,54,15],[-1005,-143,56,15],[-996,-210,55,15]]){
   const a=1.42,c=Math.cos(a),s=Math.sin(a),base=height(x,z),h=lv*3.2
   const P=(u,y,v)=>[x+c*u+s*v,y+base,z-s*u+c*v]
   const block=(u,y,v,l,b,d,color,tilt=0)=>B.box(...P(u,y,v),l,b,d,color,tilt?[0,a,tilt,'YXZ']:a)
   block(0,h/2-.8,0,w,h+2,14,0xdddcd1)
   block(0,h+.36,0,w+.64,.5,14.65,0xb3aea6)
   facade.quad(P(-w*.47,0,7.04),P(w*.47,0,7.04),P(w*.47,h,7.04),P(-w*.47,h,7.04),[[0,0],[6,0],[6,lv],[0,lv]])
   for(const d of [-1,1]){
     const u=w*.25*d
     block(u,h/2,7.92,6,h,2.02,0x9c9f9c)
     for(const i of [-1,1]){
       block(u+3*i,h/2,8.35,.47,h,3.4,0xeee9de)
       block(u+3*i,h+1.93,0,6.5,.44,10,0xcabeb0,-i*.24)
     }
     block(u,h+1.15,0,8,2.2,7.2,0xded9ce)
     for(let j=0;j<lv;j++){
       block(u,1.6+j*3.2,8.96,5.45,2.65,.17,0x52626d)
       block(u,.6+j*3.2,9.6,5.72,.95,.24,0xa8b0b1)
       block(u,.14+j*3.2,9.42,6.5,.32,1.35,0xf1eee5)
     }
   }
   colliders.push({x,z,w:w+.6,d:15,angle:a})
 }
 facade.build(root,{map:t})
}
export function residenceEntries(root,B,colliders){
 const signs=new Surface(),paths=new Surface()
 const atlas=makeCanvas(1024,1024,g=>gardenAtlas(g,sites))
 for(const [n,[name,x,z,a,kind]] of sites.entries()){
   const c=Math.cos(a),s=Math.sin(a),base=height(x,z)
   const P=(u,y,v)=>[x+c*u+s*v,y+base,z-s*u+c*v]
   const box=(u,y,v,l,b,d,color,rot=0)=>B.box(...P(u,y,v),l,b,d,color,rot?[0,a,rot,'YXZ']:a)
   const post=kind==='name',arch=kind==='arches',stairs=kind==='stairs'
   const stone=0xd9c69e,chalk=0xf4ebd6,brick=0xb36346,glass=0x345260
   const step=stairs?.79:.23
   if(name==='勤业'){
     qinyeStone(signs,P)
     for(let j=-5;j<=5;j++)B.ball(...P(j*.31,.04+.13*Math.cos(j),.33),.29,.22,.29,j%2?0x4f743e:0x8a943c)
     colliders.push({x,z,w:3.56,d:.76,angle:a})
     continue
   }
   if(post){
     box(0,.13,0,3.77,.54,.82,0xc9bcab)
     box(0,.93,0,3.48,1.24,.55,brick)
     box(0,1.61,0,3.78,.2,.68,stone)
     box(0,1.77,0,3.91,.12,.74,0x305647)
     for(let j=0;j<17;j++){
       const u=j*.228-1.814,v=.5+Math.sin(n*7+j)*.075,y=.22+.079*Math.cos(j*.73+n)
       B.ball(...P(u,y,v),.33,.297,.29,[0x507137,0x849d49,0x608241][(n+j)%3])
       if((n+j)%3===1)B.ball(...P(u-.084,y+.197,v+.108),.114,.099,.124,n%2?0xf39279:0xe695af)
     }
     colliders.push({x,z,w:3.56,d:.76,angle:a})
   }else{
     const dest=districts.find(p=>p.short===name),length=Math.hypot(dest.x-x,dest.z-z)
     const nan=name==='南安',bo=name==='博学',fu=name==='芙蓉',ying=name==='映雪'
     const half=arch?6.8:nan?4.18:fu?5.65:bo?4.32:5.25
     const dist=length-(arch?6:nan?3.15:2.4)
     const pts=[[x,z],[x+s*dist,z+c*dist]]
     paths.ribbon(pts,6.4,.035)
     const count=stairs?5:2
     const stairWidth=fu?7.1:ying?6.45:5.89
     for(let j=0;j<count;j++){
       const v=1.21+(count-j)*.34
       box(0,(j+1)*step/count-.12,v,stairWidth,.24,.41,fu?0xb55f45:0xd3c1a5)
       box(0,(j+1)*step/count-.025,v+.19,stairWidth,.042,.048,fu?0xde9174:chalk)
     }
     box(0,step*.5-.2,0,half*2,step+.4,3.18,fu?brick:0xb7afa0)
     const panel=trimPanel(signs,P)
     const tile=arch?0x95a4a7:0xd6bb8f
     box(0,step+1.8,-.77,half*2,3.6,1.52,tile)
     box(0,step+1.54,.05,half*2-.24,3,.18,glass)
     panel(-half+.14,step+.05,half-.14,step+3.04,.152,0,512,512,256)
     const bar=nan?0xbaad8a:arch?0x4c5049:0xcac7b8
     const width=arch?2.33:half-.32
     if(arch)panel(-2.32,step+.06,2.32,step+3.27,.165,0,512,512,256)
     for(let j=-4;j<=4;j++){
       if(arch&&j%2)continue
       box(j*width/4,step+1.54,.21,.062,3,.087,bar)
     }
     for(const k of [1.04,2.46])box(0,step+k,.2,width*2,.053,.11,bar)
     for(const side of [-1,1]){
       const d=side*width/8
       box(d,step+1.15,.25,width*.232,.114,.06,0xa53524)
       box(side*.14,step+1.12,.33,.048,.65,.1,0xffe3aa)
       if(!arch){
         const u=side*(half-.25)
         box(u,step+1.77,.28,.5,3.61,.7,tile)
         if(!nan){
           box(u,step+1.79,1.28,.44,3.63,.46,stone)
           panel(u-.22,step,u+.22,step+3.57,1.52,512,512,45,128)
         }
         const k=side*(nan?1.43:2.37)
         box(k,step+1.77,nan?.27:1.18,nan?.33:.43,3.65,.35,tile)
         box(k,step+1.41,nan?.46:1.38,.26,2.54,.037,0xad2924)
         for(let i=0;i<11;i++)box(k,step+2.48-i*.2,nan?.49:1.411,.082,.09,.016,0x552820)
       }
       // Solid plinths, fin screens and side beams on the two gate wings.
       const u=side*(half+1.22),red=nan||fu
       box(u,step*.5+.27,0,2.55,step+.65,.49,0xb3ae99)
       for(let i=0;i<8;i++)box(u,step+.72+i*.293,0,2.49,.086,.21,red?0xa46a50:0xdadacf)
       for(let j=0;j<4;j++)box(u+side*(j*.74-1.05),step+1.62,0,.103,2.71,.095,0x8a8980)
       box(u+side*1.14,step+1.53,0,.25,3.27,.42,red?brick:stone)
       box(u,step+3.05,0,2.62,.25,.67,0x878e89)
       if(stairs){
         const k=side*(stairWidth*.5+.098)
         box(k,step*.54+.04,1.81,.29,step+1.12,1.95,brick)
         box(k,step+.66,1.81,.35,.12,2,0xcdc4ad)
       }
       // Low foliage and raised border, within the original collision frontage.
       const tx=side*(half+1.24)
       box(tx,step*.45+.01,.91,2.25,step*.76+.33,1.07,0x9e9b83)
       for(let i=0;i<12;i++){
         const x=tx-1+i*.19,y=step*.69+.35+.16*Math.sin(n+i),z=.95+.126*Math.cos(i*7+side*n)
         B.ball(...P(x,y,z),.29,.42,.37,[0x667f37,0x578043,0x4b6e36][i%3])
         if(i%3===1)B.ball(...P(x-.051,y+.311,z+.161),.117,.112,.138,i%2?0xe39387:0xf3b7a6)
       }
     }
     if(nan){
       for(const [u,y,l,h] of [[2.79,2.63,1.14,.45],[2.63,2,1.86,.42],[2.52,1.49,1.15,.35]]){
         box(u,step+y,.294,l,h,.032,0xe5ddc5)
         for(const f of [-1,1])box(u,step+y+f*h*.4,.32,l,.041,.024,0xac392c)
         box(u,step+y,.323,l*.58,.06,.022,0xc07757)
       }
     }
     if(arch){
       // Nanguang: three red-brick reveals set into a stepped grey masonry parapet.
       box(0,step+2.31,.89,13.58,4.61,1.19,tile)
       panel(-6.8,step,6.8,step+4.61,1.502,512,640,512,128)
       box(0,step+5,.89,7.45,.87,1.19,tile)
       panel(-3.72,step+4.6,3.72,step+5.43,1.503,512,640,252,70)
       for(const side of [-1,1]){
         box(side*5.29,step+4.65,.88,3.14,.14,1.55,chalk)
         box(side*1.92,step+5.69,.87,4,.17,1.56,chalk,-side*.167)
         for(let i=0;i<4;i++)box(side*(1.76-i*.47),step+5.42+i*.078,.91,3.55-i*.94,.19,1.2,tile)
         box(side*2.62,step+1.59,1.57,.33,3.03,.04,0xb43a24)
       }
       box(0,step+5.26,1.55,1.39,.31,.14,0x624638)
       for(const [u,r,y] of [[0,2.23,2.28],[-4.57,1.2,1.85],[4.57,1.2,1.85]]){
         const rise=u?.79:1.45,dy=u?.42:0
         panel(u-r-.14,step,u+r+.14,step+y+rise+.32,1.54,384,768,u?229:410,128)
         panel(u-r,step+dy,u+r,step+y,1.56,0,512,512,256)
         for(let i=0;i<16;i++){
           const t=(i+.5)*Math.PI/16,dx=r*Math.cos(t),h=rise*Math.sin(t)
           box(u+dx,step+y+h*.5,1.57,r*.203*Math.sin(t)+.04,h+.03,.042,0x324645)
           box(u+dx,step+y+h,1.676,.21*Math.hypot(r*Math.sin(t),rise*Math.cos(t)),.13,.23,chalk,Math.atan2(-rise*Math.cos(t),r*Math.sin(t)))
         }
         for(let i=-4;i<=4;i++){
           if(!u&&i%2)continue
           const h=y+rise*Math.sqrt(1-i*i/16)-dy
           box(u+i*r/4,step+dy+h*.5,1.621,u?.051:.085,h,.057,0x665f52)
         }
         for(const side of [-1,1]){
           box(u+r*side,step+(y+dy)*.5,1.63,.13,y-dy,.18,chalk)
           if(!u){
             box(side*.15,step+1.17,1.705,.047,.63,.12,0xd7c59a)
             box(side*.59,step+2.59,1.64,1.02,.38,.046,0xf1e7ce)
             box(side*.59,step+2.73,1.68,1.02,.05,.04,0xca432e)
           }
         }
         box(u,step+y,1.634,r*2,.068,.09,0x5e6361)
         if(u)box(u,step+dy,1.68,r*2+.2,.13,.28,chalk)
       }
     }else{
       box(0,step+3.48,.12,half*2,.95,2.11,tile)
       panel(-half,step+3,half,step+3.94,1.19,512,512,512,77)
       box(0,step+4.03,.15,half*2+.86,.21,4.21,chalk)
       box(0,step+4.17,.15,half*2+.97,.12,4.31,nan?0x41584b:0x888a80)
       for(const side of [-1,1])box(side*1.94,step+3.915,1.78,.51,.08,.24,0xfff5c8)
       if(bo){
         for(const side of [-1,1]){
           B.box(...P(0,step+4.53,.1+side*1.05),half*2+.76,.14,2.34,0xbd5a36,[side*.302,a,0,'YXZ'])
           for(let i=-11;i<=11;i++)B.box(...P(i*.41,step+4.62,.1+side*1.05),.074,.045,2.32,0xe0834e,[side*.302,a,0,'YXZ'])
         }
         box(0,step+4.9,.1,half*2+.83,.16,.16,0xce653d)
       }
     }
     colliders.push({x,z,w:arch?18.3:15.9,d:3.17,angle:a})
   }
   const y=post?.99:step+(arch?4.66:name==='南安'?2.757:3.45),v=post?.31:arch?1.76:name==='南安'?.323:1.224,m=post?1.56:name==='南安'?1.19:1.58,h=post?.46:name==='南安'?.29:.371
   const u=(340*(n%3)+8)/1024,t=1-(128*Math.floor(n/3)+20)/1024
   signs.quad(P(-m,y-h,v),P(m,y-h,v),P(m,y+h,v),P(-m,y+h,v),[[u,t-.086],[u+.316,t-.086],[u+.316,t],[u,t]])

 }
 signs.build(root,{map:atlas})
 const paving=makeCanvas(128,128,(g,w,h)=>{
   g.fillStyle='#a19786';g.fillRect(0,0,w,h)
   for(let j=0;j<4;j++)for(let i=0;i<2;i++){
     g.fillStyle=['#cfc3b1','#c9bca8','#c8b9a5','#cdc0ac'][(j+2*i)%4]
     g.fillRect(i*64+1,j*32+1,63,31)
     g.fillStyle='#f5e6ce';g.fillRect(i*64+1,j*32+1,63,.68)
   }
 })
 paving.repeat.set(.625,.625)
 paths.build(root,{map:paving})
 qunxian(root,B,colliders)
}
