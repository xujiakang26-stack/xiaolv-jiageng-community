import * as T from 'three'
import {TAU,makeCanvas,rng} from './geometry.js'

// A crown is made of overlapping, cupped sprays of small leaves. All trees
// share one cutout texture and geometry. The silhouettes cast dappled shadows.
let broadleaf
export function canopy() {
 if(broadleaf)return broadleaf
 const random=rng(162)
 const map=makeCanvas(512,512,(g)=>{
   for(let j=0;j<145;j++){
     const phase=TAU*random(),r=Math.pow(random(),.61)*214
     const x=256+r*Math.sin(phase),y=256+r*Math.cos(phase),l=.79+.23*random()-.37*(y/512-.5)
     g.save();g.translate(x,y);g.rotate(phase)
     for(let n=0;n<15;n++){
       const d=Math.round(Math.min(255,255*(l+random()*.27-.12)))
       g.fillStyle='rgb('+d+','+d+','+d+')'
       g.beginPath()
       g.ellipse((random()-.5)*70,(random()-.5)*74,2.8+random()*4.3,5.9+random()*12.3,random()*3.14,0,TAU)
       g.fill()
     }
     g.restore()
   }
 })
 const material=new T.MeshLambertMaterial({map,alphaToCoverage:true,alphaTest:.47,side:T.DoubleSide,color:new T.Color(1.18,1.24,1.12)})
 const positions=[],uv=[],indices=[]
 for(let i=0;i<12;i++){
   const a=i*2.4,c=Math.cos(a),s=Math.sin(a),y=(i%4-1.5)*.315
   const r=i<4?.13:.49,tilt=.65*Math.sin(2.33*i)
   for(let k=0;k<4;k++){
     const x=k===0||k===3?-1:1,v=k<2?-1:1
     const u=.88*x,t=r+v*Math.sin(tilt)*.78
     positions.push(c*t+s*u,y+v*Math.cos(tilt)*.86,s*t-c*u)
     uv.push(x*.5+.5,v*.5+.5)
   }
   const o=i*4;indices.push(o,o+1,o+2,o,o+2,o+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 // Bias the normals towards the outside to avoid black seams through a crown.
 const normal=geo.attributes.normal
 for(let i=0;i<normal.count;i++){
   const n=new T.Vector3().fromArray(geo.attributes.position,i)
   n.y+=1.18;n.normalize();normal.setXYZ(i,n.x,n.y,n.z)
 }
 material.userData.breeze='spray'
 return broadleaf={geo,material}
}
export function palmMaterial(){
 const map=makeCanvas(512,192,(g)=>{
   const rnd=rng(392)
   g.fillStyle='#ffe';g.fillRect(0,92,512,8)
   for(let s of [-1,1])for(let j=0;j<31;j++){
     const u=j/31*500-9, tip=u+39+35*rnd()
     g.fillStyle=['#ddd','#fff','#f6f6f6','#cdcfd6'][j%4]
     g.beginPath();g.moveTo(u,96);g.lineTo(u+14,96)
     g.quadraticCurveTo(u+20,96+s*54,tip,96+s*(94+16*rnd()))
     g.quadraticCurveTo(u+8,96+s*59,u,96);g.fill()
   }
 })
 const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaToCoverage:true,alphaTest:.45})
 material.userData.breeze='palm'
 return material
}
export function contactShade(B){
 const map=makeCanvas(128,128,g=>{
   const fill=g.createRadialGradient(64,64,0,64,64,64)
   fill.addColorStop(0,'#1c2917a3');fill.addColorStop(.28,'#273e2966');fill.addColorStop(1,'#15362200')
   g.fillStyle=fill;g.fillRect(0,0,128,128)
 })
 const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.76})
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 return (x,y,z,w,d=w,a=0)=>B.add(geo,x,y,z,w,1,d,0xffffff,a,material,false)
}

