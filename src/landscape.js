import {crossingDetails} from './crossingDetails.js'
import {buildResidences} from './residences.js'
import {residenceEntries} from './residenceEntries.js'
import campusViews from '../data/campus-shots.json'
import {buildActivities} from './activities.js'
import {buildFaculties,customFaculty} from './faculties.js'
import {buildAthletics,customAthletics} from './athletics.js'
import {buildShoreSites} from './shoreSites.js'
import * as T from 'three'
import {lakeBasins} from './lake.js'
import {TAU,bounds,campus,clamp,contains,height,inside,isPlaza,makeCanvas,nearRoad,rect,rng,Surface,wet,segments,segDist,deck} from './geometry.js'
import {canopy,palmMaterial,contactShade,lotuses,seaBreeze,understory} from './botany.js'
import {facadeMap,entranceMap,secondaryRoof} from './masonry.js'
import {createParkedBike} from './rider.js'

import {groundMap,groundShade,avenueTrees,greenBelt,avenueFittings} from './avenue.js'

function paintCourt(kind){
 const tex=makeCanvas(512,300,(g,w,h)=>{
   const football=kind==='soccer',tennis=kind==='tennis'
   g.fillStyle=football?'#68b274':tennis?'#64a895':'#cb7460';g.fillRect(0,0,w,h)
   g.fillStyle=football?'#7bbb70':tennis?'#5292b2':'#5eaaa3';g.strokeStyle='#fffff4';g.lineWidth=2.8
   if(football){for(let i=0;i<10;i+=2)g.fillRect(51.2*i,0,51.2,300)}
   else g.fillRect(16,14,480,272)
   g.strokeRect(16,14,480,272)
   g.beginPath();g.moveTo(256,14);g.lineTo(256,286);g.stroke()
   if(tennis){g.strokeRect(16,46,480,208);g.strokeRect(111,46,290,104);g.strokeRect(111,150,290,104)}
   else {
     g.beginPath();g.arc(256,150,football?39:29,0,TAU);g.stroke()
     for(const side of [-1,1]){
       let x=side===1?16:496
       if(!football){g.fillStyle='#d97959';g.fillRect(x,113,side*85,74)}
       g.strokeRect(x,football?63:113,side*(football?76:85),football?174:74)
       g.beginPath();g.arc(x+side*(football?55:85),150,football?35:31,-1.57,1.57);g.stroke()
     }
   }
 });return tex
}
function terrain(root,batch,colliders){
 const grass=groundMap('#8ead68','grass'),pave=groundMap('#e9deca','tile'),asphalt=groundMap('#747779','road')
 // Inset the slope into whole cells. The outermost edge follows the original
 // coarse triangles, so changing the local tessellation cannot open cracks.
 const turf=new T.MeshLambertMaterial({map:grass})
 const x0=52,x1=64,z0=58,z1=68,stepX=3300/160,stepZ=2100/98
 function groundGrid(left,right,top,bottom,n,outer){
   const cols=(right-left)*n,rows=(bottom-top)*n
   const g=new T.PlaneGeometry(1,1,cols,rows),p=g.attributes.position,v=g.attributes.uv
   const sample=(u,w)=>height(-1650+stepX*u,-1220+stepZ*w)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const u=left+i/n,w=top+j/n,x=-1650+stepX*u,z=-1220+stepZ*w,k=j*(cols+1)+i
     let y=sample(u,w)
     if(!outer&&(i===0||i===cols||j===0||j===rows)){
       const a=Math.floor(u),b=Math.floor(w),f=u-a+w-b
       y=(1-f)*sample(a,b)+f*sample(Math.ceil(u),Math.ceil(w))
     }
     p.setXYZ(k,x,y-.071-13*clamp((z-280)/88),z);v.setXY(k,x,z)
   }
   if(outer){
     const src=g.index.array,indices=[]
     for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
       if(i>=x0&&i<x1&&j>=z0&&j<z1)continue
       const start=(j*cols+i)*6
       for(let k=start;k<start+6;k++)indices.push(src[k])
     }
     g.setIndex(indices)
   }
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,turf);mesh.receiveShadow=true;root.add(mesh)
   return mesh
 }
 const lawn=groundGrid(0,160,0,98,1,true),bank=groundGrid(x0,x1,z0,z1,10,false)
 const road=new Surface(),edge=new Surface(),gold=new Surface(),white=new Surface(),tile=new Surface(),inlay=new Surface(),concrete=new Surface()
 lakeBasins(root,batch)
 const plaza=(x,z,w,d,h=.009,s=tile)=>s.flat([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h)
 plaza(0,176,104,244)
 plaza(0,103,150,26)
 plaza(0,258,130,25)
 plaza(0,235,86,28,.083)
 // A stone walk connects the outer arcade bays to the square.
 for(const x of [-55.5,55.5]){
   plaza(x,78.5,7.1,27,.018)
   for(const s of [-1,1]){
     plaza(x+s*3.12,78.5,.24,27,.024,inlay)
     plaza(x+s*2.86,78.5,.085,27,.024,inlay)
   }
 }
 // Link the east-facing porticoes to the existing paved aprons.
 for(let [cx,cz] of [[-162,119],[-88,98],[89,103],[161,125]]){
   plaza(cx,cz+2,24.6,15,.017)
   for(let dir of [-1,1]){
     plaza(cx+dir*10.26,cz+2,.46,14,.023,inlay)
     plaza(cx+dir*9.7,cz+2,.15,14,.023,inlay)
   }
 }
 for(let n of [-1,1]){
   for(const x of [22,23,34,46])plaza(n*x,158,x===22?1.8:.38,133,.021,inlay)
   for(let j=0;j<7;j++)plaza(n*33,106+j*18,21,.46,.022,inlay)
   for(let x of [91,165])plaza(x*n,97+(x>100?17:0),52,21)
 }
 plaza(0,222,94,.55,.023,inlay)
 // Roads share raised shoulders and continuous center lines. Keep minor paths behind junctions.
 for(const r of campus.roads){
   const pts=r.pts,w=r.width,major=w>10
   if(pts.length<2)continue
   if(r.id===-20||r.id<=-45){
     edge.ribbon(pts,w+.75,.021);tile.ribbon(pts,w,.049)
     continue
   }
   if(r.id===729878290||r.id===729878291){
     road.ribbon(pts,w,.040)
     crossingDetails(batch,r,colliders)
     continue
   }
   if(r.id===-35){
     for(let j=0;j<111;j++){
       const x=631+(j+.5)*42/111,z=-72-(x-631)/21
       const angle=(Math.atan(1/21))
       const slope=Math.atan(1.9*Math.PI/42*Math.cos((x-631)/42*Math.PI))
       batch.box(x,deck(x,z)-.09,z,.377,.29,5.95,[0x9e704c,0xb98055,0xbc895a][j%3],[0,angle,slope,'YXZ'])
     }
   }
   if(!r.bridge&&r.kind==='footway'){tile.ribbon(pts,w,.029);continue}
   if(r.id!==-35){
     edge.ribbon(pts,w+2.8,.026)
     road.ribbon(pts,w,major?.052:.040)
   }
   if(major){
     gold.ribbon(pts,.19,.070,0)
     // Paved verges are distinct from asphalt even on a straight stretch.
     for(let sign of [-1,1]) {
       tile.ribbon(pts,1.28,.033,sign*(w/2+.69))
       inlay.ribbon(pts,.14,.035,sign*(w/2+.12))
     }
     for(const side of [-1,1])white.ribbon(pts,.15,.068,side*(w/2-.45))
   }
   if(r.bridge){
     for(let j=1;j<pts.length;j++){
       let [x,z]=pts[j-1],[u,v]=pts[j],len=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z)
       for(let n of [-1,1]){
         const m=(x+u)*.5+Math.cos(a)*n*(w/2+.33),k=(z+v)*.5-Math.sin(a)*n*(w/2+.33)
         const count=Math.ceil(len/2.25),span=len/count
         for(let i=0;i<count;i++){
           const t=-len/2+span*(i+.5),px=m+Math.sin(a)*t,pz=k+Math.cos(a)*t
           if(segments.some(e=>e.r!==r&&segDist(px,pz,e.p,e.q)<e.r.width*.5+1))continue
           const lift=deck(px,pz),ra=r.id===-35?[-Math.atan(1.9*Math.PI/42*Math.cos((px-631)/42*Math.PI)),a,0,'YXZ']:a
           if(r.id!==-35){
             batch.box(px,.97+lift,pz,.29,.19,span+.1,0xf3e4c8,ra)
             batch.box(px,.22+lift,pz,.41,.42,span+.1,0xd6c7ad,ra)
             batch.box(px,.71+lift,pz,.24,1.34,.24,0xfff0dc,a)
           }
           colliders.push({x:px,z:pz,w:.45,d:span,angle:a})
         }
       }
     }
   }
   if(r.tunnel)tunnel(batch,r,colliders)
 }
 for(const [x,z,rot,w] of [[-187,231,0,17],[-204,213,1,14],[-204,1,1,14],[216,218,1,9],[72,239,0,17],[-73,230,0,17],[390,20,1,9],[409,2,0,14],[216,2,1,9]]){
   for(let i=-w/2+1;i<w/2-1;i+=1.1)plaza(x+(rot?i:0),z+(rot?0:i),rot?.57:3.8,rot?3.8:.57,.081,white)
 }
 // Steps around the lake terrace descend towards the lotus beds.
 plaza(0,-65,127,10,.012)
 // The central overlook reaches the stone coping without raising the path.
 plaza(.5,-73.75,17.5,8.15,.017)
 for(const side of [-1,1]){
   const x=.5+side*8.26
   plaza(x,-73.6,.28,8.12,.022,inlay)
   for(const z of [-71.3,-76.8]){
     batch.box(x,.24,z,.48,.52,.48,0xb5a690)
     batch.box(x,.58,z,.39,.18,.39,0xffe6b6)
     batch.box(x,.72,z,.51,.11,.51,0x41554d)
   }
 }
 for(const z of [-77.03,-76.65])plaza(.5,z,16.4,.11,.022,inlay)
 for(let x of [-39,-15,0,15,39])plaza(x,-60,5,14,.018)
 for(let i=0;i<4;i++)for(let side of [-1,1]){
   const z=-69.23-.65*i,x=side*39.4
   batch.box(x,.238-i*.064,z,23,.46-i*.112,.67,i%2?0xece0c8:0xded5bf)
 }
 for(let z of [-54,-33])plaza(0,z,102,12,.014)
 for(let side of [-1,1]){
   plaza(side*51.3,30,7.4,124,.016)
   plaza(side*39.5,12,6.4,83,.015)
   for(let z of [-17,8,32,55])plaza(side*52.4,z,34,3.1,.018)
 }
 for(let i=-2;i<=2;i++)plaza(i*6.47,-31,.25,9,.024,inlay)
 for(let x of [-9,9])for(let j=0;j<2;j++)plaza(x+j*.42,-31,.19,9,.024,inlay)
 for(let i=-6;i<=6;i++)plaza(i*1.15,-42.04,.64,13.4,.083,white)
 tile.flat([[-252,-47],[-238,-39],[-211,-27],[-200,-40],[-217,-67],[-246,-72]],.022)
 for(let x of [-11,11])plaza(x,-42.04,.34,13.4,.082,white)
 const ground=[lawn,bank,tile.build(root,{map:pave}),edge.build(root,{color:0xb9b4aa}),road.build(root,{map:asphalt}),
   white.build(root,{color:0xf2eee2}),gold.build(root,{color:0xebb758}),inlay.build(root,{color:0xb2896f})]
 const mats={},rim=new T.TorusGeometry(.28,.042,5,14)

 for(const pitch of campus.pitches){
   const r=rect(pitch.pts),{x,z,w,d,angle}=r,kind=pitch.kind
   if(kind==='soccer'&&w>70)continue
   if(!mats[kind])mats[kind]=new T.MeshLambertMaterial({map:paintCourt(kind)})
   const n=Math.max(1,Math.round(w/((kind==='soccer'?100:33))))
   for(let i=0;i<n;i++){
     const distance=w/n*(i+.5-n/2)
     let g=new T.PlaneGeometry(w/n*.982,d*.97,8,5);g.rotateX(-Math.PI/2)
     const m=new T.Mesh(g,mats[kind]);m.position.set(x+Math.cos(angle)*distance,height(x,z)+.082,z-Math.sin(angle)*distance)
     const points=g.attributes.position,co=Math.cos(angle),si=Math.sin(angle)
     for(let k=0;k<points.count;k++){
       const u=points.getX(k),v=points.getZ(k)
       points.setY(k,height(m.position.x+u*co+v*si,m.position.z-u*si+v*co)-height(x,z))
     }
     g.computeVertexNormals()
     m.rotation.y=angle;m.receiveShadow=true;root.add(m)
     for(let side of [-1,1]){
       const local=(a,b=0)=>[x+Math.cos(angle)*a+Math.sin(angle)*b,z-Math.sin(angle)*a+Math.cos(angle)*b]
       const u=distance+side*(w/n*.456)
       let [px,pz]=local(u),y=height(px,pz)
       if(kind==='basketball'){
          batch.box(px,y+1.73,pz,.18,3.42,.21,0x1a7562,angle)
          batch.box(px,y+3.44,pz,.15,1.24,2.01,0xe5f2ee,angle)
          let [kx,kz]=local(u-.4*side)
          batch.add(rim,kx,y+3.08,kz,1,1,1,0xf15636,[Math.PI/2,0,0])
          for(let j of [-1,1])batch.box(px+Math.sin(angle)*.96*j,y+3.44,pz+Math.cos(angle)*.96*j,.19,1.29,.09,0x228277,angle)
       }
       if(kind==='soccer'){
          for(let j of [-1,1])batch.box(px+Math.sin(angle)*3.7*j,y+1.29,pz+Math.cos(angle)*3.7*j,.14,2.58,.14,0xfffaf3,angle)
          batch.box(px,y+2.51,pz,.14,.14,7.52,0xfffffc,angle)
       }
     }
   }

 }
 return ground
}
function tunnel(B,r,colliders){
 const [x,z]=r.pts[0],[u,v]=r.pts.at(-1),a=Math.atan2(u-x,v-z),l=Math.hypot(u-x,v-z),w=r.width+3
 const pos=(off,t)=>[x+Math.sin(a)*t+Math.cos(a)*off,z+Math.cos(a)*t-Math.sin(a)*off]
 for(let i=0;i<20;i++){
   let t=(i+.5)*l/20,[x1,z1]=pos(0,t),ground=height(x1,z1)
   for(let n of [-1,1]){
     const [m,k]=pos(n*w/2,t)
     B.box(m,ground+3,k,.8,7.5,l/20+.12,0xafb4ac,a)
     B.box(m-n*.46*Math.cos(a),ground+1.5,k+n*.46*Math.sin(a),.12,.51,l/20+.2,0x66b0a1,a)
     colliders.push({x:m,z:k,w:.92,d:l/20+.1,angle:a})
   }
   B.box(x1,ground+6.95,z1,w+1,1,l/20+.2,0x8f9994,a)
   if(i%2===0)B.box(x1,ground+6.38,z1,3,.15,.5,0xffedb3,a,new T.MeshBasicMaterial())
   B.box(x1,ground+9,z1,w+3,3.3,l/20+.2,0x89a35e,a)
   for(let n of [-1,1]){
     const [m,k]=pos(n*14,t);B.ball(m,ground+2,k,6.8,7+Math.sin(i*.16)*4,8,0x74a34f,a)
   }
 }
}
function hipRoof(){
 const g=new T.BufferGeometry(),p=[], f=(...v)=>v.forEach(x=>p.push(...x))
 const a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],e=[-.4,1,0],h=[.4,1,0]
 f(a,e,b,b,e,h,b,h,c,c,h,d,d,h,e,d,e,a)
 const uv=[]
 for(let i=0;i<p.length;i+=3){
   const end=i>=18&&i<27||i>=45
   uv.push(end?p[i+2]*4:p[i]*11,p[i+1]*2.55)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}
