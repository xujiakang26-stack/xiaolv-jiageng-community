import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {canopy,contactShade} from './botany.js'
import {campus,Surface,TAU,clamp,rng,nearRoad,wet,inside,segDist} from './geometry.js'

const waterShader={
  name:'QixiaWater',
  uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null}},
  vertexShader:`uniform mat4 textureMatrix;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      reflected=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader:`uniform sampler2D tDiffuse,weather;
    uniform float clock,reflectMix,cloud,mist,night,dusk;
    uniform vec3 sunDir,halo,lakeTint,haze;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      vec3 toEye=cameraPosition-world;
      float r=length(toEye);
      vec3 v=toEye/r;
      vec2 p=world.xz;
      float t=clock;
      vec2 n1=texture2D(weather,p*vec2(.018,.024)+vec2(.0023,.0082)*t).rg-.5;
      vec2 n2=texture2D(weather,p.yx*vec2(.041,.029)+vec2(-.007,.004)*t).gr-.5;
      vec2 n3=texture2D(weather,p*vec2(.104,.093)+vec2(.012,-.004)*t).rg-.5;
      vec2 wind=(n1*.64+n2*.64+n3*.35)*(1.+.18*cloud-.33*mist-.25*night);
      // A long, oblique ripple crosses the smaller capillary waves.
      wind.y+=.055*sin(2.78*p.x+5.27*p.y+t*1.77+3.*n1.x);
      vec3 normal=normalize(vec3(.22*wind.x,1.,.21*wind.y));
      vec2 screen=reflected.xy/max(reflected.w,.0001);
      float ndv=max(.0,dot(normal,v));
      float reflectance=.23+.77*pow(1.-ndv,3.24);
      vec2 wobble=wind*vec2(.016,.037)*(.44+.7*(1.-abs(v.y)));
      vec2 uv=clamp(screen+wobble,.003,.997);
      vec3 reflection=haze*.56;
      if(reflectMix>0.){
        vec3 sampleColor=texture2D(tDiffuse,uv).rgb;
        sampleColor=mix(sampleColor,
          (texture2D(tDiffuse,uv+vec2(.001,.0019)).rgb+
          texture2D(tDiffuse,uv-vec2(.001,.0019)).rgb)*.5,.35);
        reflection=mix(reflection,sampleColor,reflectMix);
      }
      reflection*=vec3(.75,.87,.91);
      vec3 body=lakeTint*(.66+.24*wind.x+.23*wind.y);
      vec3 tint=mix(body,reflection,reflectance*.93);
      float glint=max(.0,dot(reflect(-v,normal),sunDir));
      float skyLight=1.-.72*cloud-.18*mist;
      tint+=halo*(.19*pow(glint,45.)+1.54*pow(glint,530.))*skyLight;
      float along=max(.0,dot(normalize(sunDir.xz),-normalize(v.xz+vec2(.00001))));
      float sunPath=pow(along,80.)*smoothstep(.18,.48,wind.y+.41*wind.x);
      tint+=skyLight*dusk*sunPath*vec3(1.,.5,.215)*smoothstep(.54,.94,1.-v.y);
      tint=mix(tint,haze,.52*mist*smoothstep(30.,230.,r));
      tint=mix(tint,haze,smoothstep(94.,640.,r)*.5);
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`
}

// Lakes at the same elevation share one planar reflection pass. Only the
// closest visible water body controls the update distance. Sloped ponds stay matte.
export function lakeBasins(root,B){
  const climate=root.parent.userData.atmosphere
  const small=climate.qualityLow.value,side=small?512:1088
  const lake=campus.waters[1]
  const level=campus.waters.filter((w,i)=>[0,1,2,3,4,5,8,9].includes(i))
  const hull=level.map(w=>new T.Shape(w.pts.map(([x,z])=>new T.Vector2(x,-z))))
  const mirror=new Reflector(new T.ShapeGeometry(hull),{
    shader:waterShader,textureWidth:side,textureHeight:side,multisample:0,clipBias:.000012
  })
  mirror.name='栖霞湖与沿岸水面 · 倒影'
  mirror.rotation.x=-Math.PI/2
  mirror.position.y=.004
  const params=mirror.material.uniforms
  for(const name of ['weather','sunDir','halo','clock','lakeTint','haze','night','cloud','mist','dusk'])params[name]=climate[name]
  params.reflectMix={value:0}
  const drawReflection=mirror.onBeforeRender.bind(mirror)
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const bounds=level.map(w=>new T.Box3().setFromPoints(w.pts.map(([x,z])=>new T.Vector3(x,0,z))).expandByScalar(.2))
  const prev=new T.Vector3(),view=new T.Quaternion(),sun=new T.Vector3()
  const target=mirror.getRenderTarget()
  const sizes=small?[320,448,side]:[384,672,side]
  let last=-100,lastCamera,lastFov=0,lastAspect=0,lastTier,lastWeather
  mirror.onBeforeRender=(renderer,scene,camera)=>{
    const p=camera.position,time=climate.clock.value,weather=climate.cloud.value
    let dist=Infinity
    params.reflectMix.value=0
    if((p.z>45&&p.y<14)||p.y<=.01||(renderer.getRenderTarget()&&renderer.getRenderTarget()!==scene.userData.photoPass))return
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const tier=scene.userData.renderTier
    const live=tier!=null&&!scene.userData.stillCapture&&!camera.view?.enabled
    const low=live&&tier===0,standard=live&&tier===1
    const far=low?122:standard?232:430,near=low?58:standard?138:250
    for(let i=0;i<bounds.length;i++){
      const box=bounds[i]
      if(!frustum.intersectsBox(box))continue
      let d=box.distanceToPoint(p)
      if(d>=dist||d>=far)continue
      if(low||standard){
        // A long curved lake's enclosing rectangle also contains entire streets.
        const pts=level[i].pts
        if(!inside(p.x,p.z,pts)){
          let shore=Infinity
          for(let k=0,j=pts.length-1;k<pts.length;j=k++)shore=Math.min(shore,segDist(p.x,p.z,pts[j],pts[k]))
          d=Math.hypot(shore,p.y)
        }
      }
      dist=Math.min(dist,d)
    }
    if(dist>=far)return
    params.reflectMix.value=1-clamp((dist-near)/(far-near))
    const size=live?sizes[tier]:side
    if(size!==target.width)target.setSize(size,size)
    // Keep the old projection and its texture as a pair. The water shader still
    // moves every frame. Cuts, turns, lighting changes and photographs redraw.
    if(live&&weather===lastWeather&&tier===lastTier&&camera===lastCamera&&time>=last&&lastAspect===camera.aspect&&
       sun.distanceToSquared(climate.sunDir.value)<.003){
      const move=p.distanceToSquared(prev),turn=view.angleTo(camera.quaternion),zoom=Math.abs(lastFov-camera.fov)
      const steady=move<.0001&&turn<.0004&&zoom<.01
      const age=steady?.15:low?.096:standard?(scene.userData.cinematic?.073:.048):0
      const tolerance=(low?1.15:standard?.64:.01)+Math.min(dist,135)*.012
      if(time-last<age&&move<tolerance*tolerance&&turn<(low?.063:.036)&&zoom<.85)return
    }
    drawReflection(renderer,scene,camera)
    prev.copy(p);view.copy(camera.quaternion);sun.copy(climate.sunDir.value)
    lastTier=live?tier:undefined
    lastCamera=camera;last=time;lastWeather=weather;lastFov=camera.fov;lastAspect=camera.aspect
  }
  root.add(mirror)
  const water=new Surface()
  for(const w of campus.waters)if(!level.includes(w))water.flat(w.pts,.003)
  water.build(root,new T.ShaderMaterial({
    uniforms:{...params,reflectMix:{value:0},textureMatrix:{value:new T.Matrix4()},tDiffuse:{value:climate.weather.value}},
    vertexShader:waterShader.vertexShader,fragmentShader:waterShader.fragmentShader,
    side:T.DoubleSide
  }))
  shore(root,B,lake.pts)
}



// A planted west bank, a cut stone kerb across the library apron, and a
// damp, feathered transition to the water. These follow the collision hull.
function shore(root,B,pts){
  const rand=rng(5122),pick=a=>a[(rand()*a.length)|0]
  const grasses=[0x829651,0xa79548,0x9bac59,0x779252,0x547546,0x879d3f]
  const stones=[0x81796c,0x857a66,0x625f52,0x957c66,0x6e6c5c,0x777974]
  const kerb=[0xc8b9a6,0xc5b39c,0xc6bba6,0xb3a995]
  const pebble=new T.IcosahedronGeometry(1,0),shadow=new Surface()
  const pos=[],col=[]
  const tri=(a,b,c,low,mid,high)=>{
    pos.push(...a,...b,...c)
    col.push(...low.toArray(),...mid.toArray(),...high.toArray())
  }
  function rush(x,z,h){
    const n=15+rand()*14
    for(let j=0;j<n;j++){
      const a=rand()*TAU,r=rand()*.45,size=h*(.52+rand()*.66),cs=Math.cos(a),sn=Math.sin(a)
      const u=x+cs*r,w=z+sn*r,tilt=size*(.17+.51*rand()),w1=.019+rand()*.028
      const a0=[u+w1*sn,-.05,w-w1*cs],a1=[u-w1*sn,-.05,w+w1*cs]
      const b0=[u+cs*tilt*.3+sn*w1,size*.64,w+sn*tilt*.3-cs*w1]
      const b1=[u+cs*tilt*.3-sn*w1,size*.64,w+sn*tilt*.3+cs*w1]
      const tip=[u+cs*tilt,size,w+sn*tilt]
      const base=new T.Color(pick(grasses)),tail=base.clone().multiplyScalar(.35),fade=base.clone().multiplyScalar(1.46)
      tri(a0,a1,b1,tail,tail,base)
      tri(a0,b1,b0,tail,base,base)
      tri(b0,b1,tip,base,base,fade)
      if(j===0&&rand()<.55){
        const ut=u+.17*cs,wt=w+.17*sn
        const d=new T.Color(0xe0be82),top=[ut+.1*cs,h*1.48,wt+.1*sn]
        tri(a0,a1,[ut,h*1.22,wt],tail,tail,base)
        for(let k=0;k<5;k++){
          const a=k*2.47,tx=Math.cos(a)*.04,tz=Math.sin(a)*.04
          tri([ut-tx,h*1.16,wt-tz],[ut+tx,h*1.19,wt+tz],top,base,d,d)
        }
      }
    }
  }
  for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],[m,k]=pts[(i+1)%pts.length]
    const length=Math.hypot(m-x,k-z)
    if(length<.05)continue
    const tx=(m-x)/length,tz=(k-z)/length,angle=-Math.atan2(tz,tx)
    const point=(s,d,y)=>[x+tx*s-tz*d,y,z+tz*s+tx*d]
    const terrace=Math.abs(x)<76&&z> -83
    const count=Math.ceil(length/(terrace?1.54:.86)),span=length/count
    const p0=point(0,-.18,.033),p1=point(length,-.18,.033)
    shadow.quad(p0,p1,point(length,1.14,.014),point(0,1.14,.014),[[0,0],[1,0],[1,1],[0,1]])
    shadow.quad(p0,p1,point(length,-1.98,-.034),point(0,-1.98,-.034),[[0,0],[1,0],[1,1],[0,1]])
    for(let j=0;j<count;j++){
      const s=span*(j+.5)
      let [px,,pz]=point(s,terrace?-.18:.26-rand()*.66,0)
      if(nearRoad(px,pz).d<.7)continue
      if(terrace){
        B.box(px,.05,pz,span+.025,.24,.57,0x8d8373,angle,undefined,false)
        B.box(px,.21,pz,span-.014,.1,.62,pick(kerb),angle,undefined,false)
        if(Math.abs(px)<14&&j%3===0){
          const [a,,b]=point(s,.5,0);rush(a,b,.24+rand()*.17)
        }
      }else{
        const size=.28+rand()*.49
        B.add(pebble,px,-.046,pz,.56+size*.39,.09+size*.32,size*.84,pick(stones),[rand()*.2,angle,rand()*.19],undefined,false)
        if(rand()>.42){
          const [u,,v]=point(s,-.45-rand()*.8,0)
          B.add(pebble,u,-.061,v,size,.12+rand()*.23,size*.8,pick(stones),[.13,angle,.15],undefined,false)
        }
        const group=Math.sin(px*.21+pz*.3)+Math.sin(pz*.9)
        if(rand()<.47+group*.31){
          const [u,,v]=point(s,-.37+rand()*.94,0)
          const h=(.34+rand()*.51+group*.09)*(Math.abs(u+21)<3?.56:1)
          rush(u,v,h)
          if(group>.4)rush(px-.36,pz+.48,h*.62)
        }
      }
    }
  }
  // Soft pads in the transition from the terrace to the flowering beds.
  const disk=new T.CircleGeometry(.5,14,.14,TAU-.28).rotateX(-Math.PI/2)
  for(const [x,z,r] of [[7.6,-83,3.45],[-6.9,-85.3,4.9],[-10.2,-89.8,3.8],[4,-91,1.9],[16.8,-100,3.6],[-12,-219,2.3],[-26,-216,4.2]]){
    for(let i=0;i<r*11;i++){
      const a=rand()*TAU,d=r*Math.sqrt(rand()),u=x+Math.cos(a)*d,v=z+Math.sin(a)*d,diam=.3+.53*rand()
      if(!wet(u,v))continue
      const color=pick([0x7e9a55,0x749867,0x708958,0x6d8d41,0x8aaf51,0x89a75c])
      B.add(disk,u,.046+rand()*.023,v,diam,1,diam*.9,color,[(rand()-.5)*.14,rand()*TAU,(rand()-.5)*.14],undefined,false)
    }
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying float fade;void main(){fade=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float fade;void main(){
      gl_FragColor=vec4(.021,.046,.023,.57*pow(max(0.,1.-fade),1.75));
      #include <colorspace_fragment>
    }`})
  shadow.build(root,mat)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.computeVertexNormals()
  const tufts=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  tufts.material.userData.breeze='rush'
  tufts.receiveShadow=true;tufts.name='水岸芦苇';root.add(tufts)

  // Low, discontinuous masses behind the reed beds keep the public paths open.
  const crown=canopy(),shade=contactShade(B)
  for(const [x,z,count] of [[-123,-190,15],[-104,-181,11],[-80,-175,8],[-33,-189,9],[-52,-184,8],[-84,-238,11],[53,-203,10],[122,-160,15],[-175,-108,7],[85,-73,7]]){
    for(let i=0;i<count;i++){
      const u=x+(rand()-.5)*24,v=z+(rand()-.5)*10
      if(wet(u,v)||nearRoad(u,v).d<1.4)continue
      const size=(1.+rand()*2.35)*(u>-60&&u< -10&&v< -168?.57:1),leaf=pick([0x426944,0x375c3e,0x617c3b,0x7a914f,0x4e7643])
      B.add(crown.geo,u,size*.48,v,size*1.31,size*.65,size,leaf,rand()*TAU,crown.material,false)
      shade(u,.015,v,size*3.5,size*2.62)
    }
  }
}