// Flowers and pads are entirely generated, including a rare double bloom.
// A single batch is shared across both near-shore and distant lotus beds.
export function lotuses(B,wet) {
 const random=rng(5342)
 function geometry(build){
   const pos=[],col=[]
   function tri(a,b,c,hue,tint=1){
     const rgb=new T.Color(hue)
     pos.push(...a,...b,...c)
     col.push(...rgb.toArray(),...rgb.multiplyScalar(tint).toArray(),...rgb.toArray())
   }
   build(tri)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.computeVertexNormals();return g
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const pad=geometry(tri=>{
   const edge=a=>[Math.cos(a)*.35,.08+.041*Math.sin(a*4+.9),Math.sin(a)*.35]
   for(let i=0;i<14;i++)tri([0,0,0],edge((i+1)*TAU/14),edge(i*TAU/14),i%3?0x73a348:0x55844b,1.38)
 })
 const blossom=geometry(tri=>{
   for(let i=0;i<15;i++){
     const a=i*2.4+1.3,c=Math.cos(a),s=Math.sin(a),r=.175-i*.0076
     const top=[c*r,.115+i*.008,s*r],base=[c*.031,0,s*.031]
     const left=[c*r*.72+s*.045,.055+i*.002,s*r*.72-c*.045]
     const right=[c*r*.72-s*.045,.055+i*.002,s*r*.72+c*.045]
     tri(top,left,base,0xff78a0,1.88);tri(top,base,right,0xff97af,1.61)
   }
 })
 const stem=new T.CylinderGeometry(.009,.013,1,4,1,true)
 const leafColors=[0xe9efc1,0xd5f2bd,0x91b7ad,0xddffda,0xffecaf]
 function plant(x,z,twin=false){
   const h=twin?.72:.24+.51*random(),l=.52+random()*.84
   B.add(pad,x,h*.43,z,l,l,l,leafColors[Math.floor(random()*leafColors.length)],
     [(random()-.5)*.6,random()*TAU,(random()-.5)*.6],mat,false)
   B.add(stem,x,h*.216,z,1,h*.45,1,0x52773e,0,undefined,false)
   if(!twin&&random()>.26)return
   B.add(stem,x+.15,h*.5,z,1,h,1,0x638045,0,undefined,false)
   B.add(blossom,x+.15,h,z,1,1,1,0xffffff,random()*TAU,mat,false)
   if(twin){
     B.add(blossom,x-.1,h-.02,z,1,1,1,0xffffff,[0,0,.32],mat,false)
     B.branch(new T.Vector3(x+.15,h-.29,z),new T.Vector3(x-.1,h-.01,z),.013,0x638045)
   }
 }
 for(let [cx,cz,r,count] of [[-37,-81,8,320],[-23,-84,9,285],[21,-84,8,240],[-47,-88,12,280],[-161,-119,16,300],[-177,-159,18,235]]){
   for(let i=0;i<count;i++){
     const d=r*Math.sqrt(random()),a=TAU*random()
     const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d
     if(wet(x,z))plant(x,z)
   }
 }
 plant(-35,-73.42,true)
}

// Use identical vertex deformation on shaded geometry and on the shadow pass.
// Trunk and petiole anchors do not move. Distant foliage gets the same phase
// across batch boundaries and after culling, with no per-tree CPU updates.
export function seaBreeze(root,air){
 const depth=new Map()
 const patch=(mat,type)=>{
   const rush=type==='rush',palm=type==='palm'
   const position=rush?'position':'(instanceMatrix*vec4(position,1.)).xyz'
   const factor=rush?'max(0.,position.y)*.094':palm?'position.x*position.x*.007':'(.021+.012*position.y)'
   mat.customProgramCacheKey=()=>type+'Wind'
   mat.onBeforeCompile=shader=>{
     shader.uniforms.airTime=air.clock
     shader.uniforms.windPower=air.cloud
     shader.vertexShader='uniform float airTime,windPower;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec3 sitePos=${position};
       float gust=sin(airTime*1.43+dot(sitePos.xz,vec2(.38,.52)));
       float flutter=sin(airTime*3.21+sitePos.z*1.21+sitePos.x*.37+sitePos.y*1.91);
       float wave=(gust+.43*flutter)*(1.+.29*windPower)*${factor};
       transformed+=vec3(wave,${palm?'wave*.76':rush?'0.':'flutter*.009'},wave*.57);
     `)
   }
 }
 root.traverse(mesh=>{
   if(!mesh.isMesh)return
   const mat=mesh.material,type=mat?.userData.breeze
   if(!type)return
   if(!depth.has(mat)){
     patch(mat,type)
     const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:T.DoubleSide})
     patch(shadow,type)
     depth.set(mat,shadow)
   }
   if(mesh.castShadow)mesh.customDepthMaterial=depth.get(mat)
 })
 // Lightweight, curved seed leaves on two real rides under tree canopies.
 // The start and end of each flight shrink to the branch or ground.
 const rnd=rng(8173)
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,-.085,-.032,0,0,0,.018,0,.03,0,0,0,-.002,.074],3))
 leaf.setIndex([0,1,2,2,1,4,0,2,3,3,2,4])
 leaf.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
   shader.uniforms.airTime=air.clock
   shader.vertexShader='uniform float airTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 pos=instanceMatrix[3].xyz;
     float span=pos.y-.10;
     float age=fract(airTime*(.068+.006*span)+pos.x*3.1+pos.z);
     float tumble=age*28.+pos.z;
     float c=cos(tumble),s=sin(tumble);
     transformed.xy=mat2(c,-s,s,c)*transformed.xy;
     transformed.yz=mat2(s,-c,c,s)*transformed.yz;
     transformed*=smoothstep(0.,.06,age)*(1.-smoothstep(.92,.975,age));
     transformed.y-=age*span;
     transformed.x+=age*2.3+.58*cos(age*16.+pos.x);
     transformed.z+=.92*sin(age*12.+pos.z);
   `)
 }
 for(const [x,z,length,n] of [[-204,107,194,68],[34,158,107,24],[-36,162,106,24],[-202,-37,87,18]]){
   const count=air.qualityLow.value?Math.floor(n/2):n
   const group=new T.InstancedMesh(leaf,mat,count),temp=new T.Matrix4(),hue=new T.Color()
   const colors=[0xebb767,0xbf8442,0x98aa52,0xdda949,0xc8a264]
   for(let i=0;i<count;i++){
     const shift=(rnd()-.5)*length
     const u=x+(rnd()-.5)*(x===-204?14:8)
     group.setMatrixAt(i,temp.makeTranslation(u,3.7+3.2*rnd(),z+shift))
     group.setColorAt(i,hue.setHex(colors[i%colors.length]))
   }
   group.computeBoundingSphere();group.boundingSphere.radius+=8
   group.name='树梢 · 落叶'
   root.add(group)
 }
}

// Bent, tapered blades break the hard contact between planted beds and grass.
export function understory(B){
 const rnd=rng(393411),xyz=[],rgb=[]
 const vertex=(x,y,z,c)=>{xyz.push(x,y,z);rgb.push(c*.91,c,c*.88)}
 for(let i=0;i<14;i++){
   const a=TAU*rnd(),u=Math.sin(a),v=Math.cos(a)
   const spread=.29*rnd(),x=u*spread,z=v*spread
   const h=.17+.28*rnd(),w=.017+.018*rnd()
   const bend=.20*rnd()+.07,c=.67+.42*rnd()
   vertex(x+v*w,0,z-u*w,.17);vertex(x-v*w,0,z+u*w,.17)
   vertex(x+u*bend*.39,h*.74,z+v*bend*.39,c)
   vertex(x-v*w,0,z+u*w,.2)
   vertex(x+u*bend*.39,h*.74,z+v*bend*.39,c)
   vertex(x+u*bend,h*.98,z+v*bend,c*1.56)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const hues=[0x618141,0x678e48,0x7e984d,0x66855c,0x8c9d49]
 for(const [x,z,count,w,h] of [[-218,107,120,3,196],[-190,109,109,2,196],
   [-243,-531,38,5,14],[-227,-531,36,5,14],[-58,-70,34,6,3],[57,-70,31,6,3]]){
   for(let j=0;j<count;j++){
     const dx=(rnd()-.5)*w,dz=(rnd()-.5)*h
     const scale=.37+.53*rnd(),tint=hues[(rnd()*hues.length)|0]
     B.add(g,x+dx,-.09,z+dz,scale*1.67,scale,scale*1.36,tint,rnd()*TAU,mat,false)
   }
 }
}
