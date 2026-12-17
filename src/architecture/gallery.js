import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'

// Above and below the cross-campus walk. Architectural study of photographs
// 11 and 12, https://news.xmu.edu.cn/info/1771/480011.htm
export function buildGallery({frame,box,flat,tube,lid,face,hit,flush},a,b,z) {
  const len=b-a,m=(a+b)/2,pi=Math.PI,side=[-1,1],n=Math.round(len/4.98),pitch=len/n
  const brick=0xba523c,red=0xc45437,white=0xfffdf3
  const cream=0xfff8e9,stone=0xc9b69f,rim=0xd7d3c6,steel=0x867967,brass=0x886438
  const Y=4.8,W=2.38,ix=i=>-len/2+i*pitch
  // A small white globe of opal glass.
  function globe(x,y,z,r){
    const sphere=(u,v)=>[x+r*Math.sin(u)*Math.cos(v),y+r*Math.sin(v),z+r*Math.cos(u)*Math.cos(v)]
    for(let j=0;j<5;j++){
      const l=j*pi/5-pi*.5,h=l+pi/5
      for(let k=0;k<9;k++){
        const p=k*pi/4.5,q=p+pi/4.5
        face(0xfff8da,sphere(p,l),sphere(q,l),sphere(q,h),sphere(p,h))
      }
    }
  }
  function pendant(x,y){
    tube([x,y,0],[x,9.3,0],.023,brass)
    tube([x,y-.044,0],[x,y+.065,0],.102,brass,.072,10)
    const P=(j,d=.46)=>[x+d*Math.cos(j*pi/4),y,d*Math.sin(j*pi/4)]
    for(let j=0;j<8;j++){
      tube(P(j),P(j+1),.021,brass,.021,5)
      if(j%2===0)tube(P(j,0),P(j),.014,steel,.014,5)
      tube(P(j),P(j,.55),.047,brass,.054,7)
      const pt=P(j,.6)
      globe(...pt,.105)
    }
  }
  frame(m,z,0,()=>{
    // The undercroft used to end on an unbroken retaining wall.
    // Recess the glazed threshold at the face of the existing solid volume,
    // leaving the original walkable span and collision bounds intact.
    if(a===-68||b===68){
      const s=a===-68?-1:1
      frame(s*31.76-m,0,s*pi/2,()=>{
        box(0,.06,0,3.44,3.87,.102,0x655748)
        flat(0,.12,.063,3.22,3.63,0x32616a)
        for(const x of [-1.59,-.84,0,.84,1.59])box(x,.08,.119,.083,3.72,.072,0xb3a99b)
        for(const y of [.13,.97,2.81,3.59])box(0,y,.131,3.2,.084,.065,0xa9acaa)
        for(const d of side) {
          box(d*.139,.91,.201,.047,.57,.094,0xd7d3c6)
          box(d*1.81,0,.084,.29,3.92,.32,stone)
        }
        box(0,3.88,.193,4.24,.22,.56,rim)
        box(0,3.72,.19,3.72,.18,.47,0x594537)
        lid(0,.074,.68,3.37,.97,0x615c55)
        for(let i=0;i<9;i++)lid(0,.078,.29+.095*i,3.31,.021,0x8a8279)
      })
    }
    // Soffit, polished upper paving, and the stone lane at ground level.
    box(0,4.38,0,len,.404,5.02,0xd9c8b0)
    lid(0,Y-.004,0,len,4.62,0xe1d3c6)
    lid(0,.054,0,len,5.65,0xcac2b3)
    for(let k=-2;k<=2;k++)lid(0,Y-.002,k*.94,len,.012,0x988c78)
    for(let x=-len/2;x<len/2;x+=.94)lid(x,Y-.001,0,.012,4.62,0xab9a86)
    box(0,9.19,0,len,.24,5.72,cream)
    for(let j=0;j<24;j++){
      const A=(j/12-1)*2.36,B=A+2.36/12,y=u=>9.18-.118*u*u
      face(0xfff5d8,[-len/2,y(A),A],[len/2,y(A),A],[len/2,y(B),B],[-len/2,y(B),B])
    }
    for(let k of side){
      lid(0,.06,1.35*k,len,.112,0xb0755a)
      lid(0,.061,1.253*k,len,.023,0x956250)
      box(0,Y,k*W,len,1.02,.45,red)
      box(0,Y+.99,k*W,len,.165,.55,rim)
      box(0,Y+1.14,k*W,len,.048,.594,0xdedaca)
      box(0,8.4,k*W,len,.66,.48,cream)
      box(0,8.61,k*2.73,len,.12,.75,0x917d6a)
      box(0,8.8,k*2.84,len,.24,.86,white)
      // Green tiles with warm bisque insets, placed along the slope.
      const P=(x,v,h=0)=>[x,8.99+1.85*v+h,k*(3.2-3.2*v)]
      face(0x487458,P(-len/2,0),P(len/2,0),P(len/2,1),P(-len/2,1))
      for(let i=0;i<len/.36;i++){
        const x=-len/2+.36*i
        if(i%2===1)face(0xcb7951,P(x-.08,.27,.021),P(x+.08,.27,.021),P(x+.08,.86,.021),P(x-.08,.86,.021))
        tube(P(x,-.014,.025),P(x,1,.025),.069,0x508268,.069,5)
      }
    }
    tube([-len/2,10.86,0],[len/2,10.86,0],.15,0x336b52,.15,8)
    for(let i=0;i<=n;i++){
      const x=ix(i)
      for(let k of side){
        hit(x,k*W,1.65,.93)
        box(x,0,W*k,1.9,.44,1.17,0xaba598)
        box(x,.42,W*k,1.75,.2,1.06,0xe6dac2)
        box(x,.59,W*k,1.58,3.1,.88,0xddd8c9)
        box(x,.47,W*k,1.74,.087,1.083,stone)
        box(x,3.33,W*k,1.66,.094,.966,rim)
        box(x,3.24,W*k,1.61,.111,.921,0xb4a895)
        for(const d of side) {
          box(x+.68*d,.66,W*k,.048,2.54,.893,0xb6ad9c)
          box(x+.728*d,.66,W*k,.033,2.54,.904,cream)
        }
        box(x,.63,W*k,1.24,5.93,.917,brick)
        box(x,6.56,W*k,1.24,2.56,.89,cream)
        box(x,3.43,W*k,1.64,.16,.91,white)
        frame(x,k*(W+.472),k>0?0:pi,()=>{
          flat(0,3.37,0,1.23,.3,brick)
          box(0,3.59,.11,.31,.083,.22,0x766755)
          box(0,3.53,.1,.214,.056,.17,0xffefd0)
          face(0xe2ded0,[0,5.82,.019],[.151,5.97,.019],[0,6.12,.019],[-.151,5.97,.019])
          flat(0,6.59,.004,.024,2.23,0xd8cbb8)
        })
        // Inner walls carry framed architectural silhouettes.
        frame(x,k*(W-.457),k>0?pi:0,()=>{
          box(0,6.67,.046,.74,1.11,.051,0x6c4531)
          flat(0,6.71,.077,.68,1.025,0xe9dfc4)
          flat(0,6.84,.08,.51,.74,0xc9c4ad)
          for(let q=-2;q<=2;q++){
            let t=q*.097
            flat(t,6.87,.085,.086,.26+.065*(2-Math.abs(q)),0x867b66)
            flat(t,6.97,.088,.048,.105,0x37342c)
          }
          box(0,8.19,.132,.061,.048,.24,steel)
          box(0,8.17,.246,.31,.057,.089,rim)
        })
        if(i<n){
          const u=x+pitch/2
          tube([u,5.97,k*W],[u,8.45,k*W],.147,stone,.147,12)
          // The brick faces spring from shallow segmental arches.
          const h=t=>3.55+.75*(1-t*t)
          const P=(t,v,off)=>[u+t*(pitch-1.54)/2,v,k*(W+off)]
          for(let j=0;j<20;j++){
            const v=j/10-1,w=v+.1
            for(const d of [-.42,.42]){
              face(brick,P(v,h(v),d),P(w,h(w),d),P(w,Y,d),P(v,Y,d))
              face(0xa84b34,P(v,h(v),d*1.009),P(w,h(w),d*1.009),P(w,h(w)+.116,d*1.009),P(v,h(v)+.116,d*1.009))
            }
            face(0xd7c9b4,P(v,h(v),-.42),P(w,h(w),-.42),P(w,h(w),.42),P(v,h(v),.42))
          }
          box(u,4.406,k*W,pitch-1.24,.393,.85,brick)
          if(k===1){
            box(u,4.31,0,.68,.08,.78,stone)
            box(u,4.15,0,.48,.16,.56,0x796758)
            box(u,4.11,0,.58,.061,.66,0x584438)
            lid(u,4.107,0,.46,.55,0xfffadd)
            for(const d of side){
              box(u,4.314,d*1.96,pitch,.09,.16,stone)
              box(u,4.214,d*1.91,pitch,.109,.27,0xe9d8bf)
            }
          }
        }
      }
      // Red ceramic vault ribs run across the corridor.
      const archPoint=(u,side,dy=0)=>[x+side*.268,8.724-.159*u*u+dy,u]
      for(let j=0;j<28;j++){
        const A=(j-14)*.14,B=A+.14
        for(let k of side){
          face(brick,archPoint(A,k),archPoint(B,k),archPoint(B,k,.64),archPoint(A,k,.64))
          face(0xcf8d69,archPoint(A,k*1.011),archPoint(A+.006,k*1.011),archPoint(A+.006,k*1.011,.582),archPoint(A,k*1.011,.582))
        }
        face(cream,archPoint(A,-1),archPoint(B,-1),archPoint(B,1),archPoint(A,1))
      }
      if(i<n)pendant(x+pitch/2,8.024)
      box(x,4.23,0,.31,.16,4.02,0xc9b69f)
      box(x,4.17,0,.26,.067,4.02,cream)
    }
    // Recessed glazed doors at the tower thresholds, behind the interior shot.
    for(const k of side){
      const inset=(a===-68&&k>0)||(b===68&&k<0)?9.6:2.7
      const end=k*len*.5-k*inset
      frame(end,0,-k*pi*.5,()=>{
        box(0,Y,0,4.78,3.95,.29,0x71483a)
        flat(0,4.84,.149,3.61,3.14,0x365256)
        for(let j=-2;j<=2;j++)box(.879*j,Y,.212,.065,3.18,.069,0xbda98b)
        for(let y of [5.96,7.46,7.96])box(0,y,.217,3.59,.056,.097,0xb7af9c)
        for(let j of side)box(.127*j,5.68,.324,.044,.51,.053,0xb8b7ae)
      })
    }
  })
  const piece=flush('主楼群 · 绿瓦红廊')
  if(!piece?.parent||a!==-68||b!==-23)return
  // A single low-strength mirror over the real floor reflects the actual
  // window openings. It only renders from the interior, never from other mirrors.
  const shader={...Reflector.ReflectorShader,
    vertexShader:`uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec2 lane;
    void main(){
      lane=position.xy;
      vUv=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,uniforms:{...Reflector.ReflectorShader.uniforms,polish:{value:0}},
    fragmentShader:`uniform sampler2D tDiffuse;
    uniform float polish;
    varying vec4 vUv;
    varying vec2 lane;
    void main(){
      if(polish<.001)discard;
      vec2 uv=vUv.xy/vUv.w;
      vec3 shine=texture2D(tDiffuse,uv).rgb*.44;
      for(int j=1;j<=2;j++){
        vec2 b=vec2(.00059,.0021)*float(j);
        shine+=.14*(texture2D(tDiffuse,uv+b).rgb+texture2D(tDiffuse,uv-b).rgb);
      }
      // Soft patches of indirect light falling between the columns.
      float along=abs(mod(lane.x-0.24*lane.y,5.)-2.5);
      float opening=smoothstep(.49,.59,along)*(1.-smoothstep(2.16,2.26,along));
      float beam=opening*(1.-smoothstep(.75,.84,abs(lane.y+.12)));
      gl_FragColor=vec4(mix(shine,vec3(1.22,1.09,.89),beam),polish+.42*beam);
      #include <colorspace_fragment>
    }`}
  const reflection=new Reflector(new T.PlaneGeometry(len,4.25),{shader,textureWidth:768,textureHeight:512,multisample:0,clipBias:.00004})
  reflection.rotation.x=-pi*.5;reflection.position.set(m,Y+.009,z)
  reflection.material.transparent=true;reflection.material.depthWrite=false
  const draw=reflection.onBeforeRender.bind(reflection)
  reflection.onBeforeRender=(renderer,scene,cam)=>{
    const p=cam.position,uniform=reflection.material.uniforms.polish
    uniform.value=0
    if(renderer.getRenderTarget()||p.x<a||p.x>b||p.y<4.9||p.y>9.3||Math.abs(p.z-z)>2.8)return
    draw(renderer,scene,cam)
    uniform.value=.195
  }
  reflection.name='连廊地板反光';piece.parent.add(reflection)
}