function blocks(root,B,colliders){
 const roof=hipRoof()
 const mRoof=secondaryRoof()
 const shades=[0xce633b,0xd95b36,0xbf492c,0xd66b3b],rnd=rng(361)
 const walls=[0xf6e9cd,0xf3e9d9,0xfff5dc,0xe8e2cd]
 const windowSurface=new Surface(),entrances=new Surface()
 const windowTexture=facadeMap()
 function building(x,z,w,d,a,lv,kind){
   const h=lv*3.45+1.2,y=height(x,z),c=Math.cos(a),s=Math.sin(a),clr=walls[Math.floor(rnd()*4)]
   const pos=(i,j)=>[x+c*i+s*j,z-s*i+c*j]
   const box=(i,k,j,l,m,n,color)=>{let [x,z]=pos(i,j);B.box(x,y+k,z,l,m,n,color,a)}
   box(0,h/2-1,0,w,h+1.8,d,clr);box(0,.6,0,w+.8,1.48,d+.8,0xbead98)
   box(0,h-.15,0,w+.8,.6,d+.8,0xfff7e0)
   B.add(roof,x,h+y,z,w+2,clamp(d*.21,2,5),d+2,shades[Math.floor(rnd()*4)],a,mRoof)
   box(0,h+clamp(d*.21,2,5),0,(w+2)*.82,.4,.58,0xa73723)
   for(const side of [1,-1]){
     let [x1,z1]=pos(-w/2,side*(d*.5+.04)),[x2,z2]=pos(w/2,side*(d*.5+.04))
     const count=Math.max(2,Math.round(w/3.2))
     windowSurface.quad([x1,y+1.2,z1],[x2,y+1.2,z2],[x2,y+h-.4,z2],[x1,y+h-.4,z1],[[0,0],[count,0],[count,lv],[0,lv]])
     for(let i=0;i<=w;i+=w/Math.max(2,Math.round(w/12)))box(i-w/2,h*.5,side*(d*.5+.15),.6,h,.45,0xfff8e5)
     box(0,1.8,side*(d/2+.21),4.42,3.58,.53,0x374d56)
     box(0,3.8,side*(d/2+.6),5,.5,2,0xe9d2b3)
     const pt=(dx,dy)=>{const [u,v]=pos(dx*side,side*(d*.5+.484));return [u,y+dy,v]}
     entrances.quad(pt(-2.11,.1),pt(2.11,.1),pt(2.11,3.51),pt(-2.11,3.51),[[0,0],[1,0],[1,1],[0,1]])
     for(let sign of [-1,1])box(2.28*sign,1.82,side*(d/2+.34),.24,3.56,.49,0xc1b19f)
     for(let k=1;k<lv;k++)box(w*.5*side,k*3.45+2.6,0,.12,1.8,d*.24,0x517381)
   }
   colliders.push({x,z,w:w+.6,d:d+.6,angle:a})
 }
 for(let b of campus.buildings){
   if(b.kind==='dormitory'||customFaculty(b)||customAthletics(b))continue
   if(b.name.includes('主楼群'))continue
   if(b.name==='北区食堂'){
     building(939,-121,72,34,-Math.PI*.5,3)
     building(917,-91,45,24,.99,3);continue
   }
   if(b.name==='学生活动中心')continue
   if(b.name==='公共教学楼1号楼'){
     building(-258,-107,122,16,-1.04,6);building(-219,-133,92,16,-1.29,6)
     building(-212,-74,44,12,.43,5);building(-257,-158,51,11,.4,5);continue
   }
   let {x,z,w,d,angle:a}=rect(b.pts)
   if(d>51){
     for(const n of [-1,1])building(x+Math.sin(a)*n*(d*.5-10),z+Math.cos(a)*n*(d*.5-10),w-4,18,a,b.levels||5)
     building(x-(w/2-9)*Math.cos(a),z+(w/2-9)*Math.sin(a),d-30,12,a+Math.PI/2,4)
   }else building(x,z,w,d,a,b.levels||5)
 }
 windowSurface.build(root,{map:windowTexture}).userData.hasWindowTexture=true
 entrances.build(root,{map:entranceMap()})
}

