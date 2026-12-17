// +Y up, -Z forward. The meshes are batched per moving part, with vertex colors.
import * as T from 'three'
import {rideHeight,makeCanvas} from './geometry.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const pi = Math.PI, tau = 2*pi, sin = Math.sin, cos = Math.cos
const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const up = v(0,1,0), clamp = T.MathUtils.clamp
const green = '#119860', shade = '#036443', lime = '#78d28b', silver = '#b8cad1'
const iron = '#536374', rubber = '#1d2735', white = '#fffaf0', amber = '#ffb029'
const half = .525, radius = .316, crankY = .312, crankZ = .07, crankR = .146
const mat = new T.MeshLambertMaterial({vertexColors:true})
const enamel=new T.MeshPhongMaterial({vertexColors:true,shininess:27,specular:0x444f49})
const signs = [-1,1]
const vec = p => p.isVector3 ? p : v(...p)
function group(parent,name,x=0,y=0,z=0) {
  const g = new T.Group()
  g.name=name; g.position.set(x,y,z); parent?.add(g)
  return g
}
function shape(low=false){
  const pos=[],norm=[],rgb=[],idx=[]
  // Bake transforms now so each rigid assembly only takes one draw call.
  function add(geo,color,p=[0,0,0],axis){
    if(axis) geo.applyQuaternion(axis.isQuaternion?axis:new T.Quaternion().setFromEuler(new T.Euler(...axis)))
    geo.translate(...p)
    const off=pos.length/3, count=geo.attributes.position.count
    const c = new T.Color(color)
    const a = geo.index?.array
    for(let j=0;j<(a?.length||count);j++) idx.push(off+(a?a[j]:j))
    pos.push(...geo.attributes.position.array); norm.push(...geo.attributes.normal.array)
    // A soft ambient fill from above preserves forms under the canopy.
    const ny=geo.attributes.normal.array
    for(let j=0;j<count;j++){
      const fill=low?1:.905+.118*ny[j*3+1]
      rgb.push(c.r*fill,c.g*fill,c.b*fill)
    }
    geo.dispose()
  }
  function egg(p,r,c,axis,n=12) {
    const geo=new T.SphereGeometry(1,n,Math.max(5,Math.floor(n*.66)))
    if(typeof r==='number') r=[r,r,r]
    add(geo.scale(...r),c,p,axis)
  }
  function box(p,size,c,round=0,axis) {
    add(round?new RoundedBoxGeometry(...size,1,round):new T.BoxGeometry(...size),c,p,axis)
  }
  function rod(a,b,r,c,rt=r,n=8){
    const A=vec(a),B=vec(b),ab=B.clone().sub(A),L=ab.length()
    if(L<1e-6) return
    add(new T.CylinderGeometry(rt,r,L,low?Math.min(n,5):n,1,low), c,A.lerp(B,.5).toArray(),new T.Quaternion().setFromUnitVectors(up,ab.normalize()))
  }
  function tube(points,r,c,n=12,loop=false) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec),loop),n,r,low?4:6,loop),c)
  }
  function mesh(parent,name=''){
    const g=new T.BufferGeometry()
    for(const [key,values] of Object.entries({position:pos, normal:norm, color:rgb}))
      g.setAttribute(key,new T.Float32BufferAttribute(values,3))
    g.setIndex(idx)
    const m=new T.Mesh(g,mat)
    m.name=name; m.castShadow=m.receiveShadow=true
    parent?.add(m)
    return m
  }
  return {add,egg,box,rod,tube,mesh}
}

