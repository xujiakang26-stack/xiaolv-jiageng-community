import {buildGate} from './architecture/gate.js'
import {buildWing} from './architecture/wing.js'
import {buildTower} from './architecture/tower.js'
import {buildGallery} from './architecture/gallery.js'
import * as THREE from 'three'
import {campusMaterial} from './masonry.js'

// Campus-local axes in metres. +x is north, +z faces the main gate.
// Footprint guides © OpenStreetMap contributors, https://www.openstreetmap.org/copyright
// 472047723, 472048002, 472048472–474. Elevations are artistic reconstructions.
// XMU facade references: https://jjc.xmu.edu.cn/info/1018/53801.htm
// Front / reverse views: https://zzxq.xmu.edu.cn/xqgk/xyfg.htm
const WALL = 0xfff8e9, PORCELAIN = 0xfffdf3, SHADE = 0xe1d9c8
const STONE = 0xc9b69f, GRANITE = 0xa79d92, BASE = 0x968779
const TILE = 0xe36136, SUN_TILE = 0xf6854a, RIDGE = 0xbb4028, TIMBER = 0x8f3727
const JADE = 0x285952, GLASS = 0x32556b, DEEP = 0x203a4d, SILL = 0xb7c6c6
const HALF_PI = Math.PI / 2, TAU = Math.PI * 2

