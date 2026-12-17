import * as T from 'three'
import {TAU,contains,makeCanvas,rng,nearRoad,Surface} from './geometry.js'

// Metric, seamless pavement. Asphalt ribbon UVs run across the carriageway.
export function groundMap(color,mode){
 const rnd=rng(297),size=mode==='tile'?768:512
 const tex=makeCanvas(size,size,(g,w,h)=>{
   g.fillStyle=color;g.fillRect(0,0,w,h)
   const patch=(x,y,r,tone)=>{
     const p=g.createRadialGradient(x,y,0,x,y,r)
     p.addColorStop(0,tone);p.addColorStop(1,tone.slice(0,7)+'00')
     g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r)
   }
   if(mode==='tile'){
     // Warm stone with separate joints, bevels, and slight variations between slabs.
     for(let j=0;j<12;j++)for(let i=-1;i<8;i++){
       const x=i*96+(j%2)*48,y=j*64
       g.fillStyle='rgba(112,92,71,'+(.015+.138*rnd())+')';g.fillRect(x,y,96,64)
       g.fillStyle='#67584b54';g.fillRect(x,y,96,1.36);g.fillRect(x,y,1.36,64)
       g.fillStyle='#fff8e998';g.fillRect(x+1.5,y+1.5,94,1.14);g.fillRect(x+1.4,y+1.35,.84,61)
       g.fillStyle='#59483a27'
       for(let i=0;i<5;i++)g.fillRect(x+rnd()*85,y+62.5,rnd()*7,.85+rnd()*1.45)
     }
     for(let j=0;j<345;j++)patch(rnd()*w,rnd()*h,4+rnd()*50,j%2?'#a383580d':'#ffffff26')
   }else if(mode==='grass'){
     for(let j=0;j<275;j++){
       const x=rnd()*w,y=rnd()*h,r=6+rnd()*68,tone=['#3473525d','#6093415e','#e9c87347','#bfd18458'][j%4]
       patch(x,y,r,tone)
       if(x<r||x>w-r)patch(x+(x<r?w:-w),y,r,tone)
       if(y<r||y>h-r)patch(x,y+(y<r?h:-h),r,tone)
     }
     for(let i=0;i<22000;i++){
       g.fillStyle=i%2?'#f8db9332':'#2447352a'
       g.fillRect(rnd()*w,rnd()*h,1+rnd(),1+rnd()*4)
     }
   }else{
     for(let j=0;j<550;j++)patch(rnd()*w,rnd()*h,4+rnd()*41,j%2?'#0e273212':'#ebe5dc12')
     // Faint, abraded tracks in the two 7 m lanes; no tire marks on paving.
     for(const x of [0,.18,.32,.68,.82,1]){
       const p=g.createLinearGradient((x-.067)*w,0,(x+.067)*w,0)
       p.addColorStop(0,'#21263000');p.addColorStop(.5,'#2826381a');p.addColorStop(1,'#21263000')
       g.fillStyle=p;g.fillRect((x-.068)*w,0,w*.136,h)
     }
     for(let i=0;i<3;i++){
       let x=rnd()*w,y=rnd()*h
       g.strokeStyle='#35363242';g.lineWidth=.73;g.beginPath();g.moveTo(x,y)
       for(let j=0;j<18;j++)g.lineTo(x+=rnd()*4-1,y+=rnd()*8-3)
       g.stroke()
     }
   }
   const pixels=g.getImageData(0,0,w,h),a=pixels.data
   for(let i=0;i<a.length;i+=4){
     const n=(rnd()-.5)*(mode==='tile'?24:mode==='grass'?44:32)+(rnd()<.04?(rnd()-.5)*124:0)
     a[i]+=n;a[i+1]+=n;a[i+2]+=n
   }
   g.putImageData(pixels,0,0)
 })
 tex.repeat.setScalar(mode==='grass'?.067:mode==='road'?1/14:1/7.2)
 tex.anisotropy=8
 return tex
}