function wheel(b,z,y,low){
  const hub = [0,y,z], steps=low?16:40
  b.add(new T.TorusGeometry(radius-.021,.021,low?4:9,steps),rubber,hub,[0,pi/2,0])
  b.add(new T.TorusGeometry(radius-.05,.009,low?3:6,steps),silver,hub,[0,pi/2,0])
  b.rod([-.06,y,z],[.06,y,z],.026,iron,.026,low?5:12)
  const count=low?6:24
  for(let i=0;i<count;i++){
    const a=i*tau/count
    b.rod([i%2?.029:-.029,y,z],[0,y+.267*sin(a),z+.267*cos(a)],low?.005:.0025,silver,low?.005:.0025,3)
  }
  b.box([0,y,z+.212],[.019,.113,.022],amber,low?0:.009)
  if(!low){
    // Bead, machined rim and a braked silver hub sleeve.
    for(const s of signs){
      b.add(new T.TorusGeometry(.287,.002,3,steps),'#4d5c64',[s*.019,y,z],[0,pi/2,0])
      b.rod([s*.032,y,z],[s*.045,y,z],.046,silver,.044,14)
      b.rod([s*.044,y,z],[s*.048,y,z],.037,iron,.036,12)
    }
    b.add(new T.TorusGeometry(radius-.038,.008,5,steps),'#768797',hub,[0,pi/2,0])
    for(const s of signs){
      b.rod([s*.056,y,z],[s*.07,y,z],.015,silver)
      b.box([s*.01,y,z+.214],[.003,.087,.01],'#ffdb72')
    }
  }
}
// Curved rear skirt and smaller front mudguard, with two-sided polygonal rims.
function fender(b,y,z,rear,low) {
  const radius=.353, n=low?10:32, a0=rear?-1.03:-.69, a1=rear?1.63:1.35
  const cross=[[-.056,-.014],[-.05,.006],[-.027,.013],[.027,.013],[.05,.006],[.056,-.014]]
  const xyz=[],idx=[]
  for(let i=0;i<=n;i++){
    const a=a0+(a1-a0)*i/n
    const edge=rear?.166:.013
    const profile=[[-.064,-edge],...cross,[.064,-edge]]
    for(let k=0;k<8;k++){
      const [x,d]=profile[k]
      xyz.push(x,y+(radius+d)*cos(a),z+(radius+d)*sin(a))
      const p=i*8+k
      if(i&&k)idx.push(p-9,p,p-8,p,p-9,p-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  if(!low){
    const inner=geo.clone(),reverse=[]
    for(let k=0;k<idx.length;k+=3) reverse.push(idx[k],idx[k+2],idx[k+1])
    inner.setIndex(reverse);inner.computeVertexNormals()
    b.add(inner,shade)
  }
  b.add(geo,green)
  if(!low && rear){
    for(const side of signs) {
      const p=[]
      for(let i=0;i<=12;i++){
        const a=a0+(a1-a0)*i/12
        p.push([side*.064,y+.187*cos(a),z+.187*sin(a)])
      }
      b.tube(p,.006,shade,24)
      const lip=[]
      for(let i=0;i<=14;i++){
        const a=a0+(a1-a0)*i/14
        lip.push([side*.051,y+.36*cos(a),z+.36*sin(a)])
      }
      b.tube(lip,.0036,'#40bd80',18)
      for(let a of [-.3,.69,1.49])b.egg([side*.063,y+.204*cos(a),z+.204*sin(a)],[.005,.007,.007],silver,undefined,7)
      // Tiny two-leaf decal on the side of the green skirt.
      b.egg([side*.062,y+.251,z+.104],[.003,.034,.015],white,[.69,0,0])
      b.egg([side*.062,y+.249,z+.073],[.003,.027,.012],lime,[-.5,0,0])
      // A stencil, readable from either side. 2010 marks the first campus batch.
      const digits=['abdeg','abcdef','bc','abcdef']
      const segments=[[0,1,1],[1,.5,0],[1,-.5,0],[0,-1,1],[-1,-.5,0],[-1,.5,0],[0,0,1]]
      for(let j=0;j<4;j++)for(const ch of digits[j]){
        const [u,v,h]=segments[ch.charCodeAt(0)-97]
        b.box([side*.0645,y+.264+v*.022,z-side*((j-1.5)*.036+u*.012)],[.004,h?.006:.021,h?.023:.006],white)
      }
    }
    b.box([0,y+.08,z+.355],[.088,.063,.024],iron,.011,[-.21,0,0])
    b.box([0,y+.08,z+.366],[.069,.043,.019],'#ed4133',.009,[-.21,0,0])
    b.box([0,y+.09,z+.375],[.054,.009,.003],'#ff9a69')
  }
}

function frame(b,low){
  const g=[0,crankY,crankZ]
  b.rod(g,[0,.725,.181],.027,green)
  b.rod([0,.693,.174],[0,.796,.201],.019,silver)
  b.rod([0,.729,.182],[0,.75,.187],.027,iron)
  b.egg([0,.798,.218],[.108,.033,.093],rubber,undefined,low?7:16)
  b.egg([0,.796,.139],[.051,.028,.1],rubber,undefined,low?7:14)
  b.tube([[0,.361,.081],[0,.345,-.038],[0,.373,-.148],[0,.526,-.292],[0,.69,-.42]],.037,green,low?6:18)
  b.rod([0,.54,-.46],[0,.793,-.392],.034,green)
  for(const side of signs) {
    b.rod([side*.022,.63,.153],[side*.061,radius,half],.016,green)
    b.rod([side*.061,radius,half],[side*.023,crankY,crankZ],.017,green)
  }
  fender(b,radius,half,true,low)
  b.rod([.034,crankY,crankZ],[.068,crankY,crankZ],.094,shade,.094,low?8:24)
  b.rod([.068,crankY,crankZ],[.072,crankY,crankZ],.075,green,.075,low?8:24)
  b.rod([-.06,crankY,crankZ],[.08,crankY,crankZ],.029,iron)
  b.box([.053,.347,.305],[.03,.09,.46],green,low?0:.013,[.12,0,0])
  if(!low){
    // A slim folded kickstand and cable guide sit behind the crank.
    b.rod([-.053,.311,.259],[-.079,.293,.505],.0095,iron)
    b.rod([-.079,.293,.505],[-.082,.287,.552],.013,rubber)
    b.rod([-.07,.304,.261],[-.031,.304,.261],.024,iron)
    b.rod([-.073,.304,.261],[-.07,.304,.261],.014,silver)
    b.rod([0,.775,.195],[0,.795,.201],.03,iron)
    for(const s of signs){
      b.rod([s*.027,.769,.144],[s*.051,.768,.249],.005,silver)
      b.rod([s*.047,.767,.248],[s*.047,.789,.244],.012,iron)
    }
    b.rod([.05,.223,.068],[.05,.273,.53],.007,iron)
    b.rod([0,.714,-.415],[0,.735,-.41],.035,lime)
    b.rod([0,.682,.168],[0,.69,.17],.028,lime)
    b.rod([0,.481,-.257],[0,.518,-.286],.038,white)
    b.rod([0,.527,-.294],[0,.551,-.313],.038,lime)
    b.rod([0,.552,-.314],[0,.573,-.33],.038,lime)
    b.tube([[-.029,.546,-.462],[-.044,.348,-.142],[-.04,.306,.073],[-.05,radius,half]],.004,iron,16)
  }
}
const grip = (s)=>[s*.266,1.028,-.313]
function front(b,low){
  b.rod([0,.78,-.396],[0,.973,-.332],.021,silver)
  b.rod([0,.805,-.389],[0,.828,-.38],.028,iron)
  b.rod([-.15,.95,-.453],[.15,.95,-.453],.011,silver)
  b.rod([0,.95,-.455],[0,.95,-.34],.012,silver)
  for(const s of signs) {
    b.rod([s*.02,.588,-.442],[s*.063,.317,-.525],.017,green)
    b.rod([s*.063,.317,-.525],[s*.058,.774,-.68],.006,silver)
    b.rod([0,.963,-.338],[s*.185,1,-.383],.014,silver)
    b.rod([s*.185,1,-.383],[s*.22,1.02,-.35],.014,silver)
    b.rod([s*.213,1.018,-.355],[s*.319,1.039,-.278],.021,rubber)
    const tri=new T.Shape()
    tri.moveTo(-.158,-.101);tri.quadraticCurveTo(-.138,.042,.023,.118)
    tri.lineTo(.068,-.151);tri.quadraticCurveTo(-.045,-.08,-.158,-.101);tri.closePath()
    b.add(new T.ExtrudeGeometry(tri,{depth:.008,bevelEnabled:false}),green,[s*.08,.53,-.49],[0,-pi/2,0])
    if(!low){
      // Braided brake cables loop in front of the head tube to the caliper.
      b.tube([[s*.214,1.007,-.366],[s*.148,1.056,-.414],[s*.105,1.03,-.484],
        [s*.028,.908,-.444],[s*.038,.68,-.442],[s*.05,.631,-.471]],.004,rubber,15)
      b.rod([s*.05,.654,-.462],[s*.038,.585,-.489],.009,iron)
      b.rod([s*.039,.585,-.489],[s*.029,.585,-.527],.009,rubber)
      b.rod([s*.211,.999,-.356],[s*.295,1.009,-.34],.008,silver)
      for(let k=0;k<5;k++)b.rod([s*(.229+.017*k),1.021+.0034*k,-.344+.0123*k],
        [s*(.233+.017*k),1.022+.0034*k,-.341+.0123*k],.022,'#374956')
      b.rod([s*.315,1.039,-.281],[s*.326,1.041,-.272],.022,iron)
    }
  }
  fender(b,radius,-half,false,low)
  // Rounded rectangular silver wire basket with a narrower base.
  for(let i=0;i<=(low?1:3);i++){
    const f=i/(low?1:3), y=.765+.195*f, x=.167+.031*f, w=.111+.02*f
    const d=.606, k=.041
    const path=[[-x+k,y,-d-w],[x-k,y,-d-w],[x,y,-d-w+k],[x,y,-d+w-k],[x-k,y,-d+w],[-x+k,y,-d+w],[-x,y,-d+w-k],[-x,y,-d-w+k]]
    b.tube(path,i===0||f===1?.009:.005,silver,low?10:28,true)
  }
  for(const s of signs) {
    const n=low?1:3
    for(let j=-n;j<=n;j++) b.rod([j*.123/n,.765,-.606+s*.111],[j*.152/n,.96,-.606+s*.131],.005,silver,.005,4)
    for(let j=low?0:-1;j<=(low?0:1);j++) b.rod([s*.167,.765,-.606+.073*j],[s*.198,.96,-.606+.081*j],.005,silver,.005,4)
  }
  b.box([0,.765,-.606],[.283,.009,.189],iron)
  b.box([0,.899,-.46],[.065,.061,.138],silver)
  if(!low) {
    b.rod([0,.786,-.71],[0,.802,-.761],.031,iron,.036,16)
    b.egg([0,.804,-.763],[.032,.032,.013],'#ffefbf')
    // Reinforcing ribs, band clamps and the tab of the brass bell.
    for(const s of signs) {
      b.rod([s*.131,.754,-.692],[s*.131,.754,-.52],.009,silver)
      b.rod([s*.157,.765,-.69],[s*.19,.959,-.71],.009,silver)
      b.rod([s*.194,1.008,-.373],[s*.206,1.014,-.364],.021,iron)
    }
    b.rod([.17,1,-.377],[.17,1.04,-.377],.018,iron)
    b.egg([.17,1.053,-.377],[.036,.025,.036],amber)
    b.rod([.131,1.034,-.376],[.206,1.034,-.376],.007,iron)
    b.rod([.17,1.038,-.368],[.204,1.039,-.327],.006,iron)
    b.egg([.204,1.039,-.327],[.013,.011,.016],rubber)
    b.egg([.169,1.077,-.377],[.007,.005,.007],silver)
  }
}
let parkedMesh
export function createParkedBike(){
  const root=group(null,'Parked bike')
  if(!parkedMesh) {
    const b=shape(true)
    frame(b,true);front(b,true)
    for(const s of signs) {
      wheel(b,s*half,radius,true)
      b.rod([s*.052,crankY,crankZ],[s*.092,crankY+s*crankR,crankZ],.012,iron)
      b.box([s*.13,crankY+s*crankR,crankZ],[.119,.029,.08],rubber)
    }
    b.rod([0,.317,.248],[-.253,.013,.32],.011,iron)
    parkedMesh=b.mesh()
  }
  root.add(parkedMesh.clone())
  return root
}

function bike(root) {
  const steerRoot=group(root,'Handlebars',0,.79,-.393)
  const fork=group(steerRoot,'Fork',0,-.79,.393)
  const f=shape(), h=shape()
  frame(f,false);f.mesh(root,'Xiaolü').material=enamel
  front(h,false);h.mesh(fork,'Basket').material=enamel
  const lamp=new T.Mesh(new T.SphereGeometry(.031,12,8),new T.MeshBasicMaterial({color:'#fff0bb'}))
  lamp.position.set(0,.804,-.768);lamp.scale.z=.47;fork.add(lamp)
  lamp.name='Headlight'
  const tail=new T.Mesh(new T.BoxGeometry(.069,.045,.008),new T.MeshBasicMaterial())
  tail.name='Tail light'
  tail.position.set(0,radius+.082,half+.376);tail.rotation.x=-.22;root.add(tail)
  const w=shape(); wheel(w,0,0,false)
  const rear=w.mesh(root,'Back wheel'), frontWheel=rear.clone()
  rear.position.set(0,radius,half)
  frontWheel.position.set(0,radius,-half);frontWheel.name='Front wheel';fork.add(frontWheel)
  const crank=group(root,'Crank',0,crankY,crankZ)
  const c=shape(),p=shape()
  for(const s of signs){
    c.rod([s*.082,0,0],[s*.082,0,s*crankR],.014,iron)
    c.rod([s*.075,0,s*crankR],[s*.142,0,s*crankR],.011,silver)
  }
  c.mesh(crank)
  p.box([0,0,0],[.118,.022,.087],rubber,.006)
  p.box([0,0,.044],[.084,.01,.003],amber)
  const right=p.mesh(root,'Pedal'), left=right.clone()
  root.add(left)
  return {steerRoot,rear,frontWheel,crank,pedals:[left,right],lamp,tail}
}

const skin='#ffbb8e', shadowSkin='#f69871', ink='#351f2c'
const styles=[
  {tee:'#fffbeb',pack:'#284575',pocket:'#385c91',trim:'#ffb43b',pants:'#374259'},
  {tee:'#fff0cb',pack:'#f1a135',pocket:'#ffbc47',trim:'#463751',pants:'#6395bd'},
  {tee:'#7ce1bb',pack:'#0c655e',pocket:'#14817a',trim:'#ffdc85',pants:'#203c54'},
  {tee:'#ff783c',pack:'#633342',pocket:'#854355',trim:'#ffcd64',pants:'#3e4765'}
]

// A low-poly sculpted fringe. theta=0 looks towards the front of the face.
function hairShell(b, girl, color) {
  const N=48,M=13, xyz=[],idx=[]
  for(let i=0;i<=M;i++){
    for(let j=0;j<N;j++){
      const t=(j/N-.5)*tau, side=1-cos(t)
      const rim=1.065+1.34*clamp((side-.27)*.92,0,1)+.045*sin(6*t+.33)+.029*sin(12*t-.9)
      const f=i/M, alpha=rim*f
      const radius=(.254+.007*sin((girl?12:8)*t+f*3)*f+.004*cos(15*t-f))*(i===M?.88:1)
      const x=radius*sin(t)*sin(alpha),z=-radius*cos(t)*sin(alpha)
      xyz.push(x,.007+radius*cos(alpha),.008+z)
      const p=i*N+j,k=i*N+(j+1)%N
      if(i) idx.push(p-N,k-N,p,k-N,k,p)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals()
  b.add(g,color)
  const light=girl?'#623933':'#38303f'
  const n=girl?11:15
  for(let i=0;i<n;i++){
    const t=i*2.48,j=(i+.5)/n
    const a=.36+j*1.23
    // Keep the velvety tufts away from the face.
    if(cos(t)>.53&&a>1.1)continue
    b.egg([.159*sin(a)*sin(t),.167*cos(a)+.017,-.16*sin(a)*cos(t)+.01],
      [.108,.11,.1],color,[0,t,j],14)
  }
  for(let i=-2;i<=2;i++){
    const t=i*.335+.02, a=1+(girl?.035:-.032)*i+.07*sin(i*2)
    b.egg([.218*sin(t),.147+.009*sin(1.9*i),-.18*cos(t)],
      [.068,.087+.011*cos(i),.052],color,[a-.23,-t,girl?.42:-.44],16)
  }
  // Layered locks on the nape are visible in the follow camera.
  for(let j=-3;j<=3;j++){
    const a=.35*j
    b.egg([.165*sin(a),-.09,.012+.166*cos(a)],[.075,.109,.065],
      color,[.4*cos(a),a,-.46*sin(a)+.08],16)
  }
  for(const side of signs){
    b.egg([side*.207,.043,-.096],[.037,.1,.051],color,[-.25,-side*.27,side*.126],14)
    b.egg([side*.226,-.034,.004],[.034,.048,.031],skin)
    b.egg([side*.249,-.034,-.006],[.014,.025,.021],shadowSkin)
    if(girl) {
      b.egg([side*.246,-.063,-.014],.012,amber)
      b.egg([side*.217,-.032,-.088],[.026,.083,.033],color,[.08,0,.069*side],14)
      b.egg([side*.218,-.09,-.102],[.021,.041,.019],color,[.42,0,-.12*side],14)
    }
  }
  if (girl) {
    // Sunny clip, high pony band and bow.
    b.rod([.173,.067,-.181],[.217,.089,-.139],.012,amber)
    b.rod([.166,.084,-.191],[.209,.106,-.151],.009,white)
    b.egg([0,.151,.192],[.103,.094,.094],color)
    b.egg([0,.152,.241],[.082,.077,.05],'#f2653a')
    for(const s of signs) {
      b.egg([s*.081,.16,.248],[.062,.042,.038],amber,[0,0,.41*s])
      b.egg([s*.074,.116,.238],[.058,.018,.028],'#fc7131',[0,0,-.57*s])
    }
  } else {
    b.egg([.038,.246,.016],[.031,.029,.106],color,[-.49,-.91,.31])
    b.egg([-.042,.248,.015],[.069,.024,.024],light,[0,-.58,-.62])
  }
}

function makeHead(torso,girl){
  const color=girl?'#562f2a':'#302737'
  const head=group(torso,'Head',0,1.508,.016)
  const b=shape()
  b.egg([0,-.012,-.01],[.237,.222,.221],skin,undefined,32)
  // Blush disks follow the cheek normals.
  for(const s of signs) {
    b.egg([s*.124,-.075,-.187],[.035,.016,.006],'#fa887a',[-.27,-s*.55,0],14)
    b.tube([[s*.058,.04,-.217],[s*.084,.046,-.211],[s*.112,.038,-.198]],.006,color,8)
  }
  hairShell(b,girl,color)
  b.mesh(head,'Face & hair')
  const eyes=group(head,'Eyes',0,-.018,-.207)
  const e=shape()
  for(const s of signs){
    e.egg([s*.088,0,-.012],[.021,.034,.013],ink,[0,-s*.38,0],16)
    e.egg([s*.088+.005,.012,-.024],.0065,white)
    e.egg([s*.088-.005,-.013,-.024],.0035,'#ffa465')
  }
  e.mesh(eyes)
  const happy=shape()
  for(const s of signs) {
    happy.tube([[s*.064,-.022,-.225],[s*.088,-.004,-.216],[s*.112,-.018,-.207]],.007,ink,10)
    happy.egg([s*.064,-.022,-.225],.007,ink)
    happy.egg([s*.112,-.018,-.207],.007,ink)
  }
  const squint=happy.mesh(head,'Smiling eyes')
  const m=shape()
  m.tube([[-.031,-.073,-.221],[-.018,-.084,-.22],[0,-.087,-.22],[.018,-.084,-.22],[.031,-.073,-.221]],.0058,ink)
  for(const s of signs) m.egg([s*.031,-.073,-.221],.0058,ink)
  const smile=m.mesh(head)
  const o=shape()
  o.egg([0,-.082,-.22],[.014,.018,.006],ink)
  const gasp=o.mesh(head)
  let pony
  if(girl) {
    pony=group(head,'Ponytail',0,.151,.249)
    const p=shape()
    p.egg([0,-.073,.074],[.096,.161,.086],color,[-.56,0,0],18)
    p.egg([.006,-.2,.111],[.08,.133,.067],color,[.18,0,.1],16)
    p.egg([.026,-.256,.124],[.051,.114,.046],'#58302c',[-.31,0,.31],14)
    p.egg([-.027,-.205,.141],[.052,.088,.041],'#63362d',[.12,0,.077],14)
    p.mesh(pony)
  }
  return {head,eyes,pony,gasp,smile,squint}
}

function top(torso,style,girl){
  const {tee,pack,pocket,trim,pants}=style, b=shape()
  b.box([0,.913,.163],[.352,.163,.212],pants,.072,[-.229,0,0])
  b.egg([0,.905,.204],[.172,.087,.103],pants,[-.2,0,0],20)
  b.rod([0,1.202,.067],[0,1.349,.031],.077,shadowSkin,.068,14)
  const profile=[[0,-.15],[.17,-.15],[.182,-.145],[.184,-.135],[.18,-.11],[.186,-.07],
    [.194,.02],[.19,.085],[.172,.126],[.132,.149],[.074,.159],[0,.159]]
  b.add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32).scale(1,1,.73),tee,[0,1.105,.109],[-.252,0,0])
  b.rod([0,1.241,.075],[0,1.26,.071],.094,pocket,.089,16)
  // A small sprout badge echoes the bike's two leaves.
  b.egg([-.069,1.14,-.032],[.028,.027,.009],pocket,[-.26,.3,0],16)
  for(const s of signs){
    b.egg([-.07+s*.009,1.14,-.041-s*.002],[.006,.014,.004],s>0?white:trim,[-.19,.27,-s*.64])
  }
  // Satchel straps wrap around the shoulders and connect at the waist.
  for(const s of signs) {
    b.tube([[s*.149,1.015,.283],[s*.186,1.048,.06],[s*.156,1.081,.007],[s*.133,1.137,-.024],[s*.117,1.218,-.008],[s*.11,1.261,.069],[s*.11,1.249,.167],[s*.11,1.19,.236]],.023,pack,22)
    b.box([s*.133,1.137,-.025],[.047,.026,.042],trim,.005,[0,-s*.48,s*-.08])
  }
  const bag=[-.225,0,0]
  b.tube([[-.046,1.226,.205],[-.037,1.271,.186],[.037,1.271,.186],[.046,1.226,.205]],.012,pack)
  b.box([0,1.096,.302],[.337,.356,.171],pack,.071,bag)
  b.box([0,.971,.339],[.326,.107,.165],pocket,.049,bag)
  b.box([0,1.055,.393],[.272,.158,.081],pocket,.039,bag)
  b.box([0,1.151,.373],[.249,.024,.033],trim,.011,bag)
  // Pocket piping, shoulder buckles and two hand-cut zipper pulls.
  b.tube([[-.118,1.004,.427],[-.106,1.084,.419],[0,1.087,.424],[.106,1.084,.419],[.118,1.004,.427]],.003,trim,20)
  for(const s of signs){
    b.box([s*.104,1.148,.39],[.032,.041,.014],pack,.005,bag)
    b.box([s*.104,1.143,.401],[.017,.013,.008],trim,.003,bag)
  }
  b.box([0,1.105,.428],[.216,.008,.008],pack,.004,bag)
  b.box([.087,1.092,.436],[.012,.029,.007],trim,.003,[0,0,-.23])
  // An original tiny mountain-and-sun patch.
  b.box([0,1.039,.443],[.109,.063,.009],white,.004,bag)
  b.egg([.024,1.053,.445],[.011,.011,.004],'#ff8234',bag)
  for(const s of signs){
    b.rod([-.009,1.05,.447],[s*.026-.009,1.025,.453],.007,pack,.007,6)
  }
  // Water bottle and color blocked side pockets.
  b.rod([-.17,1.011,.28],[-.17,1.14,.243],.038,'#79dad8')
  b.rod([-.17,1.14,.243],[-.17,1.162,.237],.025,trim)
  for(const s of signs) b.box([s*.155,1.004,.305],[.09,.136,.121],pocket,.033,bag)
  b.mesh(torso,'Shirt & backpack')
  const charm=group(torso,'Tangerine keyring',.175,1.102,.37)
  const a=shape()
  a.rod([-.043,.008,-.035],[0,0,0],.004,white)
  a.rod([0,0,0],[0,-.072,.029],.004,white)
  a.egg([0,-.102,.033],[.037,.035,.036],'#ff842b')
  a.egg([.014,-.068,.033],[.022,.009,.013],'#83d959',[0,0,.34])
  for(const s of signs)a.egg([s*.011,-.101,.067],.004,ink)
  a.mesh(charm)
  return charm
}

function makeLimbs(body,style,girl){
  const {tee,pocket,pants,trim}=style
  return signs.map(s=>{
    const thigh=shape(),calf=shape(),upper=shape(),fore=shape(),shoe=shape()
    // Each limb is modelled along local +Y, then fitted to a joint-to-joint span.
    thigh.egg([0,.13,0],[.095,.257,.099],pants)
    thigh.rod([0,.1,0],[0,.87,0],.092,pants,.079,14)
    thigh.rod([0,.806,0],[0,.862,0],.083,pants,.081,14)
    thigh.rod([0,.85,0],[0,1,0],.071,girl?pants:skin,.067,14)
    const shin = girl?pants:skin
    calf.egg([0,0,0],[.071,.197,.072],shin)
    calf.rod([0,.01,0],[0,.88,0],.069,shin,girl?.056:.043,14)
    if(girl) calf.rod([0,.81,0],[0,.89,0],.06,'#9abfdb',.061,12)
    calf.rod([0,girl?.87:.706,0],[0,1.041,0],.05,white,.048,12)
    if(!girl) calf.rod([0,.73,0],[0,.759,0],.055,pocket,.055,12)
    upper.egg([0,.085,0],[.079,.299,.079],tee)
    upper.rod([0,.071,0],[0,.661,0],.079,tee,.082,14)
    upper.rod([0,.582,0],[0,.62,0],.083,pocket,.083,14)
    upper.rod([0,.619,0],[0,.652,0],.082,tee,.082,14)
    upper.rod([0,.56,0],[0,1,0],.055,skin,.05,14)
    fore.egg([0,0,0],[.05,.21,.05],skin)
    fore.rod([0,0,0],[0,.889,0],.05,skin,.038,14)
    if(s===-1) {
      fore.rod([0,.704,0],[0,.796,0],.044,ink,.044)
      fore.rod([0,.724,0],[0,.744,0],.045,pocket,.045)
    }
    fore.egg([0,1,0],[.055,.249,.057],skin)
    fore.egg([s*.035,.913,.013],[.027,.138,.025],skin)
    shoe.box([0,.026,-.039],[.13,.035,.23],white,.016)
    shoe.box([0,.054,-.043],[.127,.066,.222],white,.031)
    shoe.egg([0,.088,.008],[.064,.041,.072],white)
    shoe.box([0,.078,.062],[.113,.046,.031],pocket,.013)
    for(let j=0;j<3;j++)shoe.rod([-.04,.084,-.091+.016*j],[.04,.084,-.091+.016*j],.005,'#cfdfe5',.005,5)
    shoe.box([s*.063,.059,-.033],[.009,.018,.056],trim,.005,[-.22,0,0])
    shoe.box([s*.062,.03,-.04],[.006,.006,.164],pocket,.002)
    shoe.box([0,.079,.078],[.045,.009,.004],trim,.002)
    shoe.box([0,.1,.065],[.025,.037,.018],pocket,.006)
    const side=s>0?'Right ':'Left '
    return {
      hip:v(s*.098,.917,.161),thigh:thigh.mesh(body,side+'thigh'),calf:calf.mesh(body,side+'calf'),
      shoe:shoe.mesh(body,side+'shoe'), upper:upper.mesh(body,side+'sleeve'),fore:fore.mesh(body,side+'arm'),
      legBend:v(s*.09,0,-1),armBend:v(s*.39,-1,.3),wristOffset:vec(grip(s)).sub(v(0,.79,-.393))
    }
  })
}

// Two-bone IK with a pole direction. The pedal axis stays horizontal even as the crank turns.
const dir=v(),bend=v(),joint=v(),axis=v(),ankle=v(),shoulder=v(),wrist=v()
function align(m,a,b) {
  axis.subVectors(b,a)
  m.position.copy(a)
  m.scale.y=axis.length()
  m.quaternion.setFromUnitVectors(up,axis.normalize())
}
function chain(a,b,pole,L1,L2,meshA,meshB){
  dir.subVectors(b,a)
  const d=Math.max(.0001,dir.length())
  dir.divideScalar(d)
  const along=(L1*L1-L2*L2+d*d)/(2*d)
  bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  joint.copy(a).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-along*along)))
  align(meshA,a,joint);align(meshB,joint,b)
}
function student(gender,outfit) {
  const student=group(null,'Student'), torso=group(student,'Upper body')
  const girl=gender==='girl'
  const style=styles[outfit===1?2:outfit===2?3:girl?1:0]
  const {head,eyes,pony,gasp,smile,squint}=makeHead(torso,girl)
  const charm=top(torso,style,girl), limbs=makeLimbs(student,style,girl)
  return {student,torso,head,eyes,pony,gasp,smile,squint,charm,limbs}
}
// Rotate around the waist. The same student can sit on the saddle or stand
// upright without reloading a mesh, changing outfit or losing a pose.
const pelvis=v(0,.917,.161), hip=v(), elbow=v(), center=v()
function poseTorso(torso,x,y,z,pitch,twist,roll) {
  torso.rotation.set(pitch,twist,roll,'YXZ')
  torso.position.copy(pelvis).applyQuaternion(torso.quaternion).negate().add(center.set(x,y,z))
}
function localPoint(out,torso,x,y,z){
  return out.set(x,y,z).applyQuaternion(torso.quaternion).add(torso.position)
}
function onFoot(actor,phase,motion,run,yaw,time){
  const {torso,head,limbs,pony,charm}=actor
  const a=phase*tau, stride=1.51+.73*run, support=.504-.174*run
  const wave=sin(a), swing=cos(a), breath=sin(time*2.36)
  const roll=(-.021*wave-.036*yaw)*motion
  const rise=(.884-.018*run)-.034*cos(a*2)-run*.057*sin(a*2)
  const pitch=.239-(.07+.16*run)*motion
  const sway=.023*wave*motion+.006*sin(time*1.6)*(1-motion)
  poseTorso(torso,sway,.924+(rise-.924)*motion+.003*breath,0,pitch,-.11*swing*motion,roll)
  head.rotation.set(-.012-pitch+.018*breath-.02*motion*cos(a*2),
    -.22*yaw+.1*swing*motion+.12*sin(time*1.2)*(1-motion),-roll*.72+.015*sin(time*2))
  charm.rotation.set(-pitch+.28*motion*sin(a*2-.8),0,.27*motion*wave+.08*breath)
  if(pony){
    pony.rotation.x=-.11-motion*(.16+.2*run+.23*sin(a*2-.6))
    pony.rotation.z=.15*motion*wave+.065*breath+.2*yaw
  }
  for(let i=0;i<2;i++){
    const s=signs[i],leg=limbs[i],foot=leg.shoe
    const t=(phase+(i===0?.5:0))%1
    const q=clamp((t-support)/(1-support),0,1)
    const planted=t<support, u=t/support
    // While planted, the shoe travels backward at ground speed. The swing
    // follows a curved heel recovery, with an earlier lift when sprinting.
    const z=planted?(u-.5)*stride*support:
      .5*stride*support*cos(pi*q)+(.046+.066*run)*sin(tau*q)
    const lift=(.108+.226*run)*sin(pi*q)**2*(1+.255*sin(tau*q))
    const toeOff=-(.39+.42*run), heelStrike=.15-.07*run
    const tilt=motion*(planted?
      heelStrike*Math.max(0,1-u*4)**2+toeOff*clamp((u-.65)/.35,0,1)**2:
      toeOff*cos(pi*q/2)**2+heelStrike*sin(pi*q/2)**2-.26*sin(tau*q))
    // Support point of the rounded shoe sole during heel and toe roll.
    const floor=.016-.0245*cos(tilt)-.039*sin(tilt)+.099*Math.abs(sin(tilt))
    foot.position.set(s*(.106-.033*motion),floor+motion*lift,motion*z+(1-motion)*s*.029)
    foot.rotation.set(tilt,-s*.074*(1-motion),0,'YXZ')
    ankle.set(0,.092,.022).applyQuaternion(foot.quaternion).add(foot.position)
    hip.set(s*.098+sway,center.y,-.028*s*swing*motion)
    chain(hip,ankle,leg.legBend,.423,.421,leg.thigh,leg.calf)
    localPoint(shoulder,torso,s*.166,1.199,.055)
    const reach=motion*s*(.43+.35*run)*cos(a+.36*run)
    const arm=.14+.022*breath+motion*(.14+.27*run)+reach
    const fore=arm-.28-motion*(.29+.72*run)
    elbow.set(shoulder.x+s*(.078+.014*run),shoulder.y-.226*cos(arm),shoulder.z+.226*sin(arm))
    wrist.set(elbow.x+s*(.016-.059*motion*clamp(-fore,0,1)),elbow.y-.248*cos(fore),elbow.z+.248*sin(fore))
    align(leg.upper,shoulder,elbow);align(leg.fore,elbow,wrist)
  }
}

