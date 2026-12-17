// XMU Zhangzhou gallery, 校园风光 /3.htm and /4.htm. Campus coordinates
// locate each wing. Heights, roof sections and hidden elevations are estimates.
import * as T from 'three'

export function customFaculty(b){
  return ['理工大楼','人文大楼','经管大楼','生化大楼'].includes(b.name)
}

const ivory=0xf6f2e9, shadow=0xa9b0b6, white=0xfffdf7, tile=0xb9553b,
      brick=0x934338, dark=0x28394a, glass=0x236277, aqua=0x489297, steel=0x8ca8ad
const sides=[-1,1]

export function buildFaculties(root,B,colliders){
  // Bake the window divisions with their facade so they stay legible
  // across the lake, even when small instanced objects are culled.
  const colors=new Map()
  let xyz=[], rgb=[], indices=[]
  function quad(a,b,c,d,tone){
    let n=xyz.length/3, color=colors.get(tone)
    if(!color){color=new T.Color(tone).toArray();colors.set(tone,color)}
    xyz.push(...a,...b,...c,...d)
    rgb.push(...color,...color,...color,...color)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  function finish(name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    m.name=name
    m.castShadow=m.receiveShadow=true
    root.add(m)
    xyz=[];rgb=[];indices=[]
  }
  // All coordinates local to a facade. +z faces the viewer, y is sill level.
  function frame(x,z,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle)
    function p(u,y,v){return [x+c*u+s*v,y,z-s*u+c*v]}
    function panel(u,y,v,w,h,col){
      quad(p(u-w/2,y,v),p(u+w/2,y,v),p(u+w/2,y+h,v),p(u-w/2,y+h,v),col)
    }
    function box(u,y,v,w,h,d,col=ivory,hit=false){
      let a=u-w/2,b=a+w,l=v-d/2,r=l+d,t=y+h
      const A=p(a,y,l),C=p(b,y,l),D=p(b,y,r),E=p(a,y,r),
            F=p(a,t,l),G=p(b,t,l),H=p(b,t,r),I=p(a,t,r)
      quad(A,C,G,F,col);quad(C,D,H,G,col);quad(D,E,I,H,col)
      quad(E,A,F,I,col);quad(F,G,H,I,col);quad(A,C,D,E,col)
      if(hit){const [X,,Z]=p(u,0,v);colliders.push({x:X,z:Z,w,d,angle})}
    }
    function grid(u,y,v,w,h,col=glass,step=1.25,dy=1.65,bar=steel){
      panel(u,y,v,w,h,col)
      let n=Math.ceil(w/step)
      for(let i=0;i<=n;i++)panel(u-w/2+w*i/n,y,v+.04,.085,h,bar)
      for(let j=0;j<h;j+=dy)panel(u,y+j,v+.045,w,.095,bar)
    }
    function face(u,v,a=0){const [X,,Z]=p(u,0,v);return frame(X,Z,angle+a)}
    return {p,box,panel,grid,face}
  }
  function wing(x,z,X,Z,width,floors,style){
    let length=Math.hypot(x-X,z-Z), h=floors*4
    const F=frame((x+X)/2,(z+Z)/2,-Math.atan2(Z-z,X-x))
    const {box,p,face}=F
    const science=style==='science', labs=style==='lab',arts=style==='arts'
    const plinth=(science||arts)?4:0
    box(0,0,0,length-.18,4,width-3,style==='business'?brick:shadow,true)
    box(0,plinth,0,length,h-plinth,width,ivory)
    if(!plinth)colliders[colliders.length-1].d=width
    box(0,h,0,length+1.9,.44,width+1.7,white)
    for(let s of sides){
      let f=face(0,s*width/2,s===1?0:Math.PI)
      for(let i=0;i<floors;i++){
        let y=i*4,k=i===0&&plinth?-1.42:.06
        const shade=i===0?dark:i===floors-1?glass:i%2?0x314759:0x2e5663
        f.grid(0,y+.75,k,length-1.3,2.6,shade,1.18,1.88,0x748d94)
        f.panel(0,y+3.25,k+.05,length-1.3,.27,dark)
        if(labs&&i>0&&i<floors-1){
          for(let j=0;j<3;j++)f.panel(0,y+2.6+j*.2,k+.12,length-2,.12,0x223645)
        }
        f.box(0,y+3.57,.17,length+.26,.43,.95,i===1&&arts?brick:ivory)
        if(style==='business'&&i===floors-1)f.box(0,y-.3,.43,length,.74,.94,shadow)
      }
      let n=Math.max(1,Math.round(length/(science?13:7.3)))
      for(let i=0;i<=n;i++){
        const u=(i/n-.5)*(length-.65)
        f.box(u,0,.08,.58,h,.78,white)
        if(style==='business')f.box(u,h-4,.46,.32,4,1.6,white)
      }
      let end=face(s*length/2,0,s*Math.PI/2)
      for(let i=1;i<floors;i++){
        end.grid(0,i*4+.6,.06,width*.74,2.8,glass,1.2,1.7)
        end.box(0,i*4+.13,.24,width+.4,.42,.86,white)
      }
    }
    if(arts||style==='business'){
      const rise=style==='business'?3.7:2.15
      for(let s of sides){
        const l=length/2+.75,r=width/2+.42
        quad(p(-l,h+.45,s*r),p(l,h+.45,s*r),p(l,h+rise,0),p(-l,h+rise,0),tile)
        for(let i=-l+.5;i<l;i+=style==='business'?2.35:1.14)
          quad(p(i,h+.5,s*r),p(i+.18,h+.5,s*r),p(i+.18,h+rise+.05,0),p(i,h+rise+.05,0),style==='business'?white:0xd97a51)
      }
    }
    if(labs){
      box(0,h+2.8,0,length+3,.48,width-4,white)
      for(let i=2;i<length;i+=6)for(let s of sides)box(i-length/2,h+.42,s*3,.39,2.4,.44,white)
    }
    return {...F,length,h}
  }
  function round(x,z,r,h,flare=0){
    const {p}=frame(x,z),n=36
    function arc(i,y,rad){let a=i*2*Math.PI/n;return p(Math.cos(a)*rad,y,Math.sin(a)*rad)}
    function band(y,t,R,S,col){
      for(let i=0;i<n;i++){
        quad(arc(i,y,R),arc(i+1,y,R),arc(i+1,t,S),arc(i,t,S),col)
      }
    }
    const floor=flare?4:0
    const radius=y=>r-flare*(y-floor)/(h-floor)
    band(floor,h,r,r-flare,glass)
    for(let y=floor;y<h-.1;y+=1.25){
      const ledge=(y-floor)%3.75===0
      band(y,y+(ledge?.31:.085),radius(y)+.08,radius(y)+.08,ledge?dark:steel)
    }
    for(let i=0;i<n;i++){
      let j=i+(flare&&i%3===0?.4:.083)
      quad(arc(i,floor,r+.135),arc(j,floor,r+.135),arc(j,h,r-flare+.135),arc(i,h,r-flare+.135),flare?shadow:dark)
      if(flare&&i%3===0){const [u,,v]=arc(i,0,r-.8);frame(u,v).box(0,0,0,.62,4,.62)}
      quad(p(0,h,0),arc(i,h,r-flare),arc(i+1,h,r-flare),p(0,h,0),shadow)
    }
    band(h-.25,h+.2,r-flare+.24,r-flare+.24,white)
    for(let angle of [0,Math.PI/4])colliders.push({x,z,w:r*1.73,d:r*1.73,angle})
  }
  // The light stone paths sit below the road shoulders where they meet.
  function path(x,z,X,Z,w,level=0){
    const d=Math.hypot(X-x,Z-z),f=frame((x+X)/2,(z+Z)/2,Math.atan2(X-x,Z-z))
    f.box(0,-.065,0,w,.069+level,d,0xd9cebb)
    for(let sign of sides){
      f.box(sign*(w/2-.38),.004+level,0,.19,.011,d,0xa49888)
      f.box(sign*(w/2-.62),.004+level,0,.065,.011,d,0xf4e9d6)
    }
    for(let i=1;i<d;i+=2.15)f.box(0,.004+level,i-d/2,w,.007,.048,0xc4baa8)
  }
  function entrance(f){
    f.grid(0,.06,.11,5.8,3.39,dark,1.32,2.7,steel)
    f.box(0,3.46,1,8.6,.41,3.9,white)
    f.box(0,3.29,2.58,8.4,.16,.52,steel)
    for(let sign of sides){
      f.box(sign*3.6,0,1.9,.38,3.56,.38,ivory)
      f.panel(.23*sign,1,.29,.08,.59,white)
    }
  }
  function stairs(f,w,count){
    for(let i=0;i<count;i++)f.box(0,0,.23+i*.46,w,(count-i)*.155,.465,i%2?0xc8bfb0:0xd6cdbf)
  }

  // Engineering. The canopy turns upward over the exposed stair tower.
  const left=wing(20,-290,74,-227,13,5,'science')
  wing(74,-227,131,-278,13,5,'science')
  wing(51,-313,124,-273,12,4,'science')
  wing(29,-291,54,-311,9,3,'science')
  const L=left.length/2, curve=u=>20.65+5.8*((u+L)/(2*L))**1.55
  for(let i=0;i<20;i++){
    let a=-L+i*L/10,b=a+L/10,m=curve(a),n=curve(b),{p}=left
    if(i%2===0)left.box(a,20.4,6,.5,m-20.4,.52)
    if(i>3&&i%7<5)left.grid((a+b)/2,20.42,5,b-a,m-20.42,glass,1.2)
    quad(p(a,m,-6),p(b,n,-6),p(b,n,8),p(a,m,8),white)
    quad(p(a,m,8),p(b,n,8),p(b,n+.61,8),p(a,m+.61,8),white)
  }
  const stairsF=frame(74,-225,-.35)
  stairsF.box(0,0,-4,10.2,32,1.35,shadow,true)
  stairsF.box(0,0,1,9.65,28,9.3,0x4d8591,true)
  for(let a of [0,Math.PI/2,-Math.PI/2]){
    const f=stairsF.face(0,1,a),{p}=f
    f.grid(0,0,4.88,9.4,28,0x487a84,1.55,2,steel)
    for(let y=1;y<24;y+=4){
      quad(p(-4.7,y,5),p(.6,y+2,5),p(.6,y+2.42,5),p(-4.7,y+.42,5),0xb8d1cf)
      f.panel(2.58,y+2,5,4.15,.42,0xb8d1cf)
    }
  }
  stairsF.box(0,25.6,1,13.2,.65,13.8,white)
  for(let i=-5;i<5;i+=2){
    let {p}=stairsF
    quad(p(i,31,-3.28),p(i+2,31,-3.28),p(i+2,28,5.82),p(i,28,5.82),0x80b4bc)
  }
  const red=frame(134,-267,-.11)
  red.box(0,0,0,11,21,4.5,brick,true)
  // Deep circular reveals around the porthole in the brick screen.
  for(let i=0;i<40;i++){
    const r=(j,d,v)=>red.p(d*Math.sin(j*Math.PI/20),9+d*Math.cos(j*Math.PI/20),v)
    quad(r(i,3.25,2.28),r(i+1,3.25,2.28),r(i+1,3.6,2.68),r(i,3.6,2.68),ivory)
    quad(r(i,3.25,2.29),r(i+1,3.25,2.29),red.p(0,9,2.29),red.p(0,9,2.29),dark)
  }
  for(let u=-2;u<=2;u++)for(let y of [15,16,17])red.panel(u,y,2.31,.3,.39,shadow)
  entrance(stairsF.face(0,5.98))
  path(73,-220,64,-194,8.6)
  finish('理工大楼')

  // Business. Two oblique wings, red gallery and flared drum.
  for(let [x,z,X,Z] of [[142.75,-169.4,183,-229],[194.2,-136.6,226,-204]]){
    const {face,length}=wing(x,z,X,Z,16,6,'business')
    const f=face(-length/2,0,-Math.PI/2),{p}=f
    f.box(0,0,.25,16,24,.6,ivory)
    f.panel(0,.01,.58,16,3.7,brick)
    f.grid(4.1,4,.6,7.6,19.8,aqua,1.9,.88)
    f.box(5.4,4,.82,5.6,18,.47,ivory)
    for(let i=0;i<6;i++){
      f.grid(-4.3,.9+i*4,.63,6.6,2.19,dark,1.16,2.2)
      if(i>0&&i<5)for(let u of [3.41,4.7])f.panel(u,i*4+1,1.12,.72,1.62,dark)
      for(let j=0;j<4;j++)f.box(-4.3,i*4+3+j*.27,.78,7.45,.16,.48,shadow)
    }
    for(let s of sides){
      quad(p(0,24,.62),p(0,27.8,.62),p(8*s,24,.62),p(8*s,24,.62),s>0?aqua:ivory)
      quad(p(0,27.55,.82),p(8.4*s,23.89,.82),p(8.4*s,24.44,.82),p(0,28.1,.82),ivory)
    }
    f.box(0,4,.85,.39,25,.5,white)
  }
  wing(182,-230,232,-201,12,4,'business')
  const link=frame(174,-163,-.562)
  for(let i=0;i<3;i++)link.box(0,3.66+i*3.75,0,40,.97,4.6,i<2?brick:ivory)
  for(let i=-3;i<=3;i++)link.box(6*i,0,2,.62,11.5,.62,white,true)
  round(183,-143,7.55,12.7,1.48)
  path(173,-162,158,-132,8)
  path(139,-166,190,-133,6,.017)
  finish('经管大楼')

  // Humanities. A lower screened loggia in front of tiled roof wings.
  for(let [x,z,X,Z] of [[281,-84,276,-147],[350,-84,344,-151]]){
    const f=wing(x,z,X,Z,17,3,'arts')
    const front=f.face(-f.length/2,0,-Math.PI/2)
    for(let i=1;i<3;i++){
      front.grid(0,4*i+.75,.59,13,2.7,0x34515b,.51,.5,steel)
      front.box(0,4*i-.11,.7,18,.44,2.42)
    }
    front.box(0,12,.7,19,.48,3.52)
    wing(x-2,z-21,X,Z-9,16,5,'arts')
  }
  for(let [x,z] of [[277,-193],[312,-190],[344,-188]])wing(x,z,x-1,-150,17,4,'arts')
  wing(273,-143,346,-150,18,5,'arts')
  wing(275,-169,346,-166,10,3,'arts')
  for(let [x,z,h] of [[292,-131,24],[328,-135,35]]){
    const f=frame(x,z)
    f.box(0,0,0,8,h,10,shadow,true)
    for(let a of [0,Math.PI/2,-Math.PI/2]){
      let side=f.face(0,0,a)
      side.grid(0,1,a?4.07:5.07,5.7,h-1.4,glass,1.25,1.75,dark)
      for(let i=0;i<h;i+=4)side.box(0,i,a?4.19:5.19,5.75,.36,.3,steel)
    }
    for(let s of sides)f.box(s*3.44,0,4.9,1.12,h+1.85,1.14)
    f.box(0,h+1.27,4.9,7,.6,1)
    f.box(0,h,0,4,2.8,3,shadow)
    f.box(0,h+2,0,.12,5,.12,dark)
  }
  let hall=frame(310,-122)
  hall.box(0,0,0,22,15,22,shadow,true)
  hall.box(0,14.6,0,26,.8,27)
  hall.grid(0,2,11.09,21,12.52,aqua,1.23,1.75)
  for(let s of sides){
    hall.grid(s*6.55,3.6,11.23,6.6,10.6,dark,.47,.48,steel)
    for(let i of [3.14,10.37])hall.box(i*s,2,11.7,.53,12.7,.59)
  }
  stairs(hall.face(0,11),26,15)
  path(310,-105,310,-54,12.8)
  path(281,-96,303.6,-96,7)
  path(316.4,-96,349,-96,7)
  hall.grid(0,2.3,11.53,5.5,3.6,dark,1.1,2.67)
  hall.box(0,6.04,12.1,7.4,.41,2.25)
  finish('人文大楼')

  // Biochemistry. Fan plan and cylindrical glass stairs on three axes.
  for(let [x,z,X,Z] of [[25,-414,53,-469],[44,-391,91,-425],[55,-358,106,-371]]){
    let {face,length}=wing(x,z,X,Z,15,5,'lab')
    let end=face(length/2,0,Math.PI/2)
    round(X,Z,9.9,21.65)
    end.box(0,22.67,1.7,13.5,.56,18.2)
    entrance(end.face(0,9.91))
    path(X,Z,X+12*(X-x)/length,Z+12*(Z-z)/length,9)
    for(let s of sides){
      const side=end.face(s*10,2.63,s*Math.PI/2)
      for(let i=0;i<4;i++){
        for(let k=-1;k<=1;k++)side.panel(k*1.1,4*i+1.26,.05,.34,.92,dark)
      }
      end.box(7.89*s,0,2.63,4.17,17.5,10.76,ivory,true)
      end.box(5.3*s,20,6,.43,3,.43)
      for(let i=0;i<4;i++)end.panel(8.95*s,4*i+1,8.1,.83,2.64,dark)
    }
  }
  wing(24,-412,45,-389,9,3,'science')
  wing(45,-389,55,-356,9,3,'science')
  path(46,-401,98,-465,4.1)
  path(54,-372,127,-402,4.1)
  finish('生化大楼')
}
