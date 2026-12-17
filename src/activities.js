import * as T from 'three'

// 厦大漳州校区「学生活动中心」20150305153258_21268.jpg.
// The axes follow the L-shaped surveyed footprint. The canopy, elevations
// and unphotographed rear rooms are proportioned from the public view.
export function buildActivities(root,B,colliders){
  const angle=-.535,c=Math.cos(angle),s=Math.sin(angle)
  const P=(u,y,v)=>new T.Vector3(636+u*c+v*s,y,-420-u*s+v*c)
  const cream=0xfffaf0,stone=0xe8e4dc,steel=0x8796a6,glass=0x284b66,
        charcoal=0x253341,red=0xa64e3b,shadow=0xacb9c4
  const sides=[-1,1]
  function box(u,y,v,w,h,d,col=cream,tilt=0){
    const p=P(u,y+h/2,v)
    B.box(p.x,p.y,p.z,w,h,d,col,[0,angle,tilt,'YXZ'])
  }
  function hit(u,v,w,d,yaw=0){
    const {x,z}=P(u,0,v)
    colliders.push({x,z,w,d,angle:angle+yaw})
  }
  function beam(a,b,w,d,col=cream){
    const A=P(...a),D=P(...b).sub(A),M=A.clone().addScaledVector(D,.5)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.clone().normalize())
    B.box(M.x,M.y,M.z,w,D.length(),d,col,q)
  }
  // A band runs the full length of a facade. Narrow black framing sits
  // forward of the blue glazing and the red ceramic spandrels.
  function windows(x,z,h,len,normalX,side,rows,panels,ceramic=false){
    const strip=(offset,y,out,w,height,depth,color)=>
      normalX?box(x+out*side,y,z+offset,depth,height,w,color):
              box(x+offset,y,z+out*side,w,height,depth,color)
    const step=len/panels
    for(let i=0;i<rows;i++){
      const y=h+i*4.15
      for(let k=0;k<panels;k++){
        const dx=(k+.5)*step-len/2,span=step*(ceramic?.63:.92)
        strip(dx,y,.08,span,2.54,.13,k%3===1?glass:0x365469)
        strip(dx,y+1.9,.18,span,.083,.08,charcoal)
        strip(dx,y,.18,.12,2.55,.07,charcoal)
        if(ceramic)strip(dx,y-.78,.11,span,.76,.16,red)
        strip(dx,y+2.49,.19,span+.09,.12,.34,shadow)
      }
    }
  }

  // The two wings and the projecting bays on the back of the short wing.
  box(42,0,28,16,13.55,68,stone)
  box(42,13.55,28,16.6,.56,68.8)
  hit(42,28,16,68)
  box(14,0,-.51,40,13.5,11,cream)
  hit(14,-.51,40,11)
  box(14,13.5,-.51,41,.6,12.5)
  windows(50,28,1,66,true,1,3,15,true)
  windows(34,33,1,54,true,-1,3,14)
  windows(14,5,1,38,false,1,3,9)
  windows(15,-6,1,38,false,-1,3,9)
  windows(42,62,1,15,false,1,3,4,true)
  windows(-6,0,1,9,true,-1,3,3)
  for(let u of [8,19.5,31]){
    box(u,0,-10.7,5.6,13.6,9.5)
    hit(u,-10.7,5.6,9.5)
    windows(u,-15.45,1,5,false,-1,3,2,true)
    for(let dir of sides){
      windows(u+dir*2.8,-10.81,1,8,true,dir,3,2,true)
      beam([u+dir*2.5,0,-16.2],[u+dir*2.5,16.4,-13],.53,.52)
    }
  }
  // Raked ribs terminating in short ladder-like fins.
  function fin(x,z,dir,top){
    for(let offset of [-1.15,1.15]){
      const a=x+offset
      beam([a,0,z+dir*3.22],[a,top-2,z],.49,.52)
      box(a,top-2,z,.49,2.66,.52)
    }
    for(let i=0;i<3;i++)box(x,top-1.6+i*.59,z,2.36,.19,.29)
  }
  for(let x of [38.8,43.5,48.15])fin(x,62,1,16.65)
  fin(47,-6,-1,16.65)
  // Stair core at the end of the arcade, with glazed landings and mast.
  function tower(x,z,h){
    box(x,0,z,6.22,h-3.6,7.52,stone)
    hit(x,z,6.22,7.52)
    for(let side of sides){
      box(x,0,z+side*2.68,6.7,h,2.15)
      box(x+side*3.17,1,z,.21,h-6,3.48,glass)
      box(x+side*3.34,1,z,.16,h-6,.13,charcoal)
      for(let y=1.24;y<h-5;y+=2.35){
        box(x+side*3.38,y,z,.19,.12,3.62,charcoal)
        box(x+side*3.4,y+.89,z,.23,.29,3.62,cream)
      }
      box(x+side*3.28,h-5,z,.36,1.48,3.52)
      for(let j=0;j<3;j++)box(x+side*3.25,h-3.36+j*.73,z,.18,.31,3.5,cream)
      box(x+side*.33,h-3.55,z,.21,7.6,.29,shadow)
    }
    for(let j=0;j<8;j++)box(x,h-2.9+j*.88,z,.75,.12,.12,steel)
  }
  tower(32.9,58,23.7)
  tower(-5.4,1.2,18.6)
  windows(-5.4,4.98,1,5.6,false,1,3,2,true)

  // Civic rotunda. Concentric metal rings, louvres and individual mullions.
  const X=25,Z=28.3,R=14.15,drum=new T.CylinderGeometry(1,1,1,64)
  function ring(r,y,h,color){
    const p=P(X,y+h/2,Z)
    B.add(drum,p.x,p.y,p.z,r,h,r,color,angle)
  }
  for(let i=0;i<3;i++)hit(X,Z,2*R*.9,2*R*.9,Math.PI*i/6)
  ring(R+.8,0,.4,shadow)
  ring(R-.76,.4,4.18,charcoal)
  ring(R,4.58,7.25,glass)
  for(let i=0;i<60;i++){
    const t=2*Math.PI*i/60,a=Math.cos(t),b=Math.sin(t)
    box(X+R*a,5.2,Z+R*b,.17,6.59,.18,charcoal)
    box(X+(R-.72)*a,.4,Z+(R-.72)*b,.12,4.12,.12,steel)
    if(i%5===0)box(X+R*a,.34,Z+R*b,.49,4.3,.51,shadow)
  }
  ring(R+.4,4.37,.56,steel)
  ring(R+.15,4.93,1.07,shadow)
  ring(R+.84,11.57,1.1,steel)
  for(let y of [5.08,5.51,5.94,6.27,9.09,9.53,9.97,10.41,10.85,11.29])
    ring(R+.45,y,.13,y>9?steel:0x627280)
  ring(R+.87,12.67,.19,shadow)
  ring(R-.82,12.86,.09,0x6d8598)
  for(let i=0;i<5;i++)box(10.74-i*.42,0,Z,.44,.44-i*.08,10.7,stone)
  for(let s of sides){
    box(11.43,.44,Z+s*1.63,.19,3.62,3.2,glass)
    box(11.22,.44,Z+s*3.24,.18,3.87,.19,steel)
    box(11.26,.44,Z+s*.09,.16,3.6,.12,shadow)
    box(11.05,1.48,Z+s*.21,.13,.83,.085,cream)
    for(let i=0;i<=4;i++){
      const x=8.9+i*.78
      box(x,.2,Z+s*5,.069,1,.069,steel)
    }
    box(10.4,1.17,Z+s*5,3.2,.068,.072,steel)
  }

  // A diagonal open truss links both towers above the curved lobby.
  // The circular skylight is an actual cut-out in the lattice.
  const anchor=[-5.4,1.2], span=[38.3,56.8]
  const spot=(t,v=0)=>[anchor[0]+span[0]*t+v*.829,13.92+5.56*t-v*.118,anchor[1]+span[1]*t-v*.56]
  const step=Math.hypot(...span), center=.522, offset=9, radius=6.9
  for(let edge of [0,19]){
    beam(spot(0,edge),spot(1,edge),.53,.62,steel)
    if(!edge){
      beam(spot(0,0),spot(1,0),.84,.85,shadow)
      for(let k=0;k<23;k++)beam(spot(k/23,0),spot((k+1)/23,0),.93,.95,k%2?0x9ba7b1:0xa4b0bb)
    }
  }
  function rail(t,v,T,V,w=.17,col=cream){beam(spot(t,v),spot(T,V),w,w,col)}
  for(let k=1;k<22;k++){
    const t=k/22,d=(t-center)*step
    if(Math.abs(d)>radius)rail(t,0,t,19,.25)
    else{
      const dv=Math.sqrt(radius*radius-d*d)
      rail(t,0,t,offset-dv,.25);rail(t,offset+dv,t,19,.25)
    }
  }
  for(let v=1.9;v<18.7;v+=1.9){
    const d=v-offset
    if(Math.abs(d)>radius)rail(0,v,1,v)
    else{
      const dt=Math.sqrt(radius*radius-d*d)/step
      rail(0,v,center-dt,v);rail(center+dt,v,1,v)
    }
  }
  const lip=i=>[center+Math.cos(i*Math.PI/22)*radius/step,offset+Math.sin(i*Math.PI/22)*radius]
  for(let i=0;i<44;i++)rail(...lip(i),...lip(i+1),.31,steel)
  // Shallow secondary canopies, leaning supports and paved forecourt.
  for(let z of [12,43]){
    box(24,8.79,z,20,.29,5.7,steel)
    for(let x=15;x<34;x+=3)box(x,8.52,z,.24,.34,5.7,shadow)
  }
  for(let k of [2,4,6]){
    const [x,y,z]=spot(k/22)
    beam([x-2.8,0,z], [x,y,z],.57,.69,cream)
    hit(x-2.8,z,.54,.66)
  }
  box(4,-.06,29,23,.072,44,0xd5d1c8)
  box(24.15,-.06,28.2,17.3,.072,44,0xd5d1c8)
  box(24.15,-.06,56.1,17.3,.072,11.8,0xd5d1c8)
  box(12.15,-.06,56.5,6.7,.072,11,0xd5d1c8)
  box(4.55,-.06,54.5,8.3,.072,7,0xd5d1c8)
  for(let i=0;i<12;i++)box(12.65,.012,7+i*3.9,40.3,.009,.071,0xaaa79d)
  // Sunken planting strips flank the lobby. Keep the route to the doors clear.
  for(let v of [10.2,47]){
    box(22,.012,v,12,.34,2.8,shadow)
    box(22,.35,v,11.58,.06,2.32,0x796046)
    hit(22,v,12,2.8)
    for(let i=0;i<11;i++){
      const p=P(17+i,.64,v)
      B.ball(p.x,p.y,p.z,.89,.62+.11*Math.cos(i*2.3),.99,i%2?0x5d8443:0x698e4b)
      if(i%3===2)for(let j=0;j<8;j++){
        const q=P(17+i+.63*Math.cos(j*.785),1.24,v+.63*Math.sin(j*.785))
        B.ball(q.x,q.y,q.z,.61,.158,.284,0x8fa556,[-.1,j*.785,.61,'YXZ'])
      }
    }
  }
  for(let x of [-6.4,-5.9,7.6,8.1])box(x,.012,29,.19,.009,44,0xb2b1a8)
}