// Night riding. Project a soft falloff onto a short segmented strip of
// road, following the timber bridge crown. No extra shadow-casting light.
function makeBeam(root){
  const tex=makeCanvas(128,192,(g,w,h)=>{
    g.scale(w/2,h/2)
    const glow=g.createRadialGradient(1,.97,.03,1,.97,.98)
    glow.addColorStop(0,'#ffebae')
    glow.addColorStop(.4,'rgba(255,234,182,.56)')
    glow.addColorStop(.78,'rgba(255,231,170,.14)')
    glow.addColorStop(1,'rgba(255,221,133,0)')
    g.fillStyle=glow;g.fillRect(0,0,2,2)
  })
  const g=new T.PlaneGeometry(1,1,1,10).rotateX(-pi/2)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:tex,opacity:0
  }))
  mesh.visible=false;mesh.frustumCulled=false;mesh.name='路面灯光';root.add(mesh)
  const orientation=new T.Quaternion(),pos=g.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  return (game,night,angle)=>{
    mesh.visible=!!game&&!game.sim.state.walking&&night>.15&&!game.closet
    if(!mesh.visible)return
    const {x,z,yaw}=game.sim.state,a=yaw+angle*.53,dx=sin(a),dz=-cos(a)
    const span=game.sim.boom(x,z,dx,dz,7.6)
    if(span<=1.2){mesh.visible=false;return}
    mesh.material.opacity=(night-.15)*.36*clamp((span-1)*.57,0,1)
    mesh.quaternion.copy(root.quaternion).invert().multiply(orientation.setFromAxisAngle(up,-a))
    for(let i=0;i<=10;i++){
      const t=i/10,len=span-(span-.66)*t,y=rideHeight(x+len*dx,z+len*dz)+.104-root.position.y
      const w=.42+len*.245
      pos.setXYZ(i*2,-w,y,-len);pos.setXYZ(i*2+1,w,y,-len)
    }
    pos.needsUpdate=true
  }
}
export function createRider(){
  const root=group(null,'小绿'), cycle=group(root,'Bicycle')
  const {steerRoot,rear,frontWheel,crank,pedals,lamp,tail}=bike(cycle)
  const beam=makeBeam(root)
  let actor,styleKey,facialTime=0,yaw=0,walking=false
  let phase=0,motion=0,run=0,cadence=0,tuck=0,load=0,stance=0
  let pose=[],parked=null,side=1
  function park(game){
    if(!game||game.room||game.tour?.active)return
    const s=game.sim.state
    for(const sign of signs){
      const x=s.x+sign*.61*cos(s.yaw),z=s.z+sign*.61*sin(s.yaw)
      const ax=.64*sin(s.yaw),az=-.64*cos(s.yaw)
      if(game.sim.blocked(x,z)||game.sim.blocked(x+ax,z+az)||game.sim.blocked(x-ax,z-az))continue
      side=sign
      if(!parked){
        parked=group(null,'小绿 · 临停')
        const model=cycle.clone()
        model.position.set(0,0,0);model.rotation.set(0,0,.107);model.visible=true
        model.getObjectByName('Headlight').visible=model.getObjectByName('Tail light').visible=false
        const stand=shape()
        stand.rod([-.06,.308,.258],[-.173,-.005,.358],.012,iron)
        stand.rod([-.173,.009,.358],[-.181,-.007,.369],.019,rubber)
        stand.mesh(model,'Kickstand')
        const shade=new T.Mesh(new T.PlaneGeometry(1.3,2.46),new T.MeshBasicMaterial({
          transparent:true,opacity:.7,depthWrite:false,map:makeCanvas(48,56,(g,w,h)=>{
            g.scale(w/2,h/2)
            const q=g.createRadialGradient(1,1,0,1,1,1)
            q.addColorStop(0,'#281f1380');q.addColorStop(1,'#281f1300')
            g.fillStyle=q;g.fillRect(0,0,2,2)
          })
        }))
        shade.rotation.x=-pi/2;shade.position.y=.009
        parked.add(model,shade)
      }
      parked.children[0].getObjectByName('Handlebars').rotation.y=steerRoot.rotation.y
      parked.position.set(x,rideHeight(x,z)+.086,z)
      const slope=Math.atan((rideHeight(x+ax,z+az)-rideHeight(x-ax,z-az))/1.28)
      parked.rotation.set(slope,-s.yaw,0,'YXZ')
      game.scene.add(parked)
      return
    }
  }
  function setStyle(gender='boy',outfit=0){
    const key=gender+outfit
    if(key===styleKey)return
    styleKey=key
    const visible=actor?.student.visible??true
    if(actor) {
      root.remove(actor.student)
      actor.student.traverse(m=>{if(m.isMesh)m.geometry.dispose()})
    }
    actor=student(gender,outfit)
    pose=[]
    for(const limb of actor.limbs)for(const key of ['upper','fore','thigh','calf','shoe']){
      const part=limb[key]
      pose.push({part,pos:v(),scale:v(),rot:new T.Quaternion()})
    }
    for(const part of [actor.torso,actor.head])pose.push({part,pos:v(),scale:v(),rot:new T.Quaternion()})
    actor.student.visible=visible
    root.add(actor.student)
    update(0,0,0,0,facialTime,false)
  }
  function setWalking(enabled){
    if(walking===!!enabled)return
    walking=!!enabled
    parked?.removeFromParent()
    phase=motion=run=yaw=tuck=load=0
  }
  function update(dt=0,speed=0,distance=0,steer=0,time=0,braking=false,game,reset=false) {
    const p=game?.sim.state
    const impact=p?.impact||0
    if(reset)yaw=load=tuck=phase=motion=run=0
    if(!game||game.room||reset||game.closet){
      stance=walking?1:0
      parked?.removeFromParent()
    }else if(walking&&stance===0)park(game)
    if(!walking&&parked?.parent)parked.removeFromParent()
    const step=dt*(2.55+clamp(Math.abs(speed)-1,0,3)*.47)
    stance=clamp(stance+(walking?step:-step),0,1)
    const weight=stance*stance*(3-2*stance)
    cycle.visible=stance<1
    cycle.position.x=side*.61*weight
    cycle.rotation.z=.107*weight
    if(parked)parked.visible=stance===1&&!game?.hidePerson&&!game?.tour?.shot&&!game?.room
    const night=game?.scene.userData.atmosphere?.lampGlow.value??0
    beam(game,night,-steerRoot.rotation.y)
    lamp.visible=night>.15;tail.visible=braking||night>.15
    tail.material.color.setHex(braking?0xff5633:0xea2a1c)
    facialTime=time
    const pace=Math.abs(speed)
    yaw+=(clamp(steer,-1,1)-yaw)*(1-Math.exp(-dt*15))
    const {torso,head,eyes,pony,gasp,smile,squint,charm,limbs}=actor
    const handsOnly=game?.mode===1&&!game.closet
    if(actor.handsOnly!==handsOnly){
      actor.handsOnly=handsOnly
      torso.visible=!handsOnly
      for(const leg of limbs){
        leg.upper.visible=leg.thigh.visible=leg.calf.visible=leg.shoe.visible=!handsOnly
      }
    }
    const blink=(time+1.3)%3.67
    eyes.scale.y=clamp(Math.abs(blink-.115)*8,.084,1)
    const effort=!walking&&braking&&pace>.75
    gasp.visible=effort;smile.visible=!effort
    squint.visible=!effort&&!walking&&tuck>.7&&blink<.64
    eyes.visible=!squint.visible
    if(stance>0) {
      motion+=(clamp(pace/1.2,0,1)-motion)*(1-Math.exp(-dt*21))
      run+=(clamp((pace-2.8)/3,0,1)-run)*(1-Math.exp(-dt*12))
      phase=(1+phase+clamp(speed/(1.51+.73*run),-2.75,2.75)*dt)%1
      onFoot(actor,phase,motion,run,yaw,time)
      if(stance>=1)return
      for(const point of pose){
        point.pos.copy(point.part.position);point.rot.copy(point.part.quaternion);point.scale.copy(point.part.scale)
      }
    }
    steerRoot.rotation.y=-yaw*(.105+.31/(1+pace*.16))
    rear.rotation.x=frontWheel.rotation.x=-(distance/radius%tau)
    // Wheel rotation follows distance. Gearing keeps the rider near 100 rpm
    // even when boosting, with a freewheel while braking.
    if(!braking&&(!p?.coast||game?.tour.auto)&&!walking)cadence=(cadence+10.45*Math.tanh(speed*.13)*dt)%tau
    crank.rotation.x=-cadence
    const ride=clamp(pace*.23,0,1)
    tuck+=((braking?0:clamp((pace-6)/15,0,1))-tuck)*(1-Math.exp(-dt*5))
    // Brake load and impact are absorbed by the torso rather than the camera.
    load+=((braking?ride:0)-load)*(1-Math.exp(-dt*13))
    const lift=ride*.012*cos(2*cadence)+.004*sin(time*2.3)-.016*load-.035*impact
    const swing=.017*ride*sin(cadence)
    poseTorso(torso,swing+.02*yaw,.917+lift,.161-.016*ride-.027*load,-.165*tuck-.067*load-.09*impact,.03*ride*cos(cadence),-.022*yaw)
    head.rotation.y=-yaw*.24+(.055+.105*(1-ride))*sin(time*1.43)
    head.rotation.x=.031*cos(time*1.7)-.016*ride*cos(cadence*2)+.137*tuck
    head.rotation.z=.027*cos(time*1.4)+.047*yaw
    charm.rotation.z=ride*.21*sin(cadence*2)+.11*cos(time*3)+yaw*.45
    charm.rotation.x=-.25*tuck+.1*ride*cos(2*cadence)
    if(pony){
      pony.rotation.x=-.13-ride*(.31+.13*cos(cadence*2))-.42*tuck
      pony.rotation.z=yaw*.35+.06*sin(time*2)+.13*ride*sin(cadence)
    }
    for(let i=0;i<2;i++) {
      const s=signs[i], leg=limbs[i], p=pedals[i].position
      p.set(s*.139,crankY+s*crankR*sin(cadence),crankZ+s*crankR*cos(cadence))
      leg.shoe.position.copy(p)
      leg.shoe.rotation.set(-.09*s*cos(cadence),0,0)
      ankle.set(0,.092,.022).applyQuaternion(leg.shoe.quaternion).add(p)
      hip.copy(leg.hip).applyQuaternion(torso.quaternion).add(torso.position)
      chain(hip,ankle,leg.legBend,.355,.355,leg.thigh,leg.calf)
      localPoint(shoulder,torso,s*.166,1.199,.055)
      wrist.copy(leg.wristOffset).applyQuaternion(steerRoot.quaternion).add(steerRoot.position)
      chain(shoulder,wrist,leg.armBend,.239,.25,leg.upper,leg.fore)
    }
    if(stance>0){
      // Blend the two IK solutions for the low step-through. The inside
      // foot clears the chain guard before the rider plants both feet.
      const stepOver=sin(stance*pi)
      for(const {part,pos,rot,scale} of pose){
        part.position.lerp(pos,weight)
        part.quaternion.slerp(rot,weight)
        part.scale.lerp(scale,weight)
        if(part===torso)part.position.y+=stepOver*.037
        const inner=limbs[side>0?1:0]
        if(part===inner.shoe)part.position.y+=stepOver*.146
        if(part===inner.calf)part.position.y+=stepOver*.08
      }
    }
  }
  setStyle()
  return {root,setStyle,setWalking,update}
}