function makeFrond(){
 const pos=[],idx=[],uv=[]
 for(let j=0;j<=10;j++){
   const t=j/10,h=1.45*Math.sin(t*2.65)-t*t*1.8
   const w=Math.sin(Math.PI*t)**.68*.69
   pos.push(t*4,h-w*.66,-w,t*4,h,0,t*4,h-w*.62,w)
   uv.push(t,0,t,.5,t,1)
   if(j<10)for(const n of [0,1]){
     const i=j*3+n;idx.push(i,i+1,i+4,i,i+4,i+3)
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
function plant(root,B,colliders){
 const rnd=rng(5923),oneOf=list=>list[Math.floor(list.length*rnd())]
 const branch=makeFrond(),leaf=palmMaterial(),crown=canopy(),shade=contactShade(B)
 const trunks=new T.BufferGeometry().copy(new T.CylinderGeometry(.17,.32,2,9))
 const bark=new T.MeshLambertMaterial({map:makeCanvas(256,512,(g)=>{
   const pick=rng(812)
   g.fillStyle='#fffbf3';g.fillRect(0,0,256,512)
   for(let i=0;i<680;i++){
     g.fillStyle=i%2?'#85625050':'#563c3226'
     g.fillRect(pick()*256,pick()*512,1+pick()*3,5+pick()*82)
   }
 })})
 const mature=avenueTrees(B,crown,bark,shade)
 const greens=[0x759e4b,0x618b46,0x4a7b4a,0x759b46,0x87a950,0x406f4d,0x507f46]
 const bright=[0xd4656e,0xe1816c,0xf5b76e,0xe88697]
 const light=root.userData.streetLamp=new T.MeshBasicMaterial()
 const lamps=root.userData.lamps=[[668.94,8.45,-77.69]]
 for(let s of [-1,1])for(const z of [-71.3,-76.8])lamps.push([.5+s*8.26,.58,z])
 const trees=[], flower=(x,z,r)=>{const y=height(x,z)
   B.add(crown.geo,x,y+.35*r,z,r*.88,.58*r,r*.8,oneOf(greens),rnd()*TAU,crown.material)
   shade(x,y+.04,z,r*2.3)
   for(let j=0;j<4;j++)B.add(crown.geo,x+(rnd()-.5)*1.1*r,y+.88*r,z+(rnd()-.5)*1.1*r,.35*r,.24*r,.33*r,oneOf(bright),rnd()*TAU,crown.material)
 }
 function palm(x,z,h){
   let y=height(x,z)
   B.add(trunks,x,y+h/2,z,1,h*.5,1,0x977650,0,bark)
   shade(x,y+.034,z,4.32)
   B.stick(x,y+.4,z,.327,.86,.327,0xe5ded4)
   for(let j=0;j<9;j++)B.stick(x,y+h-j*h*.105,z,.22+j*.016,.09,.22+j*.016,0x72583d)
   B.ball(x,y+h,z,.68,.86,.66,0x49783f)
   const yaw=rnd()*TAU
   for(let j=0;j<15;j++){
     let sc=.77+rnd()*.42
     B.add(branch,x,y+h-.25,z,sc,sc,sc,oneOf(greens),[0,yaw+j*2.4,j*.055-.19,'YXZ'],leaf)
   }
   trees.push({x,z,w:.58,d:.58})
 }
 function tree(x,z,s,pretty=false){
   let y=height(x,z),h=3.8*s
   // Sample the original layout sequence before choosing the local tree form.
   // Changes to hero trees must not move trees at unrelated survey cameras.
   const hue=pretty?0xffa1ab:oneOf(greens)
   const lane=Math.abs(x+204)<15||Math.abs(x-216)<14
   const span=lane?1.34:1.03
   const yaw=rnd()*TAU
   const limbs=Array.from({length:4},(_,k)=>({
     angle:k*1.56+rnd(),rise:1.17+rnd(),thick:1.22+rnd()*.74,
     tint:pretty?oneOf(bright):oneOf([hue,oneOf(greens)]),spin:rnd()*TAU
   }))
   // Keep all surveyed camera positions free without changing the next seed.
   if(campusViews.some(p=>Math.abs(p.x-x)<1.14&&Math.abs(p.z-z)<1.14))return
   if(Math.abs(x+204)<15&&z>0&&z<220){
      mature(x,z,s,pretty)
      trees.push({x,z,w:.62*s,d:.62*s})
      return
   }
   if(Math.abs(x)>22&&Math.abs(x)<72&&z>51&&z<73)return
   if(Math.abs(x)>95&&Math.abs(x)<146&&z>57&&z<73)return
   if(Math.abs(x+88)<5&&z>96&&z<130)return
   B.add(trunks,x,y+h*.5,z,1.1*s,(h+.18)*.5,1.1*s,0x795735,0,bark)
   shade(x,y+.042,z,4.6*s)
   B.stick(x,y+.46,z,.364*s,.97,.364*s,0xeee6d6)
   B.stick(x,y+.957,z,.366*s,.043,.366*s,0x87372e)
   B.add(crown.geo,x,y+h+2.45*s,z,3.57*s*span,2.42*s,3.66*s*span,hue,yaw,crown.material)
   for(const twig of limbs){
     let a=twig.angle,u=x+Math.cos(a)*2.08*s*span,v=z+Math.sin(a)*2.08*s*span
     B.branch(new T.Vector3(x,y+h*.58,z),new T.Vector3(u,y+h+.74*s,v),.128*s,0x795735)
     B.add(crown.geo,u,y+h+twig.rise*s,v,2.42*s*span,twig.thick*s,2.37*s*span,twig.tint,twig.spin,crown.material)
   }
   trees.push({x,z,w:.62*s,d:.62*s})
 }
 function lamp(x,z,a=0){
   const y=height(x,z)
   lamps.push([x+1.07*Math.sin(a),y+5.44,z+1.07*Math.cos(a)])
   B.stick(x,y+2.8,z,.085,5.6,.085,0x385454);B.stick(x,y+.46,z,.16,1,.16,0x2d4347)
   B.box(x+.57*Math.sin(a),y+5.6,z+.57*Math.cos(a),.18,.17,1.4,0x374552,a)
   B.box(x+1.07*Math.sin(a),y+5.49,z+1.07*Math.cos(a),.3,.09,.82,0xffebb2,a,light)
 }
 const play=campus.pitches.map(p=>{
   const r=rect(p.pts)
   if(p.kind==='soccer'&&r.w>70)return r.x>0?{...r,w:181,d:96}:{...r,w:119,d:70,z:r.z-3.3}
   return r
 })
 function clear(x,z,gap=0){
   return !isPlaza(x,z)&& !colliders.some(b=>contains(b,x,z,gap))&&!wet(x,z)&&!play.some(p=>contains(p,x,z,1))
 }
 for(let n of [-1,1]){
   for(let j=0;j<10;j++){
     let z=100+j*13.2,x=38*n
     B.box(x,.10,z,4.5,.27,4.5,0xf3eada)
     B.box(x,.25,z,4.05,.13,4.05,0x87ab59)
     palm(x,z,7.45+rnd()*2.8)
     for(let u of [-1,1])flower(x+u*1.2,z,.88)
     if(j%2===1)lamp(n*34,z+1,-n*Math.PI/2)
   }
   for(let j=0;j<15;j++){
     const z=112+7.24*j
     tree(n*(51+rnd()*5),z,1.1+rnd()*.37,j%7===4)
     for(let i=0;i<3;i++)flower(n*(45+rnd()*1.6),z+i*2.3,1.55)
   }
   for(let j=0;j<26;j++){
     let z=150+j*1.92
     if(z<153||z>199)continue
     // Low shrubs along the pool leave the inner lanes open.
     if(j<3||j>22)flower(n*18,z,.62)
   }
   for(let j=0;j<14;j++)palm(n*(68+9.3*j),210+rnd()*3,7+rnd()*3)
 }
 for(let r of campus.roads){
   if(r.tunnel||r.bridge||r.kind==='footway'||r.id<=-44||r.id===-20)continue
   const w=r.width
   let gap=6
   for(let j=1;j<r.pts.length;j++){
     let [x,z]=r.pts[j-1],[u,v]=r.pts[j],len=Math.hypot(u-x,v-z)
     if(len<.1)continue
     const dx=(u-x)/len,dz=(v-z)/len
     for(;gap<len;gap+=10.8+rnd()*4){
       for(let n of [-1,1]){
         let t=(w/2+2.54+rnd()*1.35)*n,m=x+gap*dx-t*dz,k=z+gap*dz+t*dx
         if(!clear(m,k,1.8)||nearRoad(m,k).d<2)continue
         if(m>-510&&m<-427&&k>109&&k<189)continue
         if(m>-257&&m<-214&&k<-20&&k>-66)continue
         // The forecourt and the central vista across Qixia Lake remain open.
         if(Math.abs(m)<10&&k>-57&&k<-26 || Math.abs(m+29)<6&&k<-46&&k>-64)continue
         if(Math.abs(m)<30&&k>-35&&k<-26)continue
         if(rnd()>.11)tree(m,k,.84+rnd()*.5,rnd()<.055)
         if(n>0&&rnd()<.48)lamp(m+dz*n*1.5,k-dx*n*1.5,Math.atan2(dz,-dx))
         else if(w>8&&rnd()<.36)flower(m+2*dx,k+2*dz,1.24)
       }
     }
     gap-=len
   }
 }
 // Courtyard understory, flame-coloured kapok, and evergreen shade.
 for(let n of [-1,1]){
   for(let j=0;j<4;j++){
     // Keep the mature tree and its whole understory on the courtyard side.
     let z=j===3?48:-8+j*22
     tree(n*45,z,1.02+j*.1,j===2)
     for(let i=-2;i<=2;i++)flower(n*45,z+i*1.76,1.09)
   }
   for(let j=0;j<6;j++){
     const x=n*(8.34+j*4.3)
     B.box(x,.12,-30.95,4.31,.31,1.48,0xd4c3ae)
     B.box(x,.3,-30.95,4.31,.1,1.55,0xece3d2)
     for(let i=-1;i<=1;i++)flower(x+1.29*i,-30.95,.86)
     if(j===2||j===5)tree(x,-31,1.02)
   }
   colliders.push({x:19.08*n,z:-30.95,w:25.8,d:1.47})
   for(let j=0;j<4;j++){
     let x=n*(14.45+4.08*j)
     B.box(x,.18,93.57,3.8,.37,1.53,0xd4c4b3)
     B.box(x,.39,93.57,4,.15,1.65,0xfcf4da)
     for(let k=-1;k<=1;k++)flower(x+k*1.26,93.57,.98)
     colliders.push({x,z:93.57,w:4,d:1.61})
   }
 }
 for(let i=0;i<1120;i++){
   let x=rnd()*2230-1010,z=270-rnd()*950
   if(!clear(x,z,4)||nearRoad(x,z).d<5||Math.hypot(x+235,z+494)<30)continue
   if(Math.abs(x)<65&&z>-84&&z<70 || x>-257&&x<-214&&z<-20&&z>-66)continue
   if(z< -540||Math.abs(x)>430||rnd()<.74){
     let radius=2.5+rnd()*4.4
     B.add(crown.geo,x,height(x,z)+radius*.54,z,radius,radius*.83,radius,oneOf(greens),rnd()*TAU,crown.material,false)
     trees.push({x,z,w:radius*.86,d:radius*.86})
   }else tree(x,z,.85+rnd()*.68)
 }
 // Campus plan • small planted islands above the slope. Preserve the view to both doors.
 for(const [x,z,r] of [[-476.2,142,3.3],[-459.6,128.4,2.7],[-459.8,144.3,1.25]]){
   for(let j=0;j<9;j++){
     const t=TAU*j/9,u=x+r*.85*Math.cos(t),v=z+r*.78*Math.sin(t)
     if(nearRoad(u,v).d>1.08)flower(u,v,.82)
   }
   if(r>3&&nearRoad(x,z).d>3)tree(x,z,.75)
 }
 for(const [x,z] of [[-499,153],[-491,159],[-482,155.8],[-491.5,148],[-452,116]])if(clear(x,z,1)&&nearRoad(x,z).d>1.2)lamp(x,z,.6)
 // Frame the approach, away from the road junction and the arch sightline.
 for(const [x,z] of [[-497,148],[-490,164],[-481,160],[-495,133]]){
   if(clear(x,z,2)&&nearRoad(x,z).d>2.2)tree(x,z,.86)
 }
 for(let i=0;i<14;i++)for(const side of [-1,1]){
   const x=-501+i*1.23+side*2.6,z=159-i*.61+side*5.35
   if(clear(x,z,1)&&nearRoad(x,z).d>1.15)flower(x,z,.6+.12*Math.sin(i*4))
 }
 // Low azalea borders on the Ruogu approach and an opening by each staircase.
 for(const b of campus.buildings){
   if(b.kind!=='dormitory')continue
   const {x,z,w,d,angle}=rect(b.pts)
   if(x<900||z>-360)continue
   const c=Math.cos(angle),s=Math.sin(angle)
   for(const sign of [-1,1])for(let i=-w/2;i<=w/2;i+=1.64){
     if(Math.abs(i)<3.6)continue
     const a=x+i*c+sign*s*(d/2+4.8),v=z-i*s+sign*c*(d/2+4.8)
     if(!clear(a,v,1.34)||nearRoad(a,v).d<1.42)continue
     flower(a,v,.93+rnd()*.57)
   }
 }
 greenBelt(B,crown,trees,colliders,shade)
 colliders.push(...trees)
}
function details(root,B,colliders){
 const rnd=rng(74)
 const bike=createParkedBike().children[0]
 if(bike)bike.geometry.userData.parked=true
 for(let [x,z,n,a] of [[-211,-47,9,1.57],[-13,-33.12,6,0],[14,-33.12,6,0],[-29,123,6,Math.PI*.5],[31,176,4,-1.6],[44,209,5,-1.65],[-45,96,9,0],[82,111,11,0],[-194,31,7,1.57],[-171,-17,6,0],[396,14,6,Math.PI*.5],[877,-21,8,1.57],[-532,121,10,0]]){
   for(let j=0;j<n;j++){
     let u=x+Math.cos(a)*j*.98,v=z-Math.sin(a)*j*.98
     B.add(bike.geometry,u,height(u,v)+.075,v,1,1,1,0xffffff,a+rnd()*.21,bike.material)
   }
 }
 function sign(x,z,a,label,english){
   const t=makeCanvas(512,144,(g,w,h)=>{
     g.fillStyle='#26675c';g.fillRect(0,0,w,h);g.strokeStyle='#fffbe7';g.lineWidth=5;g.strokeRect(7,7,w-14,h-14)
     g.fillStyle='#fffbe7';g.font='bold 62px sans-serif';g.textAlign='center';g.fillText(label,256,77)
     g.font='bold 27px sans-serif';g.fillText(english,256,118)
   })
   const y=height(x,z)
   // Smoked red brick, glazed green lattice and pale stone, following
   // the 2018 campus road identification system.
   B.box(x,y+.22,z,1.41,.51,.96,0xcbbaa7,a)
   B.box(x,y+1.62,z,.68,2.45,.46,0xa94029,a)
   for(let j=0;j<10;j++)B.box(x,y+.57+j*.221,z,.69,.024,.47,0xe2ad8f,a)
   for(let side of [-1,1]){
     const u=x+side*.376*Math.cos(a),v=z-side*.376*Math.sin(a)
     B.box(u,y+1.48,v,.094,2.24,.5,0xeee2c8,a)
   }
   B.box(x,y+2.56,z,3.88,.23,.48,0xddc8a3,a)
   B.box(x,y+3.81,z,4.06,.19,.53,0xc4ac8a,a)
   B.box(x,y+3.96,z,4.23,.14,.61,0x2e6450,a)
   if(nearRoad(x,z).d>0)colliders.push({x,z,w:1.18,d:.78,angle:a})
   const m=new T.Mesh(new T.BoxGeometry(3.75,1.06,.16),new T.MeshLambertMaterial({map:t}))
   m.position.set(x,y+3.18,z);m.rotation.y=a;root.add(m)
 }
 for(let s of [[ -194,202,0,'南洋路','NANYANG RD.'],[58,223,0,'嘉庚大道','JIAGENG AVE.'],[-190,-9,0,'至善大道','ZHISHAN AVE.'],[208,15,0,'学人路','XUEREN RD.'],[381,13,0,'南侨路','NANQIAO RD.'],[-495,164.9,-.25,'南光园区 →','NANGUANG'],[-493,211,0,'南光路','NANGUANG RD.'],[-165,-39,0,'栖霞路','QIXIA RD.'],[-643,-261,1,'南区隧道','SOUTH TUNNEL'],[884,18,1.57,'北区','NORTH CAMPUS'],[-195,11,-.36,'南洋路','NANYANG RD.'],[-211,-40,0,'公共教学楼一号','PUBLIC TEACHING  01']])sign(...s)
 districtProps(B,colliders)
 avenueFittings(root,B,bike,contactShade(B),colliders)

}
function districtProps(B,colliders){
 const shade=contactShade(B)
 function bench(x,z,a){
   if(colliders.some(b=>contains(b,x,z,1.46)))return
   const u=(v,w)=>[x+v*Math.cos(a)+w*Math.sin(a),z-v*Math.sin(a)+w*Math.cos(a)]
   const b=(v,y,k,w,h,d,tint)=>{const [px,pz]=u(v,k);B.box(px,y,pz,w,h,d,tint,a)}
   for(let s of [-1,1]){
     b(s*.91,.21,0,.2,.42,.51,0xb2aa98)
     b(s*.91,.59,-.28,.098,.83,.11,0x444e46)
     b(s*.91,.67,0,.091,.062,.68,0x444e46)
   }
   for(let j=-2;j<=2;j++)b(0,.48,j*.125,2.7,.076,.11,j%2?0x945838:0xb1724b)
   for(let j=0;j<3;j++)b(0,.68+j*.15,-.33,2.65,.127,.066,0xaa6845)
   shade(x,.047,z,3.66,1.56,a)
   colliders.push({x,z,w:2.65,d:.66,angle:a})
 }
 for(let side of [-1,1]){
   for(let z of [119,145,173,199,212])bench(side*37.8,z,-side*Math.PI*.5)
   for(let x of [10,21,38,51,58])bench(x*side,-60.58,Math.PI)
   for(let z of [20,72,113,138,182])bench(-204+side*9.4,z,-side*Math.PI*.5)
 }
 for(let side of [-1,1])for(let z of [13,60,108,176,205]){
   const x=-204.17+side*3.54
   const zz=z+side*8
   B.box(x,.061,zz,.22,.024,2.71,0xf0efe0,0,undefined,false)
   for(let s of [-1,1])B.box(x+s*.284,.061,zz-side*1.04,.23,.026,1.32,0xf0efe0,side*s*.52,undefined,false)
 }
 for(let x of [-195.83,-212.47])for(let j=0;j<113;j++){
   let z=3+j*1.87
   if(z>139&&z<156)continue
   B.box(x,.061,z,.23,.18,1.83,j%3?0xc6bfb5:0xafa799,0,undefined,false)
 }
 // Metal drainage grilles interrupt the curb on both sides.
 for(let x of [-197.42,-210.92])for(let j=0;j<9;j++){
   const z=14+j*24
   B.box(x,.077,z,.42,.015,.81,0x3b4c4e,0,undefined,false)
   for(let k=-3;k<=3;k++)B.box(x,.088,z+k*.108,.41,.014,.043,0x809093,0,undefined,false)
 }
}
export function landscape(root,B,colliders){
 const ground=terrain(root,B,colliders)
 blocks(root,B,colliders)
 buildResidences(root,B,colliders)
 buildActivities(root,B,colliders)
 buildFaculties(root,B,colliders)
 buildAthletics(root,B,colliders)
 buildShoreSites(root,B,colliders)
 plant(root,B,colliders)
 understory(B)
 lotuses(B,wet)
 details(root,B,colliders)
 residenceEntries(root,B,colliders)
 groundShade(ground,colliders,root.userData.lamps,root.parent.userData.atmosphere)
 B.done()
 seaBreeze(root,root.parent.userData.atmosphere)
}
