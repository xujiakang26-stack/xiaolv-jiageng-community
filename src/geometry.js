import * as T from 'three'
import campus from '../data/campus.json'
export {campus}
export const TAU=Math.PI*2, clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
export function inside(x,z,ps){
  let odd=false
  for(let i=0,j=ps.length-1;i<ps.length;j=i++){
    const [a,b]=ps[i],[c,d]=ps[j]
    if((b>z)!=(d>z) && x<(c-a)*(z-b)/(d-b)+a)odd=!odd
  }
  return odd
}
export function smooth(x){x=clamp(x);return x*x*(3-2*x)}
export function height(x,z){
  const s=smooth((-x-335)/202),n=smooth((x-834)/260)
  const h=s*(4.8+1.5*Math.sin((x+z)*.012))+n*(6.8+2.4*Math.cos(z*.021))
  if(x< -565||x> -348||z<24||z>224)return h
  // Local longitudinal / cross slope coordinates measured from the turn
  // off Nanguang Road. The bank height is an estimate, not survey data.
  const u=x+509.18,v=z-162.07,t=.89442719*u-.4472136*v,b=.4472136*u+.89442719*v
  const blend=smooth((t+20)/17)*smooth((116-t)/41)*smooth((79-Math.abs(b))/36)*
    smooth((224-z)/27)*smooth((z-24)/42)
  const terrace=5.79+2.58*smooth((t-5)/26)
  return h+(terrace-h)*blend
}
// Wood deck on the northern footbridge. Terrain and lake stay at the base height.
export function deck(x,z){
 const t=(x-631)/42
 return (t>=0&&t<=1&&Math.abs(z+72+2*t)<3.45)?1.9*Math.sin(Math.PI*t):0
}
export function rideHeight(x,z){return height(x,z)+deck(x,z)}
export function bounds(pts){
  const a=pts.map(p=>p[0]), b=pts.map(p=>p[1])
  const left=Math.min(...a),right=Math.max(...a),top=Math.min(...b),bottom=Math.max(...b)
  return {x:(left+right)/2,z:(top+bottom)/2,w:right-left,d:bottom-top}
}
export function rect(pts){
  let best,area=Infinity
  for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length]
    const ang=-Math.atan2(b-z,a-x),s=Math.sin(ang),c=Math.cos(ang)
    const r=bounds(pts.map(([x,z])=>[x*c-z*s,x*s+z*c]))
    if (r.w*r.d<area){
      area=r.w*r.d
      best={x:r.x*c+r.z*s,z:-r.x*s+r.z*c,w:Math.max(r.w,r.d),d:Math.min(r.w,r.d),angle:ang+(r.d>r.w?Math.PI/2:0)}
    }
  }
  return best
}
export function segDist(x,z,p,q){
  const a=q[0]-p[0],b=q[1]-p[1],u=x-p[0],v=z-p[1],t=clamp((u*a+v*b)/(a*a+b*b||1))
  return Math.hypot(u-a*t,v-b*t)
}
export const segments=campus.roads.flatMap(r=>r.pts.slice(1).map((q,i)=>{
  let p=r.pts[i];return {p,q,r,x1:Math.min(q[0],p[0])-24,x2:Math.max(q[0],p[0])+24,z1:Math.min(q[1],p[1])-24,z2:Math.max(q[1],p[1])+24}
}))
export function nearRoad(x,z){
 let best=1e5,road=null
 for(const e of segments){
   if(x<e.x1||x>e.x2||z<e.z1||z>e.z2)continue
   const d=segDist(x,z,e.p,e.q)-e.r.width*.5
   if(d<best){road=e.r;best=d}
 }
 return {road,d:best}
}
export const isPlaza=(x,z)=>Math.abs(x)<59&&z>=60&&z<283
const water=campus.waters.map(w=>({...w,...bounds(w.pts)}))
export function wet(x,z){return water.some(o=>Math.abs(x-o.x)<=o.w/2&&Math.abs(z-o.z)<=o.d/2&&inside(x,z,o.pts))}
export function contains(o,x,z,pad=0){
 const dx=x-o.x,dz=z-o.z
 if(Math.abs(dx)+Math.abs(dz)>o.w+o.d+2*pad)return false
 const s=o.sin??Math.sin(o.angle||0),c=o.cos??Math.cos(o.angle||0)
 return Math.abs(dx*c-dz*s)<o.w*.5+pad&&Math.abs(dx*s+dz*c)<o.d*.5+pad
}
export function makeCanvas(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
// A batch may be outside both the main and shadow cameras for several crops.
// Include any deferred writes until Three consumes the dirty range.
function markInstances(attr,first,end){
 const start=first*attr.itemSize,stop=end*attr.itemSize,prev=attr.updateRanges[0]
 if(prev){
   const hi=Math.max(stop,prev.start+prev.count)
   prev.start=Math.min(start,prev.start);prev.count=hi-prev.start
 }else attr.addUpdateRange(start,stop-start)
 attr.needsUpdate=true
}
function prepareCrop(mesh,items){
 const g=mesh.geometry,count=items.length,full=mesh.boundingSphere.clone()
 const matrix=mesh.instanceMatrix,color=mesh.instanceColor
 // Retain a compact, immutable copy instead of thousands of Matrix4/Color objects.
 const transforms=matrix.array.slice(),colors=color.array.slice()
 const slots=new Uint32Array(count),parts=new Float64Array(count*3)
 const reach=g.boundingSphere.center.length()+g.boundingSphere.radius
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,rangeMax=0,pad=0
 for(let i=0;i<count;i++){
   const e=items[i][0].elements,x=e[12],z=e[14]
   const size=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))
   const range=g.type==='IcosahedronGeometry'?(size<1.8?93:277):g.type==='CylinderGeometry'?170:
     g.type==='BoxGeometry'?(size<4?115:1020):g.attributes.position.count>600?115:(size>8?1020:215)
   slots[i]=i;parts[i*3]=x;parts[i*3+1]=z;parts[i*3+2]=range
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z)
   rangeMax=Math.max(rangeMax,range)
   pad=Math.max(pad,Math.abs(full.center.y-e[13])+size*reach)
 }
 mesh.userData.crop=(x,z,scale)=>{
   const r=rangeMax*scale
   if(x<left-r||x>right+r||z<top-r||z>bottom+r){
     mesh.visible=false;mesh.count=0;return
   }
   let n=0,first=count,end=0,x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(let i=0;i<count;i++){
     const px=parts[3*i],pz=parts[3*i+1]
     if((px-x)**2+(pz-z)**2>(parts[3*i+2]*scale)**2)continue
     x0=Math.min(x0,px);x1=Math.max(x1,px);z0=Math.min(z0,pz);z1=Math.max(z1,pz)
     if(slots[n]!==i){
       slots[n]=i
       for(let j=0;j<16;j++)matrix.array[16*n+j]=transforms[16*i+j]
       for(let j=0;j<3;j++)color.array[3*n+j]=colors[3*i+j]
       first=Math.min(first,n);end=n+1
     }
     n++
   }
   mesh.count=n;mesh.visible=n>0
   if(!n)return
   if(end){
     markInstances(matrix,first,end)
     markInstances(color,first,end)
   }
   // Tighten the frustum test to the visible origins, including off-centre
   // geometry and vertical extent. Keep transparent sorting unchanged.
   const radius=.5*Math.hypot(x1-x0,z1-z0)+pad+.001
   if(radius<full.radius&&!mesh.material.transparent){
     mesh.boundingSphere.center.set((x0+x1)*.5,full.center.y,(z0+z1)*.5)
     mesh.boundingSphere.radius=radius
   }else mesh.boundingSphere.copy(full)
 }
}
export function batch(root){
 const cube=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,0),pole=new T.CylinderGeometry(1,1,1,8), groups=new Map(),tmp=new T.Object3D()
 const basic=new T.MeshLambertMaterial()
 function add(g,x,y,z,w,h,d,color,angle=0,material=basic,casts=true){
   const id=g.id+'-'+material.id+'-'+casts+'-'+Math.floor((x+290)/580)+'-'+Math.floor((z+300)/600)
   if(!groups.has(id))groups.set(id,{g,m:material,casts,items:[]})
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
   if(typeof angle==='number')tmp.rotation.set(0,angle,0)
   else if(angle.isQuaternion)tmp.quaternion.copy(angle)
   else tmp.rotation.set(...angle)
   tmp.updateMatrix()
   groups.get(id).items.push([tmp.matrix.clone(),new T.Color(color)])
 }
 function done(){
   for(const {g,m,items,casts} of groups.values()){
     const mesh=new T.InstancedMesh(g,m,items.length)
     items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
     mesh.castShadow=casts;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh)
     if(items.length>=8)prepareCrop(mesh,items)
   }
   groups.clear()
 }
 function branch(a,b,r,color){
   const dir=new T.Vector3().subVectors(b,a),p=b.clone().add(a).multiplyScalar(.5)
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize())
   add(pole,p.x,p.y,p.z,r,dir.length(),r,color,q)
 }
 return {box:(...args)=>add(cube,...args),ball:(...args)=>add(orb,...args),stick:(...args)=>add(pole,...args),add,done,branch,basic}
}
export class Surface{
 constructor(){this.pos=[];this.uv=[];this.indices=[]}
 tri(pts,uv){
   let first=this.pos.length/3
   for(let i=0;i<pts.length;i++){
     this.pos.push(...pts[i])
     this.uv.push(...(uv?.[i]||[pts[i][0],-pts[i][2]]))
   }
   return first
 }
 quad(a,b,c,d,uv){
   let i=this.tri([a,b,c,d],uv)
   this.indices.push(i,i+1,i+2,i+2,i+3,i)
 }
 flat(pts,h){
   let i=this.tri(pts.map(([x,z])=>[x,height(x,z)+h,z]))
   let cells=T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[])
   cells.forEach(([a,b,c])=>this.indices.push(i+c,i+b,i+a))
 }
 ribbon(pts,width,lift,offset=0){
   let prev=null,v=0
   let previousColumns=1
   let sub=[]
   for(let i=1;i<pts.length;i++){
     let a=pts[i-1],b=pts[i]
     const hill=Math.max(a[0],b[0])>-580&&Math.min(a[0],b[0])< -333&&Math.max(a[1],b[1])>9&&Math.min(a[1],b[1])<239
     let n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(hill?1.4:6)))
     for(let j=0;j<n;j++) sub.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])
   }
   sub.push(pts.at(-1))
   let last=-1
   for(let i=0;i<sub.length;i++){
     let [x,z]=sub[i],p=sub[i-1]||sub[i],q=sub[i+1]||sub[i]
     if(prev)v+=Math.hypot(x-prev[0],z-prev[1])
     let a=Math.atan2(q[1]-p[1],q[0]-p[0])
     const at=(n)=>{let u=x-Math.sin(a)*n,w=z+Math.cos(a)*n;return [u,height(u,w)+lift,w]}
     const columns=x> -580&&x< -333&&z>9&&z<239?Math.max(1,Math.ceil(width/1.6)):1
     const row=[],tex=[]
     for(let j=0;j<=columns;j++){
       const u=width*j/columns
       row.push(at(offset-width/2+u));tex.push([u,v])
     }
     const k=this.tri(row,tex)
     // Zip neighbouring rows even when only one lies on the refined bank.
     if(last>=0){
       let l=0,r=0
       while(l<previousColumns||r<columns){
         if((l+1)*columns<=(r+1)*previousColumns){this.indices.push(last+l,last+l+1,k+r);l++}
         else {this.indices.push(k+r,last+l,k+r+1);r++}
       }
     }
     previousColumns=columns;last=k;prev=sub[i]
   }
 }
 build(root,mat){
   if(!this.pos.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.indices)
   g.computeVertexNormals()
   const m=new T.Mesh(g,mat.isMaterial?mat:new T.MeshLambertMaterial({side:T.DoubleSide,...mat}))
   m.receiveShadow=true;root.add(m);this.pos=this.uv=this.indices=null;return m
 }
}
