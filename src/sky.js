import * as T from 'three'
import {sunCycle} from './sunCycle.js'
import {rng} from './geometry.js'

// Periodic, continuous noise packed into two channels. Precompute the octaves
// just once; each sky or water fragment then needs only a few texture reads.
export function weatherNoise(){
  const rnd=rng(91555),side=512,field=new Float32Array(side*side)
  for(let n=0;n<field.length;n++)field[n]=rnd()
  function sample(i,j,N){
    const u=i*N/side,v=j*N/side,x=u|0,y=v|0
    const l=x&(N-1),r=(x+1)&(N-1),t=(y&(N-1))*side,b=((y+1)&(N-1))*side
    const dx=u-x,dy=v-y,a=dx*dx*(3-2*dx),c=dy*dy*(3-2*dy)
    return (field[t+l]*(1-a)+field[t+r]*a)*(1-c)+(field[b+l]*(1-a)+field[b+r]*a)*c
  }
  const pixels=new Uint8Array(side*side*2)
  for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k+=2){
    let sum=0
    for(let f=4,s=.46;f<=512;f*=2,s*=.57)sum+=sample(i,j,f)*s
    pixels[k]=Math.min(255,Math.floor(sum*242))
    pixels[k+1]=Math.floor(sample(i,j,32)*132+sample(i,j,128)*83+sample(i,j,512)*39)
  }
  const tex=new T.DataTexture(pixels,side,side,T.RGFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}
export function atmosphere(scene,low){
  const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
  scene.add(hemi,sun,sun.target)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-38,right:38,bottom:-38,top:38,near:2,far:220})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(low?1024:2048)
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.034;sun.shadow.radius=2.7
  const uniforms={
    zenith:{value:new T.Color()},haze:{value:new T.Color()},sunDir:{value:new T.Vector3()},
    halo:{value:new T.Color()},hill:{value:new T.Color()},weather:{value:weatherNoise()},
    night:{value:0},lampGlow:{value:0},cloud:{value:0},mist:{value:0},dusk:{value:0},
    clock:{value:0},fogTint:{value:new T.Color()},lakeTint:{value:new T.Color()},qualityLow:{value:low}
  }
  scene.userData.atmosphere=uniforms
  const sky=new T.Mesh(new T.SphereGeometry(1880,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 dir;
    void main(){
      dir=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+dir,1.);
    }`,
    fragmentShader:`uniform vec3 zenith,haze,sunDir,halo,hill,fogTint;
    uniform sampler2D weather;
    uniform float clock,night,cloud,mist,dusk;
    varying vec3 dir;
    float vapor(vec2 uv){
      vec2 shift=texture2D(weather,uv*.46+.37).rg-.5;
      float base=texture2D(weather,uv+shift*.09).r;
      float wisps=texture2D(weather,uv*2.6+shift*.17).r;
      float fine=texture2D(weather,uv*1.8).g;
      return base*.64+wisps*.23+fine*.13;
    }
    vec3 ranges(vec3 base,vec3 d,float glow){
      vec2 u=normalize(d.xz+vec2(.00001));
      // Higher forested hills to the west, lower coastal headlands eastward.
      float elev=1.-.73*smoothstep(-.47,.8,u.y);
      float mask=smoothstep(-.01,.13,d.y);
      for(int i=0;i<4;++i){
        float fi=float(i);
        vec2 uv=u*(.58+.17*fi)+fi*.43;
        vec2 line=texture2D(weather,uv).rg;
        float detail=texture2D(weather,uv*2.85).g;
        float h=(.139-fi*.028+(line.x-.5)*.117+(line.y-.5)*.013+(detail-.5)*.004)*elev;
        vec3 tint=mix(haze,hill,.27+.135*fi+(.02+.12*fi)*mask-glow*.12);
        float grain=texture2D(weather,uv*1.9+vec2(d.y*1.22,d.y*.72)).g-.5;
        tint*=1.+(.03+fi*.045)*grain;
        base=mix(base,tint,1.-smoothstep(h-.0018,h+.002,d.y));
      }
      return base;
    }
    void main(){
      vec3 d=normalize(dir);
      if(d.y<=-.02){
        gl_FragColor=vec4(fogTint,1.);
        #include <colorspace_fragment>
        return;
      }
      float l=max(0.,dot(d,sunDir)),v=max(0.,d.y);
      float glow=pow(l,7.);
      vec3 col=mix(haze,zenith,1.-exp(-v*3.67));
      float sunlight=1.-.68*cloud-.21*mist;
      col+=halo*(.11*glow+.24*pow(l,30.))*sunlight*(1.-.8*night);
      col+=vec3(.44,.131,.042)*dusk*sunlight*glow;
      // Stars stay fixed on the celestial sphere rather than following the camera.
      if(night>.23 && d.y>.08){
        vec2 uvS=d.xz/(.64+d.y)*203.;
        vec2 p=floor(uvS);
        float hash=fract(sin(dot(p,vec2(42.88,21.38)))*2159.138);
        vec2 q=fract(uvS)-.5;
        float fleck=1.-smoothstep(.018,.207,length(q));
        col+=vec3(.57,.71,.92)*fleck*smoothstep(.975,1.,hash)*night*night*smoothstep(.08,.4,d.y);
      }
      vec2 uv=d.xz/(max(.115,d.y)+.06)*.105+vec2(clock*.00049,clock*.00017);
      float density=vapor(uv)+.113*cloud;
      float weight=smoothstep(.472,.675,density-.047*max(.0,d.z))*smoothstep(.035,.3,d.y);
      vec3 cushion=mix(haze*.75,halo*1.08,smoothstep(.42,.71,density));
      cushion=mix(cushion,halo*1.06,.4*glow);
      cushion*=1.-.24*cloud-.65*night;
      cushion*=1.-.07*glow*dusk;
      col=mix(col,cushion,weight*.92);
      vec3 orb=mix(halo,vec3(.46,.61,.91),night);
      float disk=smoothstep(.99965,.99983,l);
      col+=orb*(.57*pow(l,135.)*(1.-.68*night)+3.8*disk)*(1.-weight*.79)*sunlight;
      col=mix(col,fogTint,mist*.71*exp(-v*3.));
      if(d.y<.25)col=mix(fogTint,ranges(col,d,glow),smoothstep(-.02,.016,d.y));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }))
  scene.fog=new T.FogExp2(0xc8dce3,.0018)
  // Let opaque geometry reject sky fragments before shading clouds and hills.
  sky.renderOrder=1000;sky.frustumCulled=false;scene.add(sky)
  const sea=new T.Mesh(new T.PlaneGeometry(4600,2000),new T.MeshLambertMaterial({color:0x6799a3}))
  sea.rotation.x=-Math.PI/2;sea.position.set(0,-.095,1280);scene.add(sea)
  const cycle=sunCycle(scene,uniforms,sun,hemi)
  cycle.update=(camera,player,time=0)=>{
    uniforms.clock.value=time
    sun.target.position.copy(player);sun.position.copy(player).addScaledVector(uniforms.sunDir.value,116)
  }
  return cycle
}
