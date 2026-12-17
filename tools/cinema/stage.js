import * as T from 'three'

// Local fixtures for the evening pass over the shell. The same luminous
// geometry is visible to the lake's virtual camera and the main camera.
export function stageLight(terrain){
  const set=new T.Group()
  set.position.set(-235,0,-496)
  set.name='音乐广场 · 黄昏灯光'
  terrain.add(set)
  set.visible=false
  const pi=Math.PI, V=(...p)=>new T.Vector3(...p)
  const warm=0xffdfa1, amber=0xffab60, pearl=0xfff9de
  function add(geometry,material){
    const mesh=new T.Mesh(geometry,material)
    set.add(mesh)
    return mesh
  }
  const samples=[]
  const pin=(x,y,z,r,c,size=0)=>samples.push({x,y,z,r,c,size})
  // A fine inset ring below the crimson structural ribs.
  function rail(n,point,r,color){
    const curve=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>point(i/n)))
    add(new T.TubeGeometry(curve,n,r,6),new T.MeshBasicMaterial({color}))
  }
  function arch(v){
    return (t)=>{
      const u=(t-.5)*pi
      return V(18.35*Math.sin(u),.93+14.23*Math.cos(u)*Math.cos(v),14.9*Math.cos(u)*Math.sin(v))
    }
  }
  rail(80,arch(-.621),.052,0xffbd79)
  rail(80,arch(-.291),.038,0xff9654)
  for(let i=0;i<27;i++){
    const p=arch(-.621)((i+1)/28)
    pin(p.x,p.y-.055,p.z-.05,.089,warm,1.45)
  }
  rail(92,t=>V(16.36*Math.sin((t-.5)*pi),.76,-11.36*Math.cos((t-.5)*pi)),.065,warm)
  for(let i=-14;i<=14;i++){
    const a=i*pi/28
    pin(16.32*Math.sin(a),.34,-11.32*Math.cos(a),.078,pearl,1.28)
  }
  // Soft-edged pools, lamp halos and haze use additive light, never black
  // translucent billboards. Form one batch of pin lamps after placing them.
  const vertices=[],colors=[],uv=[]
  function quad(a,b,c,d,tint,gain){
    const col=new T.Color(tint).multiplyScalar(gain)
    for(const [v,u,w] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]]){
      vertices.push(...v);uv.push(u,w);colors.push(col.r,col.g,col.b)
    }
  }
  function pool(x,y,z,w,h,c,power){
    quad([x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h],c,power)
  }
  const phase={value:0}
  for(const sign of [-1,1]){
    const end=sign>0?30:22
    rail(4,t=>V(sign*(15.9+(end-15.9)*t),.72,1.071),.046,amber)
    for(let k=0;k<4;k++){
      const a=(k-1.5)*.057
      for(let j=0;j<5;j++){
        const r=19.6+j*2.9
        const theta=sign*(.099+.245*k+a*.12)
        const x=r*Math.sin(theta),z=-r*Math.cos(theta)
        pin(x,.157+j*.056,z,.084,warm,1.28)
        pool(x,.158+j*.056,z,1.12,.56,amber,.39)
      }
    }
    for(let i=0;i<3;i++){
      const x=sign*(6.33+i*.96)
      pin(x,8.51,-2.35,.161,pearl,3.32)
      const tx=sign*(1.8+i*4.07),tz=-4.33+i*1.88
      pool(tx,1.15,tz,4.68,4.4,0xffc178,.41)
      const geo=new T.PlaneGeometry(1,1,1,24)
      const pos=geo.getAttribute('position')
      for(let k=0;k<pos.count;k++){
        const q=Math.floor(k/2)/24
        pos.setXYZ(k,x+(tx-x)*q+(k%2===1?1:-1)*(.15+2.54*q),8.53-7.382*q,-2.32+(tz+2.32)*q)
      }
      const mat=new T.ShaderMaterial({
        uniforms:{t:phase,shift:{value:i*1.99}},
        transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
        vertexShader:`varying vec2 v;
          void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float t,shift;varying vec2 v;
          void main(){
            float u=2.*v.x-1.;
            float power=exp(-5.*u*u)*(.091+.33*pow(clamp(v.y,0.,1.),2.2))*(.91+.09*cos(2.5*t+shift));
            gl_FragColor=vec4(1.,.69,.37,power);
          }`
      })
      add(geo,mat)
    }
    for(const x of [5.94,9.62,12.32]){
      pin(x*sign,1.38,4.03,.101,amber,2.74)
      quad([x*sign-.24,1.19,4.08],[x*sign+.24,1.19,4.08],[x*sign+1.84,7.78,4.28],[x*sign-1.84,7.78,4.28],0xffa245,.45)
    }
  }
  const bulb=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),samples.length)
  const matrix=new T.Matrix4()
  samples.forEach(({x,y,z,r,c,size},i)=>{
    bulb.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(x,y,z))
    bulb.setColorAt(i,new T.Color(c))
    const l=size/2
    if(l>0)quad([x-l,y-l,z-r],[x+l,y-l,z-r],[x+l,y+l,z-r],[x-l,y+l,z-r],c,.84)
  })
  set.add(bulb)
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',vertices,3],['color',colors,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  const glow=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    vertexShader:`varying vec2 v; varying vec3 tint;
      void main(){v=uv;tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; varying vec3 tint;
      void main(){
        vec2 p=v*2.-1.;float r2=dot(p,p);
        float falloff=.57*exp(-12.*r2)+.43*exp(-4.6*r2);
        gl_FragColor=vec4(tint,falloff);
      }`
  })
  add(g,glow)
  return (t,enabled)=>{set.visible=!!enabled;phase.value=t}
}
