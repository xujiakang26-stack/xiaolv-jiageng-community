import * as T from 'three'
import {deck,rng} from './geometry.js'
import {canopy} from './botany.js'

// Reference views from the Zhangzhou campus gallery, "校区俯瞰" and
// "水上音乐广场". Both ends of the shell spring from the two side piers.
function musicPlaza(root,B,colliders) {
  const cx=-235,cz=-496,pi=Math.PI
  const p=(x,y,z)=>new T.Vector3(cx+x,y,cz+z)
  const box=(x,y,z,...args)=>B.box(cx+x,y,cz+z,...args)
  const rod=(a,b,r,c)=>B.branch(a,b,r,c)
  const pearl=0xeeeae0, bronze=0x573b34, red=0xca182a, dark=0x2e2930
  const outer=(u,v)=>p(18.6*Math.sin(u),.93+14.5*Math.cos(u)*Math.cos(v),14.9*Math.cos(u)*Math.sin(v))
  const lo=-.61,hi=1.02
  const curved=(n,sample,r,color)=>{
    let a=sample(0)
    for(let i=1;i<=n;i++){
      const b=sample(i/n)
      rod(a,b,r,color)
      a=b
    }
  }

  // Translucent infill sits inside the steel ribs. Use a single indexed
  // surface for the louvres so the silhouette stays smooth at a distance.
  const skin=(slats)=>{
    const vertices=[],indices=[],slices=56,rows=slats?52:8
    for(let i=0;i<rows;i++){
      const start=vertices.length/3
      for(let j=0;j<=slices;j++){
        const angle=(j/slices-.5)*pi
        for(const t of [i,i+(slats?.46:1)]){
          const u=outer(angle,lo+(hi-lo)*t/rows)
          vertices.push(u.x,u.y-(slats?0:.085),u.z)
        }
        if(j<slices){
          const k=start+2*j
          indices.push(k,k+1,k+2,k+2,k+1,k+3)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const m=new T.MeshLambertMaterial(slats?
      {color:0xe32033,emissive:0x3e0508,side:T.DoubleSide}:
      {color:0xa695a5,transparent:true,depthWrite:false,opacity:.45,side:T.DoubleSide})
    const mesh=new T.Mesh(g,m)
    mesh.castShadow=slats
    mesh.receiveShadow=false
    mesh.name=slats?'音乐广场 · 红色百叶':'音乐广场 · 透光顶'
    root.add(mesh)
  }
  skin(false)
  skin(true)
  for(let i=0;i<=5;i++)curved(44,t=>outer((t-.5)*pi,lo+(hi-lo)*i/5),i===0||i===5?.205:.138,red)
  for(let j=-8;j<=8;j++)curved(12,t=>outer(j*.165,lo+(hi-lo)*t),.075,0x952137)

  // Extend the water to the foot of the amphitheatre. Keep it in the
  // same planar mesh as the adjacent lake so reflections cross the seam.
  const pond=root.children.find(m=>m.isReflector&&m.material.uniforms.lakeTint)
  const shorelines=pond?.geometry.parameters.shapes
  if(Array.isArray(shorelines)){
    const oval=new T.Shape()
    oval.absellipse(cx,-cz,18.45,14.7,0,pi*2)
    pond.geometry=new T.ShapeGeometry([...shorelines,oval],32)
  }

  // The white curved fascia, wooden floor and low lakeside service walk.
  const drum=new T.CylinderGeometry(1,1,1,72)
  for(const [y,w,h,d,c] of [[.22,16.2,1.35,11.2,0x8b8991],[.90,16.31,.22,11.30,pearl],[1.055,16,.13,11.10,0x905835]]){
    B.add(drum,cx,y,cz,w,h,d,c)
  }
  for(let j=-26;j<=26;j++){
    const z=j*.402
    const w=31.93*Math.sqrt(1-(z/11.05)**2)
    box(0,1.124,z,w,.012,.385,[0x966240,0x9d6948,0x935f41,0x97603d][(j+28)%4])
  }
  const lip=(a,h)=>p(16.21*Math.sin(a),h,-11.21*Math.cos(a))
  for(let j=-28;j<=28;j++)rod(lip(j*pi/56,-.17),lip(j*pi/56,1),.052,pearl)
  curved(56,t=>lip((t-.5)*pi,.056),.058,pearl)
  box(0,4.62,5.45,25.1,7.1,1.08,0xe4d8bf)
  box(0,5.53,4.80,11.2,5.82,.28,pearl)
  box(0,5.53,4.64,10.55,5.36,.13,0x292432)
  box(0,1.68,4.41,11.26,1.13,1.27,0x574546)
  box(0,8.21,4.98,25.78,.31,2.75,0x836c5d)
  for(const s of [-1,1]){
    box(s*18.6,.48,0,1.2,1.22,1.23,bronze)
    box(s*18.6,.17,0,2.08,.75,1.92,0xaaa69e)
    const end=s>0?30:22
    const span=end-15.88
    box(s*(end+15.88)/2,.62,2.45,span,.54,2.61,pearl)
    for(const a of [1.12,3.73]){
      box(s*(end+15.88)/2,1.86,a,span,.104,.113,pearl)
      const count=Math.ceil(span/.84)
      for(let j=0;j<=count;j++)box(s*(15.88+j*span/count),1.34,a,.063,1.03,.062,pearl)
    }
    for(let x=19;x<end;x+=4)box(s*x,.05,2.4,.46,1.15,2.24,0x857873)
    box(s*7.79,2.7,4.84,2.49,3.24,.24,bronze)
    box(s*7.79,2.7,4.68,.055,3.24,.12,dark)
    box(s*11.22,4.59,4.45,1.48,6.99,1.11,0x614e45)
    box(s*11.22,5.96,3.75,1.13,3.86,.74,dark)
    for(let j=0;j<5;j++)box(s*11.22,4.4+.73*j,3.36,1.04,.055,.091,0x615460)
    for(let j=0;j<3;j++){
      const x=s*(6.33+j*.96)
      B.stick(cx+x,8.93,cz-2.31,.285,.65,.285,dark)
      B.stick(cx+x,8.58,cz-2.31,.222,.094,.222,0xffdf9c)
    }
  }
  box(0,9.41,-2.31,21.24,.21,.25,dark)
  for(let s of [-1,1])rod(p(10*s,9.4,-2.31),outer(s*.569,-.18),.061,dark)
  // Narrow granite rim follows the waterline; keep the central path open.
  for(let i=-32;i<=32;i++){
    const a=i*.0505
    const x=19.62*Math.sin(a),z=-15.92*Math.cos(a)
    const angle=Math.atan2(-15.92*Math.sin(a),19.62*Math.cos(a))
    box(x,.032,z,.051*Math.hypot(19.62*Math.cos(a),15.92*Math.sin(a)),.077,2.42,
      i%3===0?0xd7cbb8:0xdcd6cb,angle)
  }
  // Low fan of alternating stone and turf on either side of the aisle.
  for(let j=0;j<9;j++){
    const radius=19.6+j*1.45
    for(let i=-18;i<=18;i++){
      const a=i*.054
      const aisle=Math.abs(i)<=1
      const h=aisle?.085:.095+.028*j
      box(radius*Math.sin(a),h/2,-radius*Math.cos(a),radius*.0545,h,aisle?1.448:j===0?1.42:.86,
        aisle?(j%2?0xb07253:0xd99d72):j%2?0xd8c6a9:0xe5dbca,-a)
    }
  }
  colliders.push({x:cx,z:cz,w:37,d:29.4})
}

// The northern wooden crossing is distinct from 白玉桥 and the flat,
// truss-railed 小木桥 shown separately in the campus night gallery.
function moonBridge(B) {
  const pearl=0xefeae0,iron=0x7d8584
  for(const side of [-1,1]){
    const q=(t,h,out=0)=>{
      const x=631+t*42,z=-72-t*2
      return new T.Vector3(x,deck(x,z)+h,z+side*(2.78+out))
    }
    const n=24
    for(let i=0;i<=n;i++){
      const t=i/n
      B.branch(q(t,-.26),q(t,1.22),.07,iron)
      if(i===n)continue
      for(const [h,r,c] of [[-.18,.25,iron],[.21,.05,iron],[.52,.036,iron],[.84,.036,iron],[1.19,.08,pearl]]){
        B.branch(q(t,h),q(t+1/n,h),r,c)
      }
    }
    // Source: mee.xujc.com/2016/0921/c2716a21972/page.htm
    // The crescent rises from the sports-side bank and tapers at the tip.
    // The silver faces and all cable anchors remain outside the riding lane.
    const point=(t,edge=0,offset=0)=>{
      const a=-1.11+3.02*t
      const w=(2.25-1.93*t*t)*edge
      const x=662-5.72*Math.cos(a)+w*(1-.81*t)
      const h=5.02+5.72*Math.sin(a)-w*.87*t
      return new T.Vector3(x,h,-73-(x-652)/21+side*(3.32+offset))
    }
    const plate=[],tri=[]
    for(let i=0;i<=48;i++){
      const t=i/48
      for(const [e,d] of [[0,-.29],[1,-.29],[1,.29],[0,.29]]){
        plate.push(...point(t,e,d).toArray())
      }
      if(i<48)for(let j=0;j<4;j++){
        const k=4*i+j,n=4*i+(j+1)%4
        tri.push(k,n,n+4,k,n+4,k+4)
      }
      if(i%2===0)B.branch(point(t,0,.30),point(t,1,.30),.016,0xaaa8a4)
    }
    tri.push(0,1,2,0,2,3,192,193,194,192,194,195)
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(plate,3))
    shape.setIndex(tri)
    shape.computeVertexNormals()
    B.add(shape,0,0,0,1,1,1,pearl,0,new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true}))
    for(let j=0;j<6;j++){
      const x=636+3.1*j
      B.branch(q((x-631)/42,.1,.20),point(.74+.034*j,.28),.032,iron)
    }
    for(let j=0;j<4;j++){
      const m=point(.76+j*.052,.49,.312)
      B.branch(m,m.clone().add(new T.Vector3(0,0,.05*side)),.135,iron)
    }
    B.box(660.42,.14,-73.4+side*3.34,3.31,.59,1.55,0xada89e)
    for(let j=1;j<5;j++){
      const t=j/5
      B.branch(q(t,-2.62),q(t,-.19),.235,0x786959)
    }
  }
}