export function buildLandmarks(group) {
  const colliders = []
  const colors = new Map()
  const mat = campusMaterial()
  const grain = new Map()
  for(const c of [STONE,GRANITE,BASE,0xedc898,0xf2d8b6,0xc4ab90,0xad9987,0xe4ded3,0xc8c5bb,0xddd8c9,0xaba598])grain.set(c,1)
  for(const c of [0xba523c,0xc45437,0xac4535,0xb74d34,0xa44632])grain.set(c,2)
  for(const c of [TILE,0xe96a39,0x487458,0xe76e3d,0xe9743e,0xe86838,0xd65b31])grain.set(c,3)
  for(const c of [GLASS,0x32616a,0x547573,0x739397,0x578895,0x537788,0x53798d,0x598698,0x315369,0x345673,0x466573])grain.set(c,4)
  for(const c of [PORCELAIN,WALL,0xf3ecdb])grain.set(c,5)
  for(const c of [0xdec0aa,0xe1c5ac,0xd4b39a,0xe7c6ab,0xcfac91,0xe0bfa3,0xbfb8af,0xc9c1b5,0xbcb5a9,0xc8beb3,0xcac3b9])grain.set(c,7)
  for(const c of [0xb79b7c,0xe0d9ca,0xcac2b3,0xddcebe,0xe1d3c6])grain.set(c,6)
  let axis=0,kind=0,uv=[]
  const hue = tint => {
    if (!colors.has(tint)) colors.set(tint, new THREE.Color(tint))
    return colors.get(tint)
  }
  // Flat faces are baked in small spatial batches so that detail doesn't add scene nodes.
  let positions = [], rgb = [], indices = []
  let ox = 0, oz = 0, ca = 1, sa = 0
  function frame(x,z,a,fn) {
    const oldX=ox, oldZ=oz, oldC=ca, oldS=sa
    ox += ca*x + sa*z
    oz += ca*z - sa*x
    ca = oldC*Math.cos(a) - oldS*Math.sin(a)
    sa = oldS*Math.cos(a) + oldC*Math.sin(a)
    fn()
    ox=oldX; oz=oldZ; ca=oldC; sa=oldS
  }
  function hit(x,z,w,d) {
    const a = Math.atan2(sa,ca)
    colliders.push({x:ox+ca*x+sa*z,z:oz+ca*z-sa*x,w,d,angle:a})
  }
  function vertex(v,col) {
    positions.push(ox+ca*v[0]+sa*v[2],v[1],oz+ca*v[2]-sa*v[0])
    rgb.push(col.r,col.g,col.b)
    if(!kind)uv.push(0,0,0)
    else uv.push(axis===1?v[2]:v[0],axis===2?v[2]:v[1],kind)
  }
  function face(color,a,b,c,d) {
    const i=positions.length/3, col=hue(color)
    kind=grain.get(color)||0
    if(kind){
      // Consistent, local metric UVs avoid stretching on angled walls.
      axis=kind===3||(a[1]===b[1]&&b[1]===c[1])?2:
        Math.abs(b[2]-a[2])+Math.abs(c[2]-a[2])>Math.abs(b[0]-a[0])+Math.abs(c[0]-a[0])?1:0
      if(axis===2&&kind!==3)kind=6
    }
    vertex(a,col);vertex(b,col);vertex(c,col)
    indices.push(i,i+1,i+2)
    if(d){vertex(d,col);indices.push(i,i+2,i+3)}
  }
  function flush(name,shadow=true) {
    if(!indices.length) return
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    geo.setAttribute('finish',new THREE.Float32BufferAttribute(uv,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const mesh = new THREE.Mesh(geo,mat)
    mesh.name=name; mesh.receiveShadow=true; mesh.castShadow=shadow
    group.add(mesh)
    positions=[]; rgb=[]; indices=[]; uv=[]
    return mesh
  }
  // The y input is always the lower surface.
  function box(x,y,z,w,h,d,color){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h
    const A=[l,y,f],B=[r,y,f],C=[r,t,f],D=[l,t,f]
    const E=[l,y,b],F=[r,y,b],G=[r,t,b],H=[l,t,b]
    face(color,A,B,C,D); face(color,F,E,H,G)
    face(color,B,F,G,C); face(color,E,A,D,H)
    face(color,D,C,G,H); face(color,E,F,B,A)
  }
  function flat(x,y,z,w,h,color) {
    const l=x-w/2,r=x+w/2
    face(color,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z])
  }
  function lid(x,y,z,w,d,color) {
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2
    face(color,[l,y,f],[r,y,f],[r,y,b],[l,y,b])
  }
  function tube(a,b,r,color,rB=r,n=7) {
    const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), v=B.clone().sub(A).normalize()
    const i=(Math.abs(v.y)>.99?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).cross(v).normalize()
    const j=v.clone().cross(i)
    // Curved brass rails, soffit bulbs and slender eave ties account for
    // thousands of tiny cylinders. Index both rims and each separate cap.
    // The end caps stay flat and do not leak their normals into the sides.
    if(!grain.has(color)&&n>=5){
      kind=0
      const col=hue(color),start=positions.length/3
      const lower=[],upper=[]
      for(let k=0;k<n;k++){
        const angle=k*TAU/n
        const off=i.clone().multiplyScalar(Math.cos(angle)).addScaledVector(j,Math.sin(angle))
        lower.push(A.clone().addScaledVector(off,r).toArray())
        upper.push(B.clone().addScaledVector(off,rB).toArray())
        vertex(lower[k],col);vertex(upper[k],col)
        const p=start+2*k,q=start+2*((k+1)%n)
        indices.push(p,q,q+1,p,q+1,p+1)
      }
      for(const ring of [lower,upper]){
        const start=positions.length/3
        for(const v of ring)vertex(v,col)
        for(let k=1;k<n-1;k++){
          if(ring===upper)indices.push(start,start+k,start+k+1)
          else indices.push(start,start+k+1,start+k)
        }
      }
      return
    }
    let p,q
    for(let k=0;k<=n;k++){
      const angle=k*TAU/n
      const off=i.clone().multiplyScalar(Math.cos(angle)).addScaledVector(j,Math.sin(angle))
      const s=A.clone().addScaledVector(off,r).toArray(), t=B.clone().addScaledVector(off,rB).toArray()
      if(k) { face(color,p,s,t,q); face(color,q,t,b); face(color,s,p,a) }
      p=s; q=t
    }
  }
  function label(text,x,y,z,w,h,ink,bg,angle=0) {
    if(typeof document==='undefined')return
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=Math.max(112,Math.round(1024*h/w))
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    const H=canvas.height, step=990/text.length
    if(bg){
      ctx.fillStyle=bg;ctx.fillRect(0,0,1024,H)
      const glow=ctx.createLinearGradient(0,0,0,H)
      glow.addColorStop(0,'#170f0acd');glow.addColorStop(.48,'#2a180d45')
      glow.addColorStop(.88,'#edaa4950');glow.addColorStop(1,'#190d0a84')
      ctx.fillStyle=glow;ctx.fillRect(0,0,1024,H)
      ctx.strokeStyle='#f9cb8a9e';ctx.lineWidth=1.6
      ctx.strokeRect(6,5,1012,H-10)
      for(let i of [0,1])for(let j of [0,1]){
         ctx.save();ctx.translate(i*1024,j*H);ctx.scale(i?-1:1,j?-1:1)
         ctx.strokeRect(9,8,8,8);ctx.strokeRect(14,13,8,8);ctx.restore()
      }
      ctx.shadowBlur=4;ctx.shadowColor='#271304';ctx.shadowOffsetY=3
    }
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold '+Math.round(Math.min(H*(bg?.76:.85),step*.92))+'px "Songti SC","Noto Serif SC",serif'
    ;[...text].forEach((char,i)=>ctx.fillText(char,17+step*(i+.5),H*.53))
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=4
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map,transparent:!bg,alphaTest:bg?0:.05}))
    plaque.position.set(ox+ca*x+sa*z,y,oz+ca*z-sa*x)
    plaque.rotation.y=Math.atan2(sa,ca)+angle
    plaque.name=text
    group.add(plaque)
  }
  // A tiled swept roof. Both end tips lift, with a steeper swallowtail on the crest.
  function roof(x,y,z,w,d,h,grade=1,tile=TILE,cap=SUN_TILE) {
    const aw=w/2, ad=d/2, ar=aw-Math.min(ad*.36,aw*.35)
    const bend = Math.min(h*.33,1.28)
    const point=(u,t,s)=>[
      x+u*(aw+(ar-aw)*t),
      y+h*(.56*t+.44*t*t)+bend*Math.pow(Math.abs(u),5)*(.83+.34*t),
      z+s*ad*(1-t)
    ]
    const n=grade===2?20:grade?10:6
    const rows=grade===2?6:3
    for(const s of [-1,1]) {
      for(let i=0;i<n;i++){
        const u=2*i/n-1,v=2*(i+1)/n-1
        for(let j=0;j<rows;j++){
          const k=j/rows,m=(j+1)/rows
          face(i%3===1&&grade&&tile===TILE?0xe96a39:tile,point(u,k,s),point(v,k,s),point(v,m,s),point(u,m,s))
        }
        const a=point(u,0,s),b=point(v,0,s)
        const lower=p=>[p[0],p[1]-.35,p[2]]
        face(TIMBER,lower(a),lower(b),b,a)
        face(PORCELAIN,a,b,[b[0],b[1]+.17,b[2]],[a[0],a[1]+.17,a[2]])
        face(SHADE,lower(a),lower(b),[b[0],y-.38,z],[a[0],y-.38,z])
        if(s===1) {
          const crest=(val)=>[x+val*ar,y+h+.13+Math.pow(Math.abs(val),5)*bend*1.55,z]
          const p=crest(u),q=crest(v)
          face(RIDGE,p,q,[q[0],q[1]-.56,z],[p[0],p[1]-.56,z])
          if(grade)tube(p,q,.18,cap,.18,4)
        }
      }
      for(const side of [-1,1]) {
        for(let j=0;j<rows;j++){
          const a=point(side,j/rows,s), b=point(side,(j+1)/rows,s)
          face(tile,a,b,[x+side*(ar-.72),y-.35,z])
          if(grade) tube(a,b,.145,cap,.145,4)
        }
      }
      if(grade) {
        const tip=[x+s*ar,y+h+.12+1.55*bend,z]
        tube(tip,[tip[0]+s*1.45,tip[1]+.9,z],.25,RIDGE,.075,5)
        tube(tip,[tip[0]+s*.46,tip[1]+1.12,z],.17,RIDGE,.055,4)
      }
    }
    // Subtle thin ribs catch light along the terracotta tile seams.
    if(grade===2) {
      const count=Math.floor(w/.72)
      for(let i=1;i<count;i++)for(const s of [-1,1]){
        const u=(2*i/count)-1
        const rib=(a,t)=>{const p=point(a,t,s);p[1]+=.044;return p}
        for(let j=0;j<rows;j++){
          const t=j/rows,m=(j+1)/rows
          face(SUN_TILE,rib(u,t),rib(u+.13/w,t),rib(u+.13/w,m),rib(u,m))
        }
      }
    }
  }


  // Flat recessed window inserts: a stone return, tinted glazing, mullions, a transom.
  function pane(x,y,z,w,h,wide=false) {
    const tint=[GLASS,0x315369,0x345673,0x466573,0x53798d]
    const variation=Math.floor(Math.abs(Math.sin((x+ox)*34.37+(y+oz)*2.38))*199)
    // A bevel, shadow under the window head, stepped stone apron and blinds.
    flat(x,y-.22,z+.009,w+.41,h+.37,0xd8cdbe)
    flat(x,y-.12,z+.015,w+.25,h+.23,0xb5b4a9)
    flat(x,y,z+.045,w,h,DEEP)
    flat(x,y+.085,z+.06,w-.2,h-.22,tint[variation%5])
    flat(x,y+h*.61,z+.075,w-.22,h*.32,variation%2?0x537788:0x598698)
    if(variation%5===0&&h>1.7&&h<3.5){
       flat(x+w*.22,y+h*.64,z+.081,w*.43,h*.26,0x99a7a1)
       for(let i=0;i<4;i++)flat(x+w*.22,y+h*(.69+i*.052),z+.082,w*.43,.018,0x6e8285)
    }
    for(const d of [-1,1]){
      flat(x+d*(w*.5-.058),y,z+.08,.064,h,0x91a3a7)
      flat(x+d*(w*.5+.058),y-.023,z+.062,.061,h+.118,d<0?0x988e83:0xefebdf)
    }
    flat(x,y-.21,z+.097,w+.27,.14,0xa7927c)
    flat(x,y+h*.61,z+.09,w,.075,SILL)
    flat(x,y,z+.095,.08,h,SILL)
    if(wide)for(const s of [-1,1])flat(x+s*w*.27,y,z+.095,.08,h,SILL)
    flat(x,y-.1,z+.1,w+.32,.13,PORCELAIN)
  }
  // Rounded arcade silhouettes, cut out below the spandrel.
  function arch(x,y,z,w,h,tint,thick=.37) {
    let p,q
    for(let j=0;j<=22;j++){
      const t=j*Math.PI/22, c=Math.cos(t), sn=Math.sin(t)
      const a=[x+c*w*.5,y+sn*h,z], b=[x+c*(w*.5+thick),y+sn*(h+thick),z]
      if(j) {
        face(tint,p,a,b,q)
        face(SHADE,p,a,[a[0],a[1],z-.65],[p[0],p[1],z-.65])
        face(STONE,p,a,[a[0],y+h+thick+.08,z-.04],[p[0],y+h+thick+.08,z-.04])
        if(tint===WALL){
          const join=(u,v,t,dz)=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,z+dz]
          // Wedge-shaped voussoirs with a thin reveal and central key.
          face(0xc1b1a0,p,a,join(a,b,.17,.017),join(p,q,.17,.017))
          face(0xd2c4af,join(p,q,.84,.016),join(a,b,.84,.016),b,q)
          if(j%2===1)face(0xa19387,join(a,p,.044,.03),join(b,q,.044,.03),join(b,q,0,.03),join(a,p,0,.03))
          if(j===11||j===12)face(0xd7c9b5,join(p,q,-.12,.034),join(a,b,-.12,.034),join(a,b,1.2,.034),join(p,q,1.2,.034))
        }
      }
      p=a;q=b
    }
  }
  function pillars(z,w,count,bottom,high,offset=0) {
    const spacing=w/count, span=spacing-.98
    for(let n=0;n<=count;n++){
      const x=offset-w/2+n*spacing
      box(x,bottom,z,.92,high,1.03,STONE)
      box(x,bottom,z,1.25,.45,1.28,GRANITE)
      box(x,bottom+high-1.92,z,1.23,.29,1.31,SHADE)
      box(x,bottom+high-.52,z,1.3,.47,1.35,SHADE)
      box(x,bottom+.43,z,1.13,.14,1.18,0xada190)
      box(x,bottom+.58,z,1.02,.09,1.1,0xe1dace)
      box(x,bottom+high-2.06,z,1.1,.15,1.19,0xaa9c8e)
      box(x,bottom+high-1.66,z,1.35,.075,1.44,0xf1eadb)
      if(n<count)arch(x+spacing*.5,bottom+high-1.7,z+.535,span,1.19,WALL)
    }
    box(offset,bottom+high-.15,z,w+1.36,.53,1.27,PORCELAIN)
  }
  function parapet(x,y,z,w) {
    box(x,y,z,w,.24,.27,STONE)
    box(x,y+.92,z,w,.13,.28,WALL)
    const n=Math.ceil(w/1.34)
    for(let i=0;i<=n;i++) box(x-w/2+.08+i*(w-.16)/n,y+.23,z,.115,.75,.135,SHADE)
  }

  // XMU, "漳州校区嘉庚楼群", plates 5–6. Recessed metal doors share
  // an inner shadow, glazing, transoms and pull handles on the two approaches.
  function vestibule(x,y,z,w,h) {
    const u=w/4
    flat(x,y,z,w,h,0x1e3737)
    for(let i=0;i<4;i++) {
      const p=x+u*(i-1.5),c=i===1||i===2
      flat(p,y+.09,z+.025,u-.08,h*.74,c?0x32616a:0x547573)
      flat(p,y+h*.78,z+.025,u-.08,h*.2,0x739397)
      flat(p,y+1.15,z+.055,u-.06,.09,0xc7dacf)
      flat(p,y+.09,z+.052,u-.06,.16,0x708383)
      flat(p+u*.49,y,z+.055,.059,h,0xcbd5d0)
      if(c) tube([x+(i-1.5)*.31,y+.9,z+.13],[x+(i-1.5)*.31,y+1.73,z+.13],.029,SILL,.029,6)
    }
    for(const k of [-1,1])box(x+k*(w/2+.08),y,z,.12,h,.25,SILL)
    box(x,y+h*.76,z,w,.09,.2,0x94a59c)
  }

  // Different working entrances share the same stone arcade. Glazed sidelights
  // and the number of operable leaves are provisional until field photography.
  function entranceBay(x,y,z,w,h,type,side=1){
    const dark=type==='sliding'||type==='display'
    const brass=type==='hinged'||type==='library'
    const frameTone=dark?0x394e50:brass?0x978267:0x98abb2
    const highlight=dark?0x8eaaa4:brass?0xead2a5:0xe6ece6
    const glass=dark?0x315369:brass?0x32616a:0x537788
    const top=y+h*.72
    flat(x,y,z,w,h,0x102126)
    for(const d of [-1,1]){
      box(x+d*(w*.5-.085),y,z+.06,.14,h,.16,frameTone)
      box(x+d*(w*.5-.125),y,z+.154,.022,h,.04,highlight)
    }
    const u=(w-.22)/4
    for(let i=0;i<4;i++){
      const p=x+(i-1.5)*u
      const front=i===1||i===2
      const depth=z+(front&&dark?.11:.032)
      flat(p,y+.11,depth,u-.065,h*.72-.19,front?glass:0x537788)
      flat(p,top+.08,z+.044,u-.063,h*.28-.21,0x547573)
      if(i<3)box(p+u*.5,y+.03,depth+.035,.065,h*.72,.11,frameTone)
      if(i===1||dark)box(p+u*.5,top,z+.059,.054,h*.28,.093,frameTone)
      box(p,y+.04,depth+.036,u-.026,.22,.083,frameTone)
      flat(p,y+.25,depth+.082,u-.023,.023,highlight)
      // Glazing safety band, omitted on the two framed notice panels.
      if(type!=='display'){
        flat(p,y+1.14,depth+.013,u-.06,.074,brass?0xe2c478:0xdde4d6)
        flat(p,y+1.243,depth+.013,u-.06,.015,highlight)
        if(!front)flat(p,y+.33,depth+.014,u-.06,.16,0x679596)
      }
      if(front&&brass){
        const k=x+(i-1.5)*.37
        box(k,y+.81,depth+.077,.053,1.07,.07,0x6b594a)
        box(k,y+.91,depth+.125,.046,.88,.057,highlight)
        for(let h of [.89,1.77])box(k,y+h,depth+.088,.092,.07,.21,frameTone)
      }
    }
    box(x,top-.04,z+.101,w,.14,.19,frameTone)
    box(x,y+h-.13,z+.08,w,.14,.22,frameTone)
    if(type==='sliding'){
      box(x,top-.09,z+.2,w-.19,.21,.27,0x536b70)
      box(x,top+.07,z+.345,.33,.12,.18,0x1d353d)
      box(x-.06,top+.107,z+.436,.037,.025,.006,0x9ad890)
      for(let s of [-1,1])flat(x+s*.178,y+1.55,z+.135,.14,.14,0xdcd8ac)
    }
    if(type==='display'){
      const k=x+side*.23
      box(k,y+.41,z+.145,w*.64,1.75,.16,frameTone)
      flat(k,y+.49,z+.233,w*.61,1.59,0xdde0d5)
      flat(k,y+1.85,z+.24,w*.6,.21,side>0?0x984439:0x275763)
      for(let j=-1;j<=1;j++){
        const b=k+w*.194*j
        flat(b,y+.73,z+.242,w*.178,.97,0xefe8d5)
        flat(b,y+1.38,z+.246,w*.142,.242,j===side?0xbd8158:0x678783)
        for(let i=0;i<5;i++)flat(b,y+.862+i*.081,z+.245,w*(i?.132:.084),.018,0xa7a39c)
      }
    }
  }

  function portalTrim(x,y,z,w,accent){
    box(x,y,z,w,.24,.6,0x65564b)
    box(x,y+.21,z,w+.13,.12,.77,STONE)
    box(x,y+.33,z+.022,w+.32,.053,.79,accent)
    box(x,y+.38,z,w+.51,.15,.96,WALL)
    for(let k of [-1,1])for(let j=0;j<2;j++){
      const u=x+k*(w*.5-.34-j*.58)
      box(u,y-.36,z-.072,.32,.39,.46,STONE)
      box(u,y-.23,z+.081,.36,.22,.48,0xc9b7a0)
    }
  }
  function librarySide() {
    for(let i=-5;i<=5;i++){
      const x=i*4.48
      flat(x,5.17,.06,4.33,9.84,GLASS)
      for(let j=0;j<14;j++){
        const y=5.37+j*.68
        flat(x,y,.53,4.33,.159,j%2?0xb7c6c6:0xc4ccc5)
        face(0x92a39c,[x-2.16,y,.53],[x+2.16,y,.53],[x+2.16,y+.23,.067],[x-2.16,y+.23,.067])
      }
      tube([x,17.82,.14],[x,17.82,.31],1.05,SHADE,1.05,14)
      tube([x,17.82,.33],[x,17.82,.36],.87,DEEP,.87,14)
      box(x+2.23,4.64,.45,.48,16.92,1.07,PORCELAIN)
      box(x+2.23,.15,.46,.65,4.86,1.14,GRANITE)
    }
    // Three glazed projections break up the terracotta attics.
    box(0,21,.03,45,3.47,.68,0xb74d34)
    for(const s of [-1,0,1])frame(s*13.27,.53,0,()=>{
      box(0,20.87,.86,4.72,6.81,2.48,0x578895)
      for(let j=0;j<3;j++) {
        for(let i=-1;i<=1;i++)flat(i*1.49,21.15+j*2.15,2.13,1.41,2.05,((i+j)%2?0x93c9ca:0x74abbb))
        box(0,21.07+j*2.15,.87,4.86,.12,2.63,0xd7f0e8)
      }
      box(0,27.64,.87,4.87,.22,2.65,PORCELAIN)
    })
  }
  // Library and administration building, with clerestory and a deep upper roof.
  function mainBlock() {
    // Rear reading halls, wings and a skylight over the atrium.
    box(0,-.15,7,70.6,5.35,53.5,STONE)
    box(0,5,7,70.6,16.5,53.5,WALL)
    box(0,20.55,7,71.6,.65,54.3,SHADE)
    box(0,21.15,7,71.8,.44,54.8,PORCELAIN)
    hit(0,7,70.6,53.5)
    for(const s of [-1,1]){
      frame(s*35.3,7,s*HALF_PI,()=>{
        box(0,.06,0,53.6,.48,.41,GRANITE)
        for(let i=-5;i<=5;i++)pane(4.5*i,1.21,0,3.45,2.43,true)
        for(let i=-2;i<=2;i++){
          box(9*i-2.25,5,.15,.54,15.75,.77,PORCELAIN)
          box(9*i-2.25,0,.11,.72,5.15,.79,GRANITE)
        }
        for(let j=1;j<5;j++)box(0,4.23*j+.27,.06,53.9,.22,.57,SHADE)
        librarySide()
      })
      box(s*25.5,21.3,6,15.8,3.2,48,WALL)
      frame(s*25.5,6,s*HALF_PI,()=>{
        for(let i=-5;i<=5;i++)pane(i*4.08,22,7.9,3.12,1.5)
        roof(0,24.7,0,53,19,5.7,1)
      })
      box(s*31.9,21.4,24,7.4,6.1,11,SHADE)
      roof(s*31.9,27.6,24,10.5,12.2,3.2)
    }
    box(0,21.43,5,33,1.12,37.5,DEEP)
    lid(0,22.565,5,32,36.5,0x79b2ba)
    for(let i=-4;i<=4;i++)box(3.72*i,22.56,5,.19,.23,36.5,SILL)
    for(let i=-5;i<=5;i++)box(0,22.57,5+3.5*i,32,.21,.21,SILL)
    // Lake-facing facade with the reading room brise-soleil.
    frame(0,-19.35,Math.PI,()=>{
      box(0,0,3.15,61.6,23,7.1,WALL);hit(0,3.15,61.6,7.1)
      box(0,.05,6.5,62,1,.85,GRANITE)
      box(0,1,6.75,41,7,.23,DEEP)
      for(let i=-2;i<=2;i++){
        flat(i*1.38,5.24,6.95,1.29,2.7,0x5b7882)
        flat(i*1.38,6.89,7.01,1.32,.07,SILL)
      }
      for(let i=-4;i<=4;i++){
        if(!i)continue
        vestibule(i*4.73+Math.sign(i)*2.34,1.02,6.95,3.58,5.21)
        box(i*4.74,1,7.05,.88,7.65,1.1,SHADE)
        box(i*4.74,1,7.19,.63,7.55,1.15,WALL)
      }
      for(const s of [-1,1]){
        box(18*s,8.25,6.72,17.9,11.5,.53,GLASS)
        for(let i=0;i<18;i++)box(18*s,8.55+i*.62,7.43,18.2,.17,1.28,SILL)
        for(let i=-2;i<=2;i++)box(18*s+i*3.58,8.18,7.19,.12,11.45,.89,0x94a9a5)
        // Short return panels and projecting eave brackets.
        for(const i of [-1,1]){
          const x=18*s+i*7.29
          tube([x,21.28,6.98],[x,21.28,7.28],.61,SHADE,.61,20)
          tube([x,21.28,7.29],[x,21.28,7.33],.48,DEEP,.48,20)
          for(let k=-1;k<=1;k++)for(let d of [-1,1]){
            const side=.338*Math.sqrt(1-k*k*.147)
            tube([x-side,21.28+k*.26-d*side,7.36],[x+side,21.28+k*.26+d*side,7.36],.022,0x948e86,.022,4)
          }
        }
        for(const x of [6,29]){
          box(x*s,0,6.65,4.9,23.25,2.44,PORCELAIN)
          for(let i=0;i<5;i++)pane(x*s,3.36+4.21*i,7.87,3.6,.91)
          box(x*s,0,6.8,5.07,.95,2.48,STONE)
        }
      }
      // West-facing game entrance. Five risers remain outside the road shoulder.
      for(let j=0;j<5;j++)box(0,.035,9.78-j*.43,8.4-j*.16,.186*(j+1),.56,j%2?0xb8b1a3:0xe2d7c6)
      box(0,0,7.36,8.2,.98,1.18,GRANITE)
      hit(0,8.38,8.34,3.61)
      entranceBay(0,.98,6.98,6.9,3.8,'sliding')
      lid(0,.988,7.77,5.88,.91,0x434743)
      for(let j=0;j<9;j++)lid(0,.99,7.4+j*.09,5.81,.027,0x7c7971)
      for(const k of [-1,1]){
        box(3.87*k,0,8.4,.43,1.22,3.46,STONE)
        box(3.87*k,1.17,8.4,.54,.12,3.6,WALL)
        tube([3.4*k,1.03,9.86],[3.4*k,1.94,7.72],.046,SILL)
        for(let i=0;i<2;i++)tube([3.4*k,.15+i*.78,9.86-2.14*i],[3.4*k,1.03+i*.91,9.86-2.14*i],.035,SILL)
        for(let j=0;j<4;j++)flat(6*k,1.04+j*.53,7.91,4.46,.034,STONE)
        box(6*k,1.14,7.9,1.58,1.9,.09,0xb85437)
        flat(6*k,1.3,7.96,1.33,1.58,0x243c3a)
        for(let n=0;n<3;n++)flat(6*k,1.63+n*.22,7.97,.89,.066,0xcdb88a)
        tube([6*k,2.57,7.97],[6*k,2.57,8.01],.19,0xe0b56c,.19,10)
      }
      box(0,4.67,8.19,8.24,.35,2.97,GRANITE)
      box(0,5.03,8.15,8.73,.22,3.24,PORCELAIN)
      for(let i=-4;i<=4;i++)box(i*.89,4.59,8.22,.14,.1,2.66,0x71503d)
      for(let s of [-1,1]){
        box(s*2.12,4.54,8.61,.72,.13,.59,0x524a3f)
        lid(s*2.12,4.531,8.61,.59,.47,0xffedbe)
      }
      box(0,4.08,9.62,7.21,1.04,.22,0xc09967)
      label('图书馆',0,4.61,9.75,6.99,.92,'#ffd994','#23443f')
      label('LIBRARY',0,3.9,9.78,2.62,.26,'#f5deb9','#23443f')
      for(let i=-1;i<=1;i++)pane(i*2.43,5.88,6.7,1.85,13.73)
      box(0,22.63,5.13,64.4,.62,5.86,SHADE)
      box(0,23,5.34,60,1.42,4,GLASS)
      for(let i=-9;i<=9;i++)box(i*3.12,23,7.36,.4,1.8,.56,STONE)
      for(let i=-9;i<=9;i++){
        box(i*3.12,23.49,9.09,.41,.66,4.65,TIMBER)
        box(i*3.12,24.04,9.36,.76,.33,5.2,0x552e24)
        box(i*3.12,23.41,11.36,.43,.85,.18,STONE)
      }
      roof(0,24.71,3,67.8,18,5.8,2)
      // The lake side has an exposed structure of dark red purlins,
      // outriggers and bracket arms. The soffit must remain open between them.
      for(let j=-9;j<=9;j++){
        const x=3.12*j
        box(x,21.98,8.42,.37,2.69,.39,0x75432d)
        box(x,22.66,9.43,.36,.28,2.42,TIMBER)
        box(x,22.94,10.39,.46,.46,.47,0x744237)
        box(x,24.35,10.66,.32,.42,2.85,0x704231)
        box(x,24.43,11.96,.44,.21,.28,0xddad82)
      }
      box(0,22.86,8.48,56.73,.34,.31,0x733b2c)
      box(0,23.54,10.3,57.41,.31,.32,0x673528)
      // Dark open truss under the smaller lifted roof, clearly visible from across the lake.
      for(let j=-4;j<=4;j++){
        const x=j*4.9
        tube([x,29.3,3],[x+(j%2?2.2:-2.2),32.78,3],.25,TIMBER,.25,4)
      }
      roof(0,32.35,3,45.2,8.1,1.8,1)
    })
    flush('图书馆 · 栖霞湖侧与中庭')
    buildTower({frame,box,face,hit,flat,lid,tube,flush,arch,pane})
  }

  const parts={frame,box,flat,tube,lid,face,hit,flush,pane,arch,roof}
  function wing(...a){buildWing(parts,...a)}
  function gallery(...a){buildGallery(parts,...a)}
  function gate(){buildGate(parts)}
  // Fixed, faceted bronze memorial and pale stone plinth, in silhouette on the axis.
  function monument() {
    const patina=0x3b4540, bronze=0x645441, deep=0x353432, edge=0x806043
    frame(0,207.5,0,()=>{
      hit(0,0,15,10)
      for(let i=0;i<4;i++)box(0,i*.153,0,15-.63*i,.158,10-.63*i,i%2?0xe0d9ca:0xcac2b3)
      box(0,.605,0,5,.46,4.31,GRANITE)
      box(0,1.04,0,4.67,.34,4.15,STONE)
      box(0,1.37,0,3.91,3.5,3.62,0xe4ded3)
      box(0,4.83,0,4.02,.24,3.76,SHADE)
      box(0,5.04,0,3.31,.24,3.24,patina)
      for(const [i,c] of [...'陈嘉庚'].entries())label(c,0,4.03-.92*i,1.82,.79,.78,'#4e4334')
      // Low-poly stylisation of a long coat, cane and shoulders, cast as a single static prop.
      const ring=(y,rx,rz,dz=0)=>Array.from({length:12},(_,j)=>{
        const t=j*TAU/12;return[rx*Math.cos(t),y,dz+rz*Math.sin(t)]
      })
      function loft(color,rings) {
        for(let j=1;j<rings.length;j++){
          const a=rings[j-1],b=rings[j]
          for(let i=0;i<12;i++){
            const k=(i+1)%12
            face(color,a[i],b[i],b[k],a[k])
          }
        }
      }
      for(const s of [-1,1]){
        box(.357*s,5.28,s*.093+.051,.44,.28,.89,deep)
        tube([s*.36,5.5,s*.11],[s*.29,7.4,0],.236,patina,.312,8)
      }
      loft(patina,[ring(5.89,.855,.522),ring(6.4,.783,.506),ring(7.65,.702,.48),ring(8.49,.85,.44),ring(8.69,.461,.36),ring(8.73,0,0)])
      tube([0,8.35,0],[0,8.88,0],.273,bronze)
      tube([0,8.6,0],[0,8.76,0],.385,deep,.314,10)
      loft(bronze,[ring(8.73,.156,.225,.132),ring(8.93,.331,.351,.081),ring(9.29,.402,.39,.032),ring(9.52,.334,.347),ring(9.66,.185,.204),ring(9.68,0,0)])
      tube([0,9.21,.39],[0,9.055,.475],.071,edge,.078,6)
      for(const s of [-1,1]){
        tube([s*.388,9.22,.04],[s*.368,9.037,.035],.075,edge)
        tube([s*.055,9.25,.38],[s*.245,9.237,.34],.044,deep)
      }
      for(let j=0;j<7;j++)tube([.057,8.32-.26*j,.466],[.057,8.32-.26*j,.532],.034,edge)
      tube([.688,8.34,.02],[.87,7.65,.08],.247,patina,.198,9)
      tube([.87,7.66,.08],[.706,7.05,.29],.193,patina,.153,8)
      tube([.7,7.09,.29],[.659,6.85,.32],.134,bronze,.087,8)
      tube([-.653,8.36,.04],[-.843,7.81,.194],.243,patina,.212,9)
      tube([-.84,7.827,.192],[-.48,7.63,.708],.216,patina,.156,9)
      tube([-.498,7.629,.701],[-.26,7.536,.77],.161,bronze,.112,9)
      tube([-.352,7.54,.747],[-.352,5.27,.783],.06,edge,.046,7)
      tube([-.554,7.54,.758],[-.185,7.54,.758],.067,edge,.061,7)
    })
    flush('嘉庚广场 · 纪念铜像')
  }
  function fountain() {
    const jade=0x246675, lip=0xb79b7c, shadow=0x1f4651
    const clock={value:0}
    hit(0,176,34,48)
    frame(0,176,0,()=>{
      box(0,.007,0,34,.275,48,GRANITE)
      box(0,.273,0,33.68,.175,47.72,shadow)
      for(const s of [-1,1]){
        box(0,.441,s*23.26,34,.23,1.486,lip)
        box(s*16.27,.441,0,1.456,.23,45.13,lip)
        box(s*16.28,.64,0,1.56,.095,45.09,SHADE)
        box(0,.64,s*23.27,34.12,.095,1.56,SHADE)
        box(0,.51,s*22.43,31,.14,.22,jade)
        box(s*15.41,.51,0,.22,.14,45.03,jade)
        // Submerged steps and two side ledges at the top end.
        box(s*7.7,.36,-17.31,.74,.42,10.32,shadow)
        box(s*7.7,.76,-17.31,.89,.12,10.58,STONE)
        box(s*9.16,.36,-12.34,3.42,.43,.58,shadow)
        box(s*9.16,.76,-12.34,3.4,.12,.91,STONE)
        box(s*12.2,.31,-19.32,6.26,.57,6.02,shadow)
        box(s*12.2,.88,-19.32,6.48,.12,6.13,GRANITE)
      }
      for(let i=0;i<6;i++)box(0,.385,-22+i*.52,14.72,.52-i*.07,.53,STONE)
    })
    flush('嘉庚广场 · 涌泉池石岸')
    const water = new THREE.MeshPhongMaterial({color:0x528788,shininess:42,specular:0x9ccbd3})
    water.onBeforeCompile = shader=>{
      shader.uniforms.pondTime=clock
      shader.vertexShader='varying vec2 pondUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npondUv=uv;')
      shader.fragmentShader='uniform float pondTime; varying vec2 pondUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p = (pondUv-.5)*vec2(31.,45.);
        float r=length(p+vec2(0.,3.));
        float wave=sin(p.x*2.+p.y+pondTime*1.3)*.25+sin(p.y*5.+sin(p.x*3.)-pondTime)*.35+
          sin(r*3.-pondTime*1.7)*.26+sin(p.y*11.+p.x*2.+pondTime*1.5)*.17;
        float rim=smoothstep(0.,.11,min(min(pondUv.x,1.-pondUv.x),min(pondUv.y,1.-pondUv.y)));
        diffuseColor.rgb *= (.85+wave*.14)*mix(.64,1.11,rim);
        diffuseColor.rgb += vec3(.52,.86,.85)*smoothstep(.68,.98,wave)*.27;
      `)
    }
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(31.2,45.2),water)
    pool.name='涌泉池 · 浅水波光'
    pool.rotation.x=-HALF_PI;pool.position.set(0,.568,176)
    pool.receiveShadow=true
    group.add(pool)
    // A low ring of bubbling jets avoids blocking the distant tower.
    const jets = new THREE.Group()
    jets.position.set(0,.565,179);group.add(jets)
    const spray=new THREE.MeshPhongMaterial({color:0xc4fafb,transparent:true,opacity:.76,depthWrite:false})
    for(let i=0;i<24;i++){
      const t=TAU*i/24,c=Math.cos(t),s=Math.sin(t)
      const base=new THREE.Vector3(7.8*c,0,7.8*s), h=i%2?1.76:1.16
      const curve=new THREE.QuadraticBezierCurve3(base,new THREE.Vector3(7.38*c,2*h,7.38*s),new THREE.Vector3(5.66*c,-.05,5.66*s))
      let p=curve.getPoint(0)
      for(let j=1;j<=10;j++){
        const q=curve.getPoint(j/10)
        tube(p.toArray(),q.toArray(),.045,j%3?0xd5fcf8:0x93dede,.045,3)
        p=q
      }
    }
    const arcs=flush('涌泉池 · 细水柱',false)
    arcs.material=spray
    jets.add(arcs)
    const points=[]
    for(let i=0;i<240;i++){
      const t=TAU*i/240,r=5.7+.38*Math.sin(3.14*i*.375)
      points.push(Math.cos(t)*r,.1+.22*Math.sin(i*7.715)**2,Math.sin(t)*r)
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
    const foam=new THREE.Points(geo,new THREE.PointsMaterial({size:.109,color:0xdffcff,transparent:true,opacity:.81,depthWrite:false}))
    jets.add(foam)
    return seconds=>{
      clock.value=seconds
      jets.scale.y=.95+.18*Math.sin(seconds*2.12)
      foam.rotation.y=seconds*.142
    }
  }

  // The teaching block is placed from OSM way 472048475. The portico,
  // lintel and side entrance are an interpretation of the teaching cluster.
  function teaching() {
    frame(-227.14,-54.4,.531,()=>{
      box(0,0,.41,16.62,5.51,1.24,STONE)
      box(0,5.42,.26,16.25,16,.7,PORCELAIN)
      for(let i=-2;i<=2;i++){
        if(!i)continue
        for(let j=0;j<4;j++)pane(i*3.04,j*3.63+6.94,.68,2.07,2.41)
      }
      flat(0,6.84,.79,2.75,13.49,DEEP)
      for(let j=0;j<6;j++)pane(0,7.06+2.17*j,.85,2.53,1.76)
      for(const s of [-1,1]){
        box(7.91*s,.11,1,1.02,21.23,1.09,SHADE)
        box(7.91*s,.12,1.2,1.18,1.12,1.3,GRANITE)
        box(7.91*s,4.83,1.2,1.47,.52,1.39,PORCELAIN)
        box(7.91*s,20.46,1.14,1.61,.65,1.43,STONE)
        box(1.75*s,5.41,.89,.37,15.63,.79,SHADE)
      }
      box(0,21.25,1.03,17.34,.64,3.38,WALL)
      roof(0,21.91,-1.9,18.72,10,3.6)
      for(let i=-1;i<=1;i++)vestibule(i*4.39,.46,1.19,4.15,3.76)
      pillars(3.96,14.7,3,.45,5)
      box(0,5.61,2.31,17.64,.71,5.07,STONE)
      box(0,6.24,2.31,18,.27,5.3,WALL)
      box(0,5.36,4.93,11.39,1.31,.25,0xb78757)
      label('公共教学楼一号楼',0,6.02,5.07,11.14,1.15,'#ffe4ad','#5e3931')
      for(let j=0;j<3;j++)box(0,0,3-j*.24,16.7-j*.34,.18+j*.147,6-.48*j,SHADE)
      hit(0,2.89,16.66,6.54)
      frame(-8.34,-3.41,-HALF_PI,()=>{
        box(0,0,0,12.54,5.09,.84,STONE)
        for(let i=-1;i<=1;i++)vestibule(i*3.9,.05,.47,3.78,3.69)
        pillars(2.1,11.42,3,.03,4.52)
        box(0,4.8,1.08,12.56,.4,4.17,PORCELAIN)
        box(0,4.32,3.19,9.1,1.09,.42,0xac8959)
        label('公共教学楼一号楼',0,4.87,3.42,8.92,.98,'#ffe9aa','#61412d')
        hit(0,1.31,12.54,3.23)
      })
    })
    flush('公共教学楼一号楼 · 南洋路侧入口')
  }
  teaching()
  mainBlock()
  wing(-1,1,140,3)
  wing(-1,2,66,-18)
  wing(1,4,67,-13)
  wing(1,5,139,9)
  gallery(-141,-100,65)
  gallery(-68,-23,62)
  gallery(23,68,62)
  gallery(103,141,65)
  flush('主楼群 · 南北连廊')
  gate()
  monument()
  return {colliders,update:fountain()}
}