// A low frequency sky-occlusion field, shared by road, sidewalk and lawn.
// It stays under the canopy even where the real-time sun shadow frustum ends.
export function groundShade(meshes,colliders,lamps=[],air){
 // Bake scalar light footprints once, sampled in world space so even a road
 // on a slope receives the pool without a separate translucent decal.
 const w=1344,h=576,rad=new Uint8Array(w*h)
 for(const [x,y,z] of lamps){
   const cx=(x+1344)*.5,cy=(z+768)*.5
   const r=y<1?1.7:5.7
   for(let j=Math.max(0,Math.floor(cy-r));j<=cy+r&&j<h;j++){
     for(let i=Math.max(0,Math.floor(cx-r));i<=cx+r&&i<w;i++){
       const d=((i+.5-cx)**2+(j+.5-cy)**2)/(r*r)
       const power=Math.round(255*Math.max(0,1-d)**3)
       rad[i+j*w]=Math.min(255,rad[i+j*w]+power)
     }
   }
 }
 const lampField=new T.DataTexture(rad,w,h,T.RedFormat)
 lampField.magFilter=T.LinearFilter
 lampField.minFilter=T.LinearFilter
 lampField.needsUpdate=true
 const map=makeCanvas(1536,1152,(g,w,h)=>{
   g.fillStyle='#fff';g.fillRect(0,0,w,h)
   g.setTransform(2,0,0,2,780,516)
   const gradient=(x,z,a,b,tint)=>{
     g.save();g.translate(x,z);g.scale(a,b)
     const fill=g.createRadialGradient(0,0,0,0,0,1)
     fill.addColorStop(0,tint);fill.addColorStop(.48,tint.slice(0,7)+'33');fill.addColorStop(1,tint.slice(0,7)+'00')
     g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore()
   }
   for(const c of colliders){
     const {x,z,w,d,angle}=c
     if(x<-340||x>330||z<-202||z>291)continue
     if(w<.94&&d<.94){
       if(Math.abs(z-62)<4&&Math.abs(x)<155)continue
       const n=Math.abs(x+204)<14?1.55:1
       gradient(x,z,7*n,6*n,'#1111118a')
     }else if(w>2||d>2){
       g.save();g.translate(x,z);g.rotate(-(angle||0))
       for(const k of [6,3,1.5,.6]){
         g.fillStyle='#16161619';g.fillRect(-w/2-k,-d/2-k,w+k*2,d+k*2)
       }
       g.restore()
     }
   }
   for(const side of [-1,1]){
     for(let j=0;j<11;j++)gradient(-204+side*11,10+j*19,8,17,'#11111152')
   }
 })
 map.colorSpace=T.NoColorSpace;map.channel=1;map.flipY=false
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 for(const mesh of meshes){
   const g=mesh.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2)
   for(let i=0;i<p.count;i++){
     uv[i*2]=(p.getX(i)+390)/768
     uv[i*2+1]=(p.getZ(i)+258)/576
   }
   g.setAttribute('uv1',new T.BufferAttribute(uv,2))
   mesh.material.aoMap=map;mesh.material.aoMapIntensity=.86
   mesh.material.onBeforeCompile=shader=>{
     shader.uniforms.lampField={value:lampField}
     shader.uniforms.lampGlow=air.lampGlow
     shader.fragmentShader='uniform sampler2D lampField; uniform float lampGlow;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
       #include <aomap_fragment>
       if(lampGlow>.03){
         vec2 uvLamp=(vAoMapUv*vec2(768.,576.)+vec2(954.,510.))/vec2(2688.,1152.);
         float bulb=texture2D(lampField,uvLamp).r;
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*bulb*vec3(.59,.347,.135)*lampGlow;
       }
     `)
   }
 }
}


// Mature trees have asymmetric spreading forks that rise above the cycle lanes.
// Use the existing crown batch and its alpha-tested shadow material.
export function avenueTrees(B,crown,bark,shade){
 const rnd=rng(7816),pick=a=>a[Math.floor(a.length*rnd())]
 const limb=new T.CylinderGeometry(.73,1,1,6,1,true)
 const leaves=[0x528350,0x5c8a46,0x669249,0x3e7e51,0x65965b,0x79a24b]
 const trunkColor=[0x84694a,0x746351,0x685742,0x766245]
 function branch(a,b,r,tint,material=bark){
   const span=b.clone().sub(a),m=a.clone().lerp(b,.5)
   B.add(limb,m.x,m.y,m.z,r,span.length()*1.03,r,tint,
     new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),span.normalize()),material)
 }
 return function grow(x,z,s,bloom=false){
   const side=x< -204.17?1:-1,az=rnd()*TAU
   const h=(3.14+rnd()*.94)*s,clr=pick(trunkColor)
   const tint=bloom?0xce7360:pick(leaves)
   const lean=(rnd()-.48)*.7
   const base=new T.Vector3(x,-.08,z),low=new T.Vector3(x+.08*side,1.08,z+.07*lean)
   const trunk=new T.Vector3(x+(.09+rnd()*.49)*side,h,z+lean)
   branch(base,low,.405*s,0xe5decb,B.basic)
   branch(low,trunk,.36*s,clr)
   B.stick(low.x,1.04,low.z,.351*s,.05,.349*s,0x924430)
   shade(x,.037,z,8.5*s,6.6*s,az)
   for(let i=0;i<5;i++){
      const yaw=az+1.23*i
      branch(new T.Vector3(x,.236,z),new T.Vector3(x+Math.sin(yaw)*.84*s,-.12,z+Math.cos(yaw)*.84*s),s*.121,clr)
   }
   let height=h+(4.1+rnd()*1.2)*s
   // The crown width is independent of the trunk angle.
   B.add(crown.geo,trunk.x,height,z,4.86*s,2.73*s,4.73*s,tint,rnd()*TAU,crown.material)
   for(let j=0;j<6;j++){
      const yaw=az+1.048*j+rnd()*.41
      const dir=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw))
      const at=(dist,y)=>new T.Vector3(trunk.x+dir.x*dist*s,y,trunk.z+dir.z*dist*s)
      const start=low.clone().lerp(trunk,.73+.05*j)
      const shoulder=at(1+rnd()*.7,h+(1+rnd()*.8)*s)
      const elbow=at(2.3+rnd(),shoulder.y+(.15+rnd())*s)
      elbow.z+=(rnd()-.5)*1.37
      const length=3.28+rnd()*1.83
      const end=at(length,elbow.y+(.69+rnd()*.97)*s)
      branch(start,shoulder,.211*s,clr)
      branch(shoulder,elbow,.159*s,clr)
      branch(elbow,end,.102*s,clr)
      const radius=s*(2.74+rnd()*1.2),lit=rnd()<.4?pick(leaves):tint
      B.add(crown.geo,end.x,end.y+.84*s,end.z,radius,(1.62+rnd()*.83)*s,radius*.98,lit,rnd()*TAU,crown.material)
      // Secondary upright and trailing boughs break the silhouette.
      const tip=at(length+.36,elbow.y+.73*s)
      tip.x+=dir.z*2.02*s;tip.z-=dir.x*2.02*s
      branch(elbow,tip,.093*s,clr)
      B.add(crown.geo,tip.x,tip.y+.6*s,tip.z,2.46*s,(1.06+rnd()*.84)*s,2.3*s,lit,rnd()*TAU,crown.material)
      if(j%2===0){
         const up=at(2.2,height)
         branch(shoulder,up,.12*s,clr)
         B.add(crown.geo,up.x,up.y+1.14*s,up.z,3.1*s,1.8*s,2.85*s,lit,rnd()*TAU,crown.material)
      }
   }
 }
}

// Planted pockets between the south-side paths keep the road clear.
// Derive street-furniture placement only from the deterministic game plan.
export function greenBelt(B,crown,trees,colliders,shade){
 const rnd=rng(6672),pick=a=>a[Math.floor(a.length*rnd())]
 const colors=[0x589158,0x3c7850,0x568043,0x63874c,0x769854,0x719255]
 const shrubs=[0x42664a,0x3a7852,0x5a8a49,0x759a45,0x689555]
 const isFree=(x,z,r)=>nearRoad(x,z).d>r&&!colliders.some(c=>contains(c,x,z,r))&&!trees.some(c=>contains(c,x,z,r))
 for(let j=0;j<4;j++)for(let i=0;i<16;i++){
   const x=-232-rnd()*8-j*18,z=25+rnd()*11+i*11.5
   if(!isFree(x,z,4.25))continue
   const s=.76+rnd()*.84
   B.stick(x,2.56*s,z,.33*s,5.22*s,.33*s,0x736551)
   B.add(crown.geo,x,6.84*s,z,6.31*s,4.23*s,5.38*s,pick(colors),rnd()*TAU,crown.material)
   for(let t=0;t<3;t++){
     const a=t*2+z
     B.add(crown.geo,x+2.6*s*Math.cos(a),5.37*s,z+2.6*s*Math.sin(a),3.37*s,2.72*s,3.24*s,pick(colors),rnd()*TAU,crown.material)
   }
   trees.push({x,z,w:.62*s,d:.62*s})
 }
 const bushes=(x,z,r,hue=pick(shrubs))=>{
    B.add(crown.geo,x,.39*r,z,1.17*r,.72*r,1.27*r,hue,rnd()*TAU,crown.material)
    shade(x,.035,z,3*r,2.69*r)
 }
 for(let i=0;i<152;i++){
   const x=-222-rnd()*26,z=6+rnd()*202
   if(nearRoad(x,z).d>5)bushes(x,z,1.33+rnd()*1.2)
 }
 for(const side of [-1,1]){
   for(let z=6;z<212;z+=1.26){
     if(Math.sin(z*.143+side)<-.48||side>0&&z>135&&z<162||side>0&&z>88&&z<101||side<0&&z>42&&z<61)continue
     const x=-204.16+side*(12.4+rnd()*.57)
     if(nearRoad(x,z).d<2.7||colliders.some(c=>contains(c,x,z,1.7)))continue
     bushes(x,z,.72+rnd()*.33)
   }
   // Border hedges follow the flower beds and sit outside the portal sight lines.
   for(let i=0;i<59;i++){
      const z=111+i*1.9
      if(i%23<3)continue
      bushes(side*47.98,z,1.13+rnd()*.47)
   }
   for(let i=0;i<24;i++){
      const x=side*(39+i*1.6),z=265+rnd()
      bushes(x,z,1.19+rnd()*.46)
      if(i>4&&i%5===3){
        B.stick(x,3.2,z+5,.3,6.4,.3,0x866247)
        B.add(crown.geo,x,8.1,z+5,4.6,4,5.2,pick(colors),rnd()*TAU,crown.material)
        B.add(crown.geo,x+side*2.6,6,z+6,3.8,2.9,4.6,pick(colors),rnd()*TAU,crown.material)
      }
   }
 }
}


// Small details share materials, including road markings and the tactile strip.
export function avenueFittings(root,B,bike,shade,colliders){
 const rnd=rng(236),pick=a=>a[Math.floor(a.length*rnd())]
 const stripe=new Surface(),fallen=new Surface(),covers=new Surface()
 const stripTex=makeCanvas(64,256,(g,w,h)=>{
   g.fillStyle='#c39759';g.fillRect(0,0,w,h)
   for(let i=0;i<4;i++){
     g.fillStyle='#805839';g.fillRect(0,i*64,w,1.4)
     for(let j=0;j<3;j++){
       g.fillStyle='#946835';g.fillRect(10+j*18,i*64+7,10,53)
       g.fillStyle='#d8ac67';g.fillRect(10+j*18,i*64+6,8,51)
       g.fillStyle='#e4c891';g.fillRect(10+j*18,i*64+6,2,51)
     }
   }
 })
 stripTex.repeat.set(1/.33,1/1.32)
 const fallenTex=makeCanvas(64,128,(g)=>{
   g.fillStyle='#aca568';g.beginPath();g.moveTo(29,13);g.quadraticCurveTo(64,60,32,106);g.quadraticCurveTo(-15,58,29,13);g.fill()
   g.strokeStyle='#7e663e';g.lineWidth=2.5;g.beginPath();g.moveTo(32,25);g.lineTo(32,120);g.stroke()
 })
 const coverTex=makeCanvas(256,256,(g,w,h)=>{
   g.fillStyle='#333534';g.beginPath();g.arc(128,128,127,0,TAU);g.fill()
   g.strokeStyle='#777875';g.lineWidth=3.4
   for(let i=0;i<6;i++){
     g.beginPath();g.arc(128,128,[21,42,68,94,110,124][i],0,TAU);g.stroke()
   }
   for(let j=0;j<18;j++){
     const a=j*TAU/18
     g.beginPath();g.moveTo(128+22*Math.cos(a),128+22*Math.sin(a));g.lineTo(128+101*Math.cos(a),128+101*Math.sin(a));g.stroke()
   }
 })
 function plane(surface,x,y,z,w,h,a){
   const p=(du,dv)=>[x+du*w*Math.cos(a)+dv*h*Math.sin(a),y,z-du*w*Math.sin(a)+dv*h*Math.cos(a)]
   surface.quad(p(-.5,-.5),p(-.5,.5),p(.5,.5),p(.5,-.5),[[0,0],[0,1],[1,1],[1,0]])
 }
 for(const side of [-1,1]){
   const x=-204.17+side*7.76
   for(const [a,b] of [[4,137.8],[156,210]])stripe.ribbon([[x,a],[x,b]],.33,.039)
   // Sparse, windblown leaves at both edges rather than rows of decals.
   for(let i=0;i<230;i++){
     const z=5+rnd()*202,k=Math.pow(rnd(),2),l=.059+rnd()*.11
     plane(fallen,x-side*(.91+2.42*k),.064,z,l*.89,l*1.36,rnd()*TAU)
     if(i%2===0)plane(fallen,x+side*(.48-rnd()*.98),.044,z+.64,l*.8,l*1.32,rnd()*TAU)
   }
   for(let j=0;j<4;j++)plane(covers,-204+side*5.73,.063,22+j*55+side*6,.72,.72,j)
 }
 for(let side of [-1,1])for(let i=0;i<95;i++){
   const z=97+rnd()*116,x=(33.3+rnd()*4)*side,l=.086+rnd()*.13
   plane(fallen,x,.029,z,l*.78,l*1.5,rnd()*TAU)
 }
 stripe.build(root,{map:stripTex})
 fallen.build(root,{map:fallenTex,alphaTest:.46})
 covers.build(root,{map:coverTex,alphaTest:.42})
 const signMap=makeCanvas(256,256,g=>{
   g.fillStyle='#fffef2';g.fillRect(0,0,256,256)
   g.fillStyle='#146751';g.fillRect(8,8,240,240)
   g.strokeStyle='#fffef2';g.fillStyle='#fffef2';g.textAlign='center';g.font='bold 116px Arial';g.fillText('P',128,118)
   g.lineWidth=8;g.lineJoin='round';g.lineCap='round'
   for(let x of [78,178]){g.beginPath();g.arc(x,187,27,0,TAU);g.stroke()}
   g.beginPath();g.moveTo(78,187);g.lineTo(113,149);g.lineTo(164,149);g.lineTo(125,187);g.lineTo(78,187)
   g.moveTo(125,187);g.lineTo(106,136);g.lineTo(94,136)
   g.moveTo(178,187);g.lineTo(156,132);g.lineTo(174,132);g.stroke()
 })
 const panel=new T.MeshLambertMaterial({map:signMap,side:T.DoubleSide})
 const board=new T.PlaneGeometry(.75,.75)
 // Each bay is laid between the surveyed tree trunks clear of the crossing.
 for(const [x,center,count] of [[-194.36,156.35,7],[-194.3,94.1,7],[-214.06,51,9]]){
   const side=x>-204?1:-1
   B.box(x,-.014,center,2.96,.102,count+1.7,0x9e9d8f,0,undefined,false)
   for(let j=0;j<count;j++){
     const z=center+(j-(count-1)*.5)*.99
     const u=x+(rnd()-.5)*.11
     if(j!==count-3){
       const rot=side*Math.PI/2+.25+(rnd()-.5)*.29
       B.add(bike.geometry,u,.046,z,1,1,1,pick([0xfaffee,0xf8fff7,0xd4f5ff]),rot,bike.material)
       shade(u,.048,z,2.88,1.04,rot-Math.PI/2)
     }
     B.box(x,.04,z+.49,2.39,.006,.064,0xe4e0c9,0,undefined,false)
   }
   const signZ=center+count*.5-.36
   B.box(x+side*1.16,.14,center,.15,.2,count,0xd2c2a0)
   for(let j of [-1,1])B.box(x+j*1.24,.044,center,.057,.007,count,0xf4efd9,0,undefined,false)
   const sx=x-side*1.14
   B.stick(sx,1.16,signZ,.055,2.24,.055,0x385454)
   B.box(sx,2.46,signZ,.79,.79,.052,0x435e5d,-side*.61)
   B.add(board,sx-side*.021,2.46,signZ+.032,1,1,1,0xffffff,-side*.61,panel)
   colliders.push({x,z:center,w:1.87,d:count})
 }
 // Recessed openings on twin wooden litter bins.
 for(let [x,z,a] of [[-213.82,134,1.57],[-194.4,66,-1.57],[-214,16,1.57],[36.6,203,-1.57],[-36.6,203,1.57],[33,-60.7,Math.PI],[-33,-60.7,Math.PI]]){
   if(colliders.some(c=>contains(c,x,z,.93)))continue
   const section=(i,y,k,w,h,d,color)=>B.box(x+i*Math.cos(a)+k*Math.sin(a),y,z-i*Math.sin(a)+k*Math.cos(a),w,h,d,color,a)
   section(0,.49,0,1.17,.93,.5,0x364444)
   for(let j of [-1,1]){
     for(let i=0;i<6;i++)section(j*(.067+i*.09),.445,.26,.077,.72,.042,i%2?0xa66740:0x995d3b)
     section(j*.30,.84,.262,.49,.12,.037,j>0?0x396d82:0x417755)
     section(j*.30,.96,.22,.47,.11,.091,0x192c2b)
   }
   for(let j=-1;j<=1;j++)section(j*.577,.61,0,.054,1.13,.54,0x44554e)
   section(0,1.165,0,1.33,.087,.73,0x53615c)
   shade(x,.051,z,1.94,1.53,a)
   colliders.push({x,z,w:1.16,d:.56,angle:a})
 }
}