// Pale hawthorn blossoms, winter jasmine and azalea are documented beside
// this bridge in the spring walk published at xujc.com/info/1n6rkyen.html.
function banks(B,colliders) {
  const random=rng(3117),foliage=canopy()
  for(const x of [623,625,627,629,675,677,679,681])for(const side of [-1,1]){
    const z=(x<631?-72+.4*(631-x):-74)+side*4.92
    const h=.45+random()*.32
    const flower=[0xfef3ef,0xf896aa,0xffc32b,0xeb557d][Math.floor(random()*4)]
    for(let j=0;j<3;j++){
      const px=x+random()*1.6-.8,pz=z+random()*.8-.4
      B.add(foliage.geo,px,h*.64,pz,.91,h*.81,.88,[0x3d6d3d,0x759b47,0x678337][j],random()*6,foliage.material)
      for(let k=0;k<6;k++){
        const a=random()*6.28
        const r=.21+random()*.45
        const y=h*(1.5-r*.5)
        B.ball(px+Math.cos(a)*r,y,pz+Math.sin(a)*r,.107,.088,.094,flower,a,undefined,false)
      }
    }
  }
  // The long brick aisle is visible in the sunset photograph, looking
  // downhill through two lines of trees towards the stage. Keep it rideable.
  for(let i=0;i<36;i++){
    const z=-528.4-.82*i
    B.box(-235,.01,z,4.96,.076,.815,i%6===0?0xddd1ab:i%2?0xb96e52:0xca805f)
  }
  for(const [x,z,h] of [[-259,-522,7],[-255,-530,8],[-248,-537,7],[-213,-523,6],[-217,-530,7],[-220,-539,7],[-207,-515,7]]){
    B.stick(x,h*.36,z,.24,h*.77,.24,0x6c523a)
    for(let k=0;k<5;k++){
      const a=k*2.4
      const dx=x+2.36*Math.sin(a),dz=z+2.36*Math.cos(a)
      const y=h+.76*Math.cos(3*a)
      B.branch(new T.Vector3(x,h*.38,z),new T.Vector3(dx,y,dz),.134,0x62472d)
      B.add(foliage.geo,dx,y,dz,2.82,2.48,3.1,[0x5e823a,0x5e7737,0x709445][k%3],a,foliage.material)
    }
    colliders.push({x,z,w:.5,d:.5})
  }
  // One lamp on the sports-side approach, as in the night photograph.
  const c=0xb4b4ab
  B.stick(670,.19,-77.69,.216,.5,.216,0x9b9c90)
  B.stick(670,3.92,-77.69,.094,7.47,.094,c)
  let p=new T.Vector3(670,7.65,-77.69)
  for(let j=1;j<=8;j++){
    const a=j*Math.PI/16
    const q=new T.Vector3(669.11+.89*Math.cos(a),7.65+.89*Math.sin(a),-77.69)
    B.branch(p,q,.079,c)
    p=q
  }
  B.ball(668.98,8.53,-77.69,.463,.159,.278,c)
  B.ball(668.94,8.45,-77.69,.406,.162,.23,0xffedbd,0,new T.MeshBasicMaterial(),false)
}

export function buildShoreSites(root,B,colliders) {
  musicPlaza(root,B,colliders)
  moonBridge(B)
  banks(B,colliders)
}
