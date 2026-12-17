import * as T from 'three'

// Give each real glass pane a fixed occupancy threshold. The lighting follows
// openings and mullions, including the virtual camera for planar reflections.
function encodePanes(mesh){
  const geo=mesh.geometry,{position,finish,color}=geo.attributes,ix=geo.index
  const faculty=!finish&&/^(理工|人文|生化|经管)大楼/.test(mesh.name)
  if(!ix||!color||(!finish&&!faculty))return false
  const buffer=new Uint8Array(position.count*2)
  for(let k=0;k<ix.count;k+=3){
    const a=ix.getX(k),b=ix.getX(k+1),c=ix.getX(k+2)
    if(k+5>=ix.count||ix.getX(k+3)!==a||ix.getX(k+4)!==c)continue
    const d=ix.getX(k+5);k+=3
    if(finish?finish.getZ(a)!==4:
       !(color.getX(a)<.05&&color.getY(a)>.053&&color.getZ(a)>.088&&color.getZ(a)<.22))continue
    const y0=position.getY(a),y1=position.getY(c),h=Math.abs(y1-y0)
    if(h<.43)continue
    const x=(position.getX(a)+position.getX(c))*.5,z=(position.getZ(a)+position.getZ(c))*.5
    const hash=Math.sin(Math.floor(x*.34)*41.13+Math.floor(z*.34)*7.81+Math.round(y0*2)*3.62)*213.113
    const value=1+Math.floor((hash-Math.floor(hash))*254)
    for(const v of [a,b,c,d]){
      buffer[v*2]=value
      buffer[v*2+1]=Math.round((position.getY(v)-Math.min(y0,y1))/h*255)
    }
  }
  geo.setAttribute('roomLight',new T.BufferAttribute(buffer,2,true))
  return true
}

function windows(terrain,air){
  const seen=new Set()
  terrain.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh)return
    const tex=mesh.userData.hasWindowTexture
    if(!tex&&!encodePanes(mesh))return
    const material=mesh.material
    if(seen.has(material))return
    seen.add(material)
    const prepare=material.onBeforeCompile,cache=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>cache+(tex?'::windowMap':'::windows')
    material.onBeforeCompile=function(shader,renderer){
      prepare.call(this,shader,renderer)
      shader.uniforms.lampGlow=air.lampGlow
      const vary=tex?'varying vec3 paneWorld;':'varying vec2 bay;'
      const vertex=tex?'paneWorld=position;':'bay=roomLight;'
      const light=tex?`
        vec2 texel=fract(vMapUv*vec2(4.,1.));
        float within=min(min(texel.x-.166,.828-texel.x),min(texel.y-.201,.759-texel.y));
        float glass=smoothstep(0.,.025,within)*smoothstep(.007,.062,diffuseColor.b-diffuseColor.r);
        vec3 key=floor(.001+paneWorld/vec3(9.,300.,9.));
        float seed=fract(sin(dot(key,vec3(6.21,1.,83.3))+floor(vMapUv.y)*2.73)*318.235)*glass;
        float panel=texel.y;
      `:`
        float seed=bay.x;
        float panel=bay.y;
      `
      shader.vertexShader=(tex?'':'attribute vec2 roomLight;')+vary+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
      shader.fragmentShader='uniform float lampGlow;'+vary+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(lampGlow>.03){
          ${light}
          float lit=smoothstep(1.016-.66*lampGlow,1.145-.66*lampGlow,seed);
          vec3 bulb=mix(vec3(1.,.505,.191),vec3(.98,.8,.532),fract(seed*11.9));
          float blind=smoothstep(.02,.83,panel)*.49+.47;
          float shade=.6+.4*fract(seed*2.74);
          totalEmissiveRadiance+=lit*bulb*blind*shade*(.29+.57*lampGlow);
        }
      `)
    }
  })
}

// Small glows share one depth-tested batch, so lamps behind walls do not bleed
// into the street. The ground below each lamp uses a separate irradiance field.
export function afterglow(terrain,air){
  windows(terrain,air)
  const lamps=terrain.userData.lamps||[]
  if(!lamps.length)return
  const g=new T.BufferGeometry(),points=[],offsets=[],index=[]
  for(const [x,y,z] of lamps){
    const i=points.length/3
    for(let j=0;j<4;j++)points.push(x,y,z)
    offsets.push(-1,-1,1,-1,1,1,-1,1)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(offsets,2))
  g.setIndex(index)
  const material=new T.ShaderMaterial({
    uniforms:{lampGlow:air.lampGlow,mist:air.mist},
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,
    vertexShader:`varying vec2 p;varying float attenuation;
      uniform float mist;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        p=uv;
        attenuation=1.-smoothstep(44.,238.-100.*mist,-eye.z);
        eye.xy+=uv*(1.64+.71*mist);
        eye.z+=.24;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`uniform float lampGlow;varying vec2 p;varying float attenuation;
      void main(){
        float r=dot(p,p);
        float light=exp(-320.*r)*.85+exp(-21.*r)*.43+exp(-4.8*r)*.116;
        gl_FragColor=vec4(1.,.77,.47,light*lampGlow*attenuation);
      }`
  })
  const scatter=new T.Mesh(g,material)
  scatter.name='灯下 · 散射'
  terrain.add(scatter)
  return scatter
}

