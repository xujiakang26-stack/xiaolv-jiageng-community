// 嘉庚学院图书馆 · 三层中庭。校方资料和场景取舍见 docs/library.md。
import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {batch, makeCanvas, rng, TAU} from './geometry.js'

export function createLibrary(){
  const scene=new T.Scene(), rand=rng(3103)
  scene.background=new T.Color(0xcbe9ff)
  scene.fog=new T.Fog(0xfff5e6,26,68)
  const sun=new T.DirectionalLight(0xffefcf,1.95)
  sun.position.set(15,33,-9)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera,{top:30,bottom:-30,left:-31,right:31,near:.5,far:84})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.018
  sun.shadow.bias=-.0002
  const bounce=new T.HemisphereLight(0xfafaff,0xf0ece9,2.15)
  const outside=new T.MeshLambertMaterial()
  scene.add(sun,sun.target,bounce)
  const {box,add,ball,stick,done,basic}=batch(scene)
  const glow=new T.MeshBasicMaterial(), flat=new T.PlaneGeometry(1,1)
  const lit=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,0,glow,false)
  const arch=0xf8f4e9, stone=0xd7d4cd, iron=0x29343a, walnut=0x57372d,
    brick=0xc76a50, rail=0x48352e
  const solids=[]
  const obstacle=(x,z,w,d,low=false)=>solids.push({x,z,w:w/2,d:d/2,low})
  // Keep the raised viewpoint free to swing across the edge of the atrium.
  function blocked(x,z,camera=false){
    const r=camera ? .16 : .32
    if(Math.abs(x)>23-r||Math.abs(z)>20-r)return true
    if(!camera && Math.abs(x)<9+r && z>2-r && z<15+r)return true
    return solids.some(o=>(!o.low||!camera)&&Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r)
  }
  const points=[
    {x:0,z:-4,name:'挑高中庭',text:'图书馆于 2005 年正式开放。站在三楼中庭，抬头能看到拱形顶棚，转身可以俯瞰下方的弧形台阶。'},
    {x:-4,z:-8,name:'中庭展区',text:'嘉庚学院建校二十周年时，这里曾展出 84 组摄影作品。眼前的校园风景是为本次漫游绘制的插画。'},
    {x:13,z:0,name:'开架书库',text:'这里实行全开架借阅。顺着木架端头的架号往里走，看看书脊下方那排白色的索书标签。'},
    {x:20,z:6,name:'窗边阅览区',text:'翻开学校的图书馆影集，窗旁是一片浓绿。挑一个靠窗的蓝椅，等树影移上桌面。'}
  ]
  const spawn={x:0,z:-1.15,yaw:0}
  const labels=new Map(), materials=new Map()
  function panel(x,y,z,w,h,tex,angle=0){
    if(!materials.has(tex))materials.set(tex,new T.MeshBasicMaterial({map:tex}))
    add(flat,x,y,z,w,h,1,0xffffff,angle,materials.get(tex),false)
  }
  function caption(main,sub,bg='#28574c',fg='#fffae9'){
    const key=[main,sub,bg,fg].join('|')
    if(labels.has(key))return labels.get(key)
    const label=makeCanvas(main.includes('学院')||main.includes('中 庭')?1730:768,216,(g,w,h)=>{
      g.fillStyle=bg;g.fillRect(0,0,w,h)
      g.fillStyle=fg;g.textAlign='center'
      g.font='bold 82px sans-serif';g.fillText(main,w/2,107,w-44)
      g.font='bold 34px sans-serif';g.fillText(sub,w/2,174,w-32)
    })
    labels.set(key,label)
    return label
  }
  // Tile texture includes broad strips of bounced light under the atrium roof.
  function paving(dark){
    const tile=makeCanvas(512,512,(g,w,h)=>{
      g.fillStyle=dark?'#434447':'#e6dfd2';g.fillRect(0,0,w,h)
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        g.fillStyle='rgba(255,246,221,'+rand()*.08+')'
        g.fillRect(i*128+1,j*128+1,126,126)
        g.strokeStyle='#27110b26';g.lineWidth=1.6
        g.strokeRect(i*128,j*128,128,128)
      }
      for(let i=0;i<6800;i++){
        g.fillStyle=rand()<.5?'#ffffff12':'#514b3d10'
        g.fillRect(rand()*w,rand()*h,1+rand()*2,1)
      }
      const strip=g.createLinearGradient(0,0,w,55)
      for(const [pos,a] of [[0,0],[.31,.02],[.43,.085],[.5,.05],[.67,.02],[1,0]])
        strip.addColorStop(pos,'rgba(255,251,230,'+a+')')
      g.fillStyle=strip;g.fillRect(0,0,w,h)
    })
    return new T.MeshPhongMaterial({map:tile,specular:0x685440,shininess:30})
  }
  const charcoal=paving(true),ivory=paving(false)
  function slab(x,y,z,w,d,m=ivory){
    const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/4,uv.getY(i)*d/4)
    const surf=new T.Mesh(g,m)
    surf.receiveShadow=true;surf.position.set(x,y,z);surf.rotation.x=-Math.PI/2;scene.add(surf)
    box(x,y-.29,z,w,.57,d,arch,0,basic,false)
  }
  slab(0,0,-9,18,22,charcoal)
  slab(0,0,17.5,18,5)
  slab(0,-4.2,0,18,40,charcoal)
  box(0,-2.17,2,18,4.3,.15,stone,0,basic,false)
  box(0,-2.17,15,18,4.3,.15,stone,0,basic,false)
  for(const z of [10.74,14.66])box(0,-4.18,z,18,.025,.15,stone)
  for(const x of [-8.84,-5.8,0,5.8,8.84])box(x,-4.18,8.5,.16,.025,13,stone)
  // A single small, softened planar reflection covers the black stone floor.
  // Use the static specular tile alone on touch devices and in economy mode.
  if(typeof matchMedia==='function' && !matchMedia('(pointer: coarse)').matches){
    const mirror=new Reflector(new T.PlaneGeometry(18,22),{
      textureWidth:384,textureHeight:256,multisample:0,clipBias:.001,
      shader:{...Reflector.ReflectorShader,fragmentShader:`
        uniform sampler2D tDiffuse;
        varying vec4 vUv;
        void main(){
          vec2 p=vUv.xy/vUv.w;
          vec2 a=vec2(0.003,0.);
          vec2 b=vec2(0.,0.007);
          vec3 c=texture2D(tDiffuse,p).rgb*0.4+
            (texture2D(tDiffuse,p-a-b).rgb+texture2D(tDiffuse,p+a-b).rgb+
            texture2D(tDiffuse,p+b-a).rgb+texture2D(tDiffuse,p+b+a).rgb)*0.15;
          gl_FragColor=vec4(c,0.26);
          #include <colorspace_fragment>
        }`}
    })
    mirror.position.set(0,.002,-9)
    mirror.rotation.x=-Math.PI/2
    mirror.material.transparent=true
    mirror.material.depthWrite=false
    mirror.getRenderTarget().texture.type=T.UnsignedByteType
    mirror.renderOrder=-3
    scene.onBeforeRender=(renderer,_,camera)=>{mirror.visible=camera!==mirror.camera&&renderer.shadowMap.enabled}
    const reflect=mirror.onBeforeRender.bind(mirror),previous=new T.Vector3(),orientation=new T.Quaternion()
    let last=-100,cam,fov,aspect
    mirror.onBeforeRender=(renderer,scene,camera)=>{
      const time=scene.userData.clock
      if(!camera.view?.enabled&&cam===camera&&camera.fov===fov&&camera.aspect===aspect&&time-last<.075&&previous.distanceToSquared(camera.position)<.09&&orientation.angleTo(camera.quaternion)<.025)return
      reflect(renderer,scene,camera)
      previous.copy(camera.position);orientation.copy(camera.quaternion)
      last=time;cam=camera;fov=camera.fov;aspect=camera.aspect
    }
    scene.add(mirror)
  }
  for(let z of [-15,-10,-5,0,2])box(0,.002,z,18,.006,.17,stone)
  for(let x of [-8.8,-5.56,5.56,8.8])box(x,.002,-9,.17,.006,22,stone)
  const shaft=new T.CylinderGeometry(1,1,1,20)
  const moss=[0x326041,0x47683c,0x6f9245,0xa0ad57]
  function plant(x,y,z,scale=1){
    add(shaft,x,y+.32*scale,z,.31*scale,.64*scale,.31*scale,0xc5a07b)
    add(shaft,x,y+.6*scale,z,.34*scale,.09*scale,.34*scale,arch)
    for(let i=0;i<16;i++){
      let a=i*2.4,s=.15+rand()*.38
      ball(x+Math.cos(a)*s*scale,y+(.96+rand()*.4)*scale,z+Math.sin(a)*s*scale,.13*scale,.38*scale,.13*scale,moss[i%4],[0,-a,-s*2.4,'YXZ'])
    }
    if(y===0)obstacle(x,z,.68*scale,.68*scale)
  }
  function guard(x,y,z,n,alongZ=false){
    const bar=(h,t,c)=>box(x,y+h,z,alongZ?t:n,t,alongZ?n:t,c)
    bar(1.06,.093,rail)
    for(let h=.16;h<=.91;h+=.18)bar(h,.026,iron)
    let count=Math.ceil(n/1.46)
    for(let i=0;i<=count;i++){
      const off=n*(i/count-.5)
      box(x+(alongZ?0:off),y+.53,z+(alongZ?off:0),.058,1.06,.058,iron)
    }
  }
  function vines(x,y,z,side){
    box(x,y+.24,z,.48,.43,3.7,stone)
    box(x,y+.76,z,.12,.72,3.46,brick)
    for(let i=0;i<19;i++){
      const drop=.15+rand()**3*1.38
      const p=z-1.65+i*.18
      ball(x-side*.19,y+.48,p,.19,.18,.19,moss[i%4])
      for(let j=0;j<drop;j+=.124)
        ball(x-side*.32,y+.44-j,p+Math.cos(j*8)*.06,.062,.117,.096,moss[(i+Math.floor(j*5))%4],.3,basic,false)
    }
  }
  // The open side galleries continue above and below the playable landing.
  const glint=new T.MeshBasicMaterial({transparent:true,opacity:.085,depthWrite:false,color:0x90c7e1})
  for(const side of [-1,1]){
    for(let z=-15;z<=15;z+=5){
      box(9.25*side,4.3,z,.62,17.2,.66,arch,0,basic,false)
      box(9.25*side,1.18,z,.74,2.36,.78,stone)
      for(let k=-2;k<=2;k++)box(8.87*side,1.1,z+k*.14,.073,2.12,.057,arch)
      for(let y of [0.1,2.3,2.46,4.17,8.38,12.57])
        box(9.25*side,y,z,.95,.16,.99,arch)
      obstacle(9.25*side,z,.92,.92)
      if(z<15)for(const h of [-4.2,0,4.2,8.4]){
        if(h>0||h===0&&z>=0)guard(9.15*side,h,z===0&&h===0?3.5:z+2.5,z===0&&h===0?2.8:4.8,true)
        if((h>0||h===0&&z>=0)&&((z/5+Math.round(h/4.2))%2===0))vines(8.98*side,h,z+2.5,side)
        for(let x of [12.3,17.4,21.8])lit(x*side,h+3.53,z+2.5,.42,.08,2.3,0xfff9dd)
      }
    }
    // Blue-green light through full-height glazing and a canopy of trees.
    for(let i=0;i<57;i++){
      const z=rand()*52-26,y=rand()*10-6
      const x=side*(26+rand()*6)
      stick(x,y-4.1,z,.21,7,.21,0x7a6552)
      ball(x,y,z,2.8,2.2,2.6,[0x65975a,0x90b763,0x597e51,0xa7c173][i%4],rand(),outside,false)
    }
    for(let i=0;i<6;i++)ball(49*side,-19,i*14-35,15,23+rand()*12,18,0x729b9f,0,basic,false)
    for(let y of [-4.2,0,4.2,8.4]){
      slab(16*side,y,0,14,40)
      box(23*side,y+.35,0,.22,.7,40,arch)
      box(23*side,y+3.4,0,.22,.5,40,arch)
      for(let h of [.71,2.55,3.16])box(23*side,y+h,0,.18,.079,40,iron)
      for(let z=-20;z<=20;z+=1.25)box(23*side,y+1.91,z,.16,2.56,.065,iron)
      add(flat,23*side,y+1.9,0,40,2.5,1,0xffffff,-side*Math.PI/2,glint,false)
    }
    box(16*side,12.32,0,14,.56,40,arch,0,basic,false)
    box(23*side,6.07,0,.12,.24,40,iron)
    for(const end of [-1,1]){
      obstacle(5.5*side,19.79*end,1.64,.53)
      box(15.25*side,4.27,end*20.15,15.5,17.2,.32,arch)
      box(6.24*side,4.27,end*20.132,4.8,17.2,.32,brick)
      for(let y of [0,4.2,8.4]){
        box(5.5*side,y+1.14,end*19.88,1.64,2.28,.26,walnut)
        box(5.5*side,y+1.12,end*19.7,1.48,2.24,.14,0x966149)
        box(5.5*side,y+1.55,end*19.59,1.12,.7,.08,0x5f777d)
        lit(5.5*side,y+2.5,end*19.66,.56,.19,.14,0xa0e1bb)
      }
    }
  }
  for(let end of [-1,1]){
    for(let y of [4.2,8.4]){
      slab(0,y,17.5*end,18,5)
      guard(0,y,end*15,18)
      box(0,y+.72,end*14.91,6.6,.74,.15,brick)
      for(let x=-3;x<=3;x+=.22)ball(x,y+.32,end*14.77,.19,.21,.19,moss[Math.floor(rand()*4)])
    }
    for(let x=-4;x<=4;x++)box(x,4.27,end*20.1,.076,17.2,.17,iron,0,basic,false)
    for(let h=-4.2;h<12.5;h+=2.1)box(0,h,end*20.07,8,.095,.16,iron)
    for(let i=0;i<42;i++)ball(rand()*14-7,rand()*4-1,(25+rand()*6)*end,1.6,2,1.6,[0x7f9957,0x88b26d,0x95b655,0x658349][i%4],0,outside,false)
    box(0,-4.38,end*20.24,8,.22,.32,stone)
    box(0,12.36,end*17.5,18,.52,5,arch,0,basic,false)
  }
  guard(0,0,2,18)
  guard(0,0,15,18)
  for(const side of [-1,1]){
    // Paired stairs: the ascending ones are scenery above the walkable floor.
    const steps=(x,y,z,w,run)=>{
      const rise=4.2
      for(let i=0;i<24;i++){
        const h=(i+1)*rise/24
        const center=z-(i+.5)*run/24
        box(x,y+h-.14,center,w,.28,run/24+.002,iron)
        box(x,y+h,center+run/48,w,.026,.044,0xd0bf9f)
      }
      for(const edge of [-1,1]){
        const u=x+edge*(w/2-.06)
        for(let i=0;i<=8;i++)box(u,y+i*rise/8+.54,z-i*run/8,.056,1.06,.056,iron)
        for(const h of [.44,.74,1.08]){
          const thickness=h>1 ? .10 : .037
          box(u,y+rise*.5+h,z-run*.5,thickness,thickness,Math.hypot(rise,run),h>1?rail:iron,[Math.atan2(rise,run),0,0])
        }
      }
    }
    steps(7.46*side,0,-7.5,2.66,7.5)
    obstacle(7.46*side,-11.23,2.74,7.66)
    box(7.46*side,.015,-7,2.64,.024,.89,0xb34e3d)
    // The broad stone flights and the narrow escalators are separate runs.
    // Both remain behind the landing guard and outside walkable space.
    steps(6.03*side,-4.2,10,2.07,8)
    box(6.03*side,-4.176,10.49,2.04,.05,1,0xb34e3d)
    const x=8.23*side, pitch=Math.atan2(4.2,8), half=Math.hypot(4.2,8)
    const slope=(x,y,w,h,c)=>box(x,y-2.1,6,w,h,half,c,[pitch,0,0],basic,false)
    slope(x,-.22,1.33,.38,0x616769)
    for(let j=0;j<32;j++){
      const y=-4.2+(j+1)*4.2/32,z=10-(j+.5)*.25
      box(x,y-.089,z,1,.181,.253,0x3b4245,0,basic,false)
      box(x,y,z+.12,.96,.018,.017,0xccc49d,0,basic,false)
    }
    for(const dir of [-1,1]){
      const railX=x+dir*.571
      slope(railX,.081,.163,.261,0x8b9492)
      slope(railX,.548,.051,.627,0x819591)
      slope(railX,.867,.119,.075,0x202625)
      for(const j of [0,1]){
        box(railX,.479-4.2*j,2+8*j,.077,.78,.18,0x535d5c)
        ball(railX,.771-4.2*j,2+8*j,.083,.12,.151,0x2e3335)
      }
    }
    box(x,-4.175,10.49,1.23,.05,.73,0xbe422e)
    for(let j=0;j<8;j++){
      const z=2.8+j*.93,y=-.525*(z-2)
      box(7.31*side,y+.18,z,.43,.41,.53,0xe3d7bd,0,basic,false)
      for(let k=0;k<7;k++){
        const a=k*2.4+.7*j
        ball(7.31*side+.143*Math.cos(a),y+.481,z+.174*Math.sin(a),.077,.246,.096,moss[(j+k)%4],[0,-a,-.64,'YXZ'],basic,false)
      }
    }
    for(let y of [0,4.2,8.4])plant(3.2*side,y,-16.1)
    plant(side*5.4,0,.77,1.1);plant(side*9.81,0,-17,1.29)
  }
  for(let i=0;i<10;i++){
    const r=25-i*.79,h=.416
    const geo=new T.CylinderGeometry(r,r,h,32,1,false,-Math.asin(4.85/r),2*Math.asin(4.85/r))
    add(geo,0,-4.2+i*h+h/2,-15,1,1,1,i===5?iron:0xe7dfcf)
    // Small books on the lower curved display tiers.
    if(i<=4)for(let k=-5;k<=5;k++){
      const a=k*.034,x=(r-.44)*Math.sin(a),z=(r-.44)*Math.cos(a)-15,y=-4.2+(i+1)*h
      box(x,y+.03,z,.42,.055,.325,arch,a)
      box(x,y+.134,z,.206,.258,.042,[0x435d60,0xc5844a,0xaf634c,0x758170][(i+k+8)%4],[-.22,a,0,'YXZ'])
      box(x,y+.181,z+.034,.151,.028,.01,arch,a)
    }
  }
  // Barrel-vaulted fabric roof with repeated transverse steel trusses.
  for(let end of [-1,1])box(0,12.96,15.12*end,18,1.51,.18,stone,0,basic,false)
  const roof=x=>12.35+(1-x*x/81)*1.2
  for(let i=0;i<24;i++){
    const a=i*.75-9,b=a+.75,u=new T.Vector3(a,roof(a),0),v=new T.Vector3(b,roof(b),0)
    add(shaft,(a+b)/2,roof((a+b)/2),0,.427,30,.21,0xf8f4ee,[Math.PI/2,0,0],basic,false)
    for(let z=-15;z<=15;z+=5){
      u.setZ(z);v.setZ(z)
      box((a+b)*.5,(u.y+v.y)*.5-.32,z,u.distanceTo(v)+.02,.16,.17,0x777977,[0,0,Math.atan2(v.y-u.y,b-a)],basic,false)
    }
  }
  // Lightweight truss chords and lattice webs under the barrel vault.
  // The repeated, scalloped shades read clearly against the skylight.
  for(let z=-15;z<=15;z+=5)for(let i=-9;i<9;i++){
    const y=roof(i)-.686,h=roof(i+1)-.686
    box(i+.5,(y+h)*.5,z,Math.hypot(1,h-y),.071,.091,0x84908e,[0,0,Math.atan2(h-y,1)],basic,false)
    const lift=h-y+(i%2?.321:-.321)
    box(i+.5,(y+h)*.5+.17,z,Math.hypot(1,lift),.04,.066,0xb4b7ad,[0,0,Math.atan2(lift,1)],basic,false)
  }
  for(const side of [-1,1]){
    for(const y of [4.2,8.4]){
      for(let x=-8;x<=8;x+=2)lit(x,y-.594,16.47*side,.33,.044,1.98,0xfff6de)
      box(0,y-.527,14.98*side,18,.113,.109,0xa4a29a,0,basic,false)
      box(0,y-.108,14.98*side,18,.119,.097,stone,0,basic,false)
      for(const s of [-1,1]){
        box(5.9*s,y+.482,15.11*side,3.9,.93,.38,0xb7563d)
        for(let k=-5;k<=5;k++)ball(5.9*s+k*.323,y+.897,14.87*side,.212,.152,.163,moss[(k+5)%4],0,basic,false)
      }
    }
    for(const y of [0,4.2,8.4]){
      box(side*8.99,y-.17,0,.126,.18,30,0xb6b4ad,0,basic,false)
      box(side*8.99,y-.51,0,.169,.126,30,0xa8a7a1,0,basic,false)
    }
  }
  // Overhead casing and ventilation grilles frame the skylight.
  for(const side of [-1,1]){
    for(let i=-3;i<3;i++){
      const p=i*5+2.5
      box(9.18*side,11.83,p,.3,.91,4.42,iron,0,basic,false)
      for(let k=-3;k<=3;k++)box(9.024*side,11.83+k*.115,p,.016,.032,4.42,0x878989,0,basic,false)
    }
    for(let z=-15;z<=15;z+=5)box(9.04*side,12.03,z,.8,.7,.8,arch,0,basic,false)
    box(8.5*side,12.03,0,.11,.11,30,stone,0,basic,false)
    for(let x of [-5.85,5.85]){
      box(x,11.68,14.84*side,5.39,.84,.15,iron,0,basic,false)
      for(let k=-3;k<=3;k++)box(x,11.68+k*.115,14.76*side,5.39,.028,.02,0x878989,0,basic,false)
    }
    box(0,11.68,14.84*side,5.51,.84,.15,iron,0,basic,false)
    for(let k=-3;k<=3;k++)box(0,11.68+k*.115,14.76*side,5.51,.028,.02,0x878989,0,basic,false)
  }
  // Two reusable bookcase faces. Each book has its own spine, call label and
  // height. The continuous bitmap is recessed between actual wooden shelves.
  const bindings=['#dfd7c0','#7c8e84','#b09a85','#607881','#a7543d','#aaa488','#40606c','#d8bea1','#816a60','#657688','#eaddc9','#647d6b','#5d4745']
  function spines(){
    return makeCanvas(1536,768,(g,w,h)=>{
      g.fillStyle='#281c1b';g.fillRect(0,0,w,h)
      const titles=['古 建','版 式','南 洋','设 计','图 说','东 南','川 海','文 学','EN','山 水','艺 术','风 景','研 究']
      for(let row=0;row<6;row++){
        const y=(row+1)*128-2
        for(let x=0;x<w;){
          const size=9+Math.floor(rand()*19),height=83+Math.floor(rand()*35)
          let c=bindings[Math.floor(rand()*bindings.length)]
          g.fillStyle=c;g.fillRect(x,y-height,size,height)
          g.fillStyle='#ffffff30';g.fillRect(x+2,y-height,2,height)
          g.fillStyle='#00000034';g.fillRect(x+size-2,y-height,2,height)
          g.fillStyle=parseInt(c.slice(1,3),16)<152?'#efe3cc':'#432e2c'
          g.fillRect(x+2,y-height+6,size-4,2)
          g.fillRect(x+2,y-9,size-4,1)
          const t=titles[Math.floor(rand()*titles.length)]
          g.font='bold '+Math.min(18,size-3)+'px sans-serif';g.textAlign='center'
          g.fillText(t[0],x+size/2,y-height+26)
          g.fillText(t.at(-1),x+size/2,y-height+47)
          g.fillStyle='#fff9e7';g.fillRect(x+1,y-26,size-2,14)
          g.fillStyle='#74645d';g.fillRect(x+3,y-22,size-6,2)
          g.fillRect(x+3,y-18,Math.max(2,size-9),1)
          x+=size+1
          if(rand()<.039)x+=Math.floor(rand()*23)
        }
      }
    })
  }
  const facings=[0,1].map(()=>new T.MeshLambertMaterial({map:spines()}))
  const shelfPlate=['001','004','008','026','045','091','142'].map(v=>{
    const map=makeCanvas(512,324,(g,w,h)=>{
      g.fillStyle='#f8e9bb';g.fillRect(0,0,w,h)
      g.fillStyle='#aec379';g.fillRect(0,251,w,73)
      g.fillStyle='#3c4330';g.textAlign='center'
      g.font='bold 45px sans-serif';g.fillText('嘉庚学院图书馆',w/2,67)
      g.font='bold 112px sans-serif';g.fillText('03 - '+v,w/2,198)
      g.font='bold 32px sans-serif';g.fillText('L I B R A R Y     /     3 F',w/2,301)
    })
    return new T.MeshBasicMaterial({map})
  })
  function stack(x,y,z,index){
    box(x,y+1.122,z,5.06,2.225,.58,walnut)
    for(const s of [-1,1]){
      add(flat,x,y+1.155,z+s*.302,5,2.04,1,0xffffff,s<0?Math.PI:0,facings[(index+(s===1?1:0))%2],false)
      if(!y)add(flat,x+2.561*s,y+1.64,z,.455,.307,1,0xffffff,s*Math.PI/2,shelfPlate[index%7],false)
    }
    for(let p=-2;p<=2;p++)box(x+p*1.26,y+1.13,z,p%2===0 ? .078 : .054,2.26,.742,walnut)
    box(x,y+.088,z,5.14,.176,.748,0x382725)
    box(x,y+2.23,z,5.15,.09,.772,walnut)
    if(!y){
      obstacle(x,z,5.15,.776)
      for(let j=1;j<6;j++)box(x,.135+j*.34,z,5.06,.039,.71,0x442c23)
    }
  }
  function desk(x,y,z,details){
    box(x,y+.728,z,2.82,.078,1.18,0xd7ad79)
    box(x,y+.681,z,2.77,.046,1.13,0x945e45)
    for(let s of [-1,1]){
      box(x+s*1.25,y+.344,z,.074,.68,1.05,0xb7b3ac)
      box(x+s*1.25,y+.04,z,.19,.075,1.15,0x68696b)
      for(let i of [-1,1]){
        const u=x+i*.68,v=z+s*(.82+rand()*.17)
        const c=[0x417797,0x3a708e,0x49759b,0x5586ac][Math.floor(rand()*4)]
        box(u,y+.448,v,.46,.069,.432,c)
        box(u,y+.747,v+s*.213,.46,.274,.055,c,[-s*.09,0,0])
        if(!details){
          box(u,y+.215,v,.094,.43,.135,iron)
          box(u,y+.05,v,.4,.09,.35,iron)
          continue
        }
        for(let k of [-1,1]){
          box(u+k*.186,y+.39,v+s*.193,.029,.771,.03,0x8b8f91)
          box(u+k*.186,y+.207,v-s*.157,.029,.423,.03,0x8b8f91)
        }
      }
    }
    if(!y)obstacle(x,z,2.88,2.31,true)
    if(!details)return
    // Books, page folds and stationery on a few seats.
    const a=x+.52,b=z+.33
    for(let s of [-1,1]){
      box(a+s*.089,y+.775,b,.18,.014,.234,0x517f76)
      box(a+s*.086,y+.791,b,.17,.029,.22,arch,[0,0,s*.071])
      for(let j=-4;j<=4;j++)box(a+s*.086,y+.806,b+j*.017,.126,.002,.003,0x968980,[0,0,s*.071])
    }
    box(a+.252,y+.776,b,.015,.015,.169,0xa04738,.25)
    if(rand()>.45){
      box(x-.59,y+.785,z-.27,.412,.028,.268,0x999da8)
      box(x-.59,y+.92,z-.12,.41,.28,.022,iron,[.12,0,0])
      box(x-.59,y+.918,z-.135,.378,.251,.008,0x7a939f,[.12,0,0])
    }else{
      for(let n=0;n<3;n++)box(x-.57,y+.791+n*.04,z-.28,.193,.04,.27,[0x7f4a39,0xfef3d3,0x476a81][n],rand()*.25)
    }
    if(rand()>.42){
      stick(x-.18,y+.882,z-.26,.047,.226,.047,0xc4b17a)
      stick(x-.18,y+1.008,z-.26,.049,.034,.049,0x40554b)
    }
  }
  for(const side of [-1,1]){
    const wing=side*16.45
    for(let i=0;i<10;i++){
      for(let h of [0,4.2,8.4,-4.2]){
        stack(wing,h,i*3-13.5,i)
      }
    }
    for(const z of [-12.5,-7.5,-2.5,2.5,7.5,12.5]){
      for(const y of [0,4.2,8.4,-4.2]){
        desk(side*11.81,y,z,!y)
        if(!y)desk(side*21.08,y,z,true)
      }
    }
    plant(side*22.37,0,0,1.17)
    plant(side*22.37,0,15.45)
    plant(side*22.37,0,-15.45,1.21)
    // The suspended signs face the main aisle.
    for(let k of [-1,1]){
      const z=k*5
      box(side*12.29,2.76,z,3.3,.83,.092,0x364d42)
      for(let f of [-1,1])box(side*12.29+f*1.12,3.397,z,.024,.49,.024,iron)
      for(let face of [-1,1])panel(side*12.29,2.76,z+face*.052,3.12,.785,
        k<0?caption('开 架 书 库','3 F   /   OPEN STACKS'):caption('阅 览 区','3 F   /   READING AREA'),face<0?Math.PI:0)
    }
  }
  panel(0,3.90,-14.90,5.98,.58,caption('厦门大学嘉庚学院图书馆','XIAMEN UNIVERSITY TAN KAH KEE COLLEGE LIBRARY','#803c2e'))
  panel(0,3.90,14.90,5.75,.58,caption('三 楼 中 庭','3 F    /    ATRIUM','#803c2e'),Math.PI)
  // A small reading alcove across from the gallery.
  const levelSign=makeCanvas(192,256,(g,w,h)=>{
    g.fillStyle='#28574c';g.fillRect(0,0,w,h);g.fillStyle='#f5e4c1'
    g.textAlign='center';g.font='bold 105px sans-serif';g.fillText('3F',96,134)
    g.font='bold 29px sans-serif';g.fillText('阅 览 区',96,196)
  })
  for(const s of [-1,1]){
    box(5.9*s,.216,16.94,4.13,.41,1.02,0x674135)
    box(5.9*s,.698,16.56,4.13,1,.24,0xaa5544)
    for(let i=-1;i<=1;i++){
      box(5.9*s+1.281*i,.473,17.06,1.26,.206,.86,0xb95d46)
      box(5.9*s+1.281*i,.818,16.68,1.26,.685,.242,0xc2654d,[-.109,0,0])
    }
    for(let arm of [-1,1])box(5.9*s+arm*1.956,.681,16.96,.241,.64,1.038,0x9e503d)
    obstacle(5.9*s,16.94,4.16,1.12,true)
    plant(2.94*s,0,16.9)
    // Level markers face the atrium from the side columns.
    for(let z of [-5,5]){
      box(9.25*s,2.73,z+.388,.598,.817,.082,0x33554a)
      panel(9.25*s,2.73,z+.436,.588,.803,levelSign)
    }
  }
  // Student exhibition. Both illustrations are drawn at runtime, independent
  // of the photographs used for reference.
  function artwork(bridge){
    return makeCanvas(512,672,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,465)
      grad.addColorStop(0,bridge?'#dd7470':'#46999c')
      grad.addColorStop(1,bridge?'#fcedb0':'#f7ecc7')
      g.fillStyle=grad;g.fillRect(0,0,w,h)
      const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
      const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
      circle(386,174,65,'#fff6c7')
      g.fillStyle='#fffade';g.textAlign='left';g.font='bold 47px serif'
      g.fillText(bridge?'霞光过桥':'红瓦映晴',32,70)
      g.font='19px sans-serif';g.fillText(bridge?'02     THE MOON BRIDGE':'01     CAMPUS SQUARE',32,107)
      for(let i=0;i<9;i++)circle(rand()*w,465,60+rand()*95,bridge?'#a26056':'#80a37f')
      rect(0,468,w,210,bridge?'#476966':'#f4ce97')
      if(bridge){
        for(let i=0;i<104;i++)rect(rand()*w,474+rand()*192,12+rand()*72,2+rand()*4,'#fedca85a')
        for(let x=0;x<w;x+=2){
          let y=446-Math.sin(x/w*Math.PI)*84
          rect(x,y,3,24,'#5d342a')
          rect(x,y-34,3,6,'#c7704a')
          if(x%32===0)rect(x,y-46,8,95,'#7a3f2d')
        }
      }else{
        for(let i=-2;i<=2;i++){
          const x=204+i*106,y=i===0?195:345
          rect(x,y,104,506-y,'#f6edcc')
          for(let j=0;j<4;j++)for(let k=y+25;k<488;k+=26)rect(x+j*23+11,k,13,18,'#496065')
          rect(x-5,y-3,115,15,'#9d462d')
          rect(x+4,y-21,96,19,'#c45532')
          rect(x+12,y-26,82,6,'#783828')
        }
        rect(0,505,w,12,'#bd8554')
        for(let i=0;i<14;i++)circle(i*44,511,12+rand()*15,'#42634a')
        for(let i=0;i<3;i++)rect(0,576+i*21,w,12,'#fff2d3')
      }
    })
  }
  for(let s of [-1,1]){
    const x=s*4.28,z=-9.24
    for(let i of [-1,1]){
      box(x+i*.68,.037,z,.11,.069,.91,iron)
      box(x+i*.68,1.26,z,.057,2.46,.067,iron)
    }
    box(x,1.52,z,1.56,2.02,.088,walnut)
    box(x,1.52,z,1.49,1.95,.099,0xfbf5df)
    panel(x,1.578,z+.055,1.32,1.714,artwork(s>0))
    panel(x,1.52,z-.055,1.32,.405,caption('漫游嘉庚','CAMPUS  PRINTS   /   03'),Math.PI)
    obstacle(x,z,1.58,.91)
  }
  // Baked contact gradients keep furnishings grounded on low-power devices.
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:makeCanvas(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#301d1590');grad.addColorStop(.52,'#301d1544');grad.addColorStop(1,'#301d1500')
    g.fillStyle=grad;g.fillRect(0,0,128,128)
  })})
  for(const o of solids){
    if(o.d>2||o.w<.5&&o.d>.6)continue
    add(flat,o.x,.012,o.z,o.w*2.6+.68,o.d*2.6+.74,1,0xffffff,[-Math.PI/2,0,0],shade,false)
  }
  // Soft, diagonal bands of afternoon light through the mullioned windows.
  const pool=makeCanvas(256,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,0)
    grad.addColorStop(0,'#fff4b900')
    grad.addColorStop(.24,'#fff4b9ab')
    grad.addColorStop(1,'#ffffcac2')
    g.transform(1,-.32,0,1,0,81)
    g.fillStyle=grad
    for(let k=0;k<3;k++)g.fillRect(0,k*53,256,46)
  })
  const light=new T.MeshBasicMaterial({transparent:true,map:pool,depthWrite:false,opacity:.55})
  for(let z=-18;z<18;z+=5)add(flat,20.54,.014,z,4.78,5.9,1,0xffffff,[-Math.PI/2,0,0],light,false)
  const specks=new Float32Array(210*3)
  for(let i=0;i<specks.length;i+=3){
    specks[i]=rand()*44-22;specks[i+1]=rand()*6+.4;specks[i+2]=rand()*34-17
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.BufferAttribute(specks,3))
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xffebbf,size:.027,opacity:.6,transparent:true,depthWrite:false}))
  scene.add(dust)
  done()
  let lastPhase=-1,shadowAt=-1
  sun.shadow.autoUpdate=false
  function update(time,phase=0){
    scene.userData.clock=time
    if(time-shadowAt>.075||lastPhase!==phase){sun.shadow.needsUpdate=true;shadowAt=time}
    dust.position.set(.3*Math.sin(time*.3),.23*Math.cos(time*.5),.09*Math.cos(time*.45))
    const late=phase===1||phase===3||phase===4
    const night=phase===5?1:phase===2?.68:phase===1?.28:0
    light.opacity=(.54+.063*Math.sin(time*.39))*(1-night)*(late?.68:1)
    if(lastPhase===phase)return
    lastPhase=phase
    scene.background.set([0xcbe9ff,0xffcd95,0x6e82af,0xffdeb4,0xffedca,0x102849][phase]??0xcbe9ff)
    scene.fog.color.set(night>.5?0xa09084:late?0xf7dfc1:0xfff5e6)
    bounce.color.set(night>.5?0xffefd3:late?0xfff1e1:0xfafaff)
    bounce.intensity=2.11-.37*night
    sun.intensity=(late?1.45:1.95)*(1-.94*night)
    sun.color.set(late?0xffce8c:0xffefcf)
    outside.color.setScalar(1-.961*night)
    glint.opacity=.085+night*.12
  }
  return {scene,spawn,blocked,points,update}
}
