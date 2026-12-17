// Film study, normalized to the front-on photograph in the XMU architecture series.
// Widths are inferred, not surveyed. Local +z faces the main gate.
export function buildTower({frame,box,face,hit,flat,lid,tube,flush,arch,pane}){
 const ivory=0xfffbf1,slip=0xe4dfd6,line=0xcec9c1,shade=0x928679,deep=0x2c383b
 const glass=0x547573, steel=0x819699,brick=0x974226,tile=0xe36136, beam=0x673528,pine=0x2f624c
 const sides=[-1,1]
 hit(0,45,63,33);hit(0,72,48,19)
 // Follow the first riser so bicycles stop at the foot of the curved stairs.
 for(let j=-10;j<=10;j++){
   const x=j*2.4,front=50.36+Math.sqrt(40.2**2-x*x)
   hit(x,(front+79)*.5,2.44,front-79)
 }
 for(const side of sides)hit(27*side,75,6.6,11)
 box(0,0,45,61.6,27.5,28,ivory)
 box(0,27.3,45,49.2,7.7,28,slip)
 box(0,35,45,37,5.6,28,deep)
 // The ground-level gallery opening has circular vents above it.
 // Narrow paired openings face the courts between the main wings.
 for (const s of sides){
   frame(s*31.551,55,s*Math.PI/2,()=>{
     for(let j=0;j<5;j++){
       const y=6.82+4.5*j
       for(const x of [-3.49,3.49]){
         flat(x,y+.87,.057,2.67,2.52,deep)
         for(const k of sides)flat(x+k*.69,y+.95,.086,1.17,2.35,glass)
         box(x,y+.75,.114,2.87,.15,.36,slip)
         flat(x,y+2.81,.098,2.63,.089,line)
       }
       flat(0,y,.037,12.93,.041,line)
       box(0,y,.21,.67,4.54,.41,ivory)
     }
     box(0,29.58,.09,13.47,.39,.91,slip)
     for(const x of [-5.84,5.84])box(x,5.97,.09,.39,23.71,.48,slip)
   })
   frame(31.79*s,62,s*Math.PI/2,()=>{
     for(const x of [-3.31,3.31]){
       tube([x,7.53,.11],[x,7.53,.26],.85,line,.85,14)
       tube([x,7.53,.26],[x,7.53,.31],.71,deep,.71,14)
       box(x,6.81,.35,.058,1.42,.043,steel)
       box(x,7.5,.35,1.42,.058,.043,steel)
     }
   })
 }
 for(const s of sides){
   frame(30.8*s,45,s*Math.PI/2,()=>{
     for(let j=0;j<6;j++)for(let i=-2;i<=2;i++)pane(4.9*i,1.4+4.36*j,0,3.2,2.59)
   })
   frame(24.62*s,45,s*Math.PI/2,()=>{
     for(let i=-2;i<=2;i++)pane(4.9*i,28.87,0,3,3.4)
   })
 }
 for(let j=0;j<3;j++){
   const row=[4,4,3][j],y=[0,18,35][j]
   for(let n=0;n<row;n++)for(let i=-3;i<=3;i++)flat(i*4.26,y+1.2+n*4.2,30.96,2.8,2.4,glass)
 }
 function glassBay(x,w,z,y,h,n,shutter=false){
   flat(x,y,z,w,h,deep)
   for(let i=0;i<n;i++){
     const f=y+(h/n)*i
     flat(x,f+.22,z+.04,w-.12,h/n-.4,glass)
     for(let k=-1;k<=1;k++)box(x+k*w/4,f+.16,z+.09,.065,h/n-.38,.07,steel)
     flat(x,f+.8,z+.11,w,.09,steel)
     box(x,f-.22,z+.08,w,.47,.63,slip)
     box(x,f+.18,z+.17,w,.07,.84,ivory)
     if(shutter)for(let k=0;k<4;k++)box(x,f+1.91+.29*k,z+.34,w,.092,.74,0xd5d3c9)
   }
 }
 // White stone returns on four pairs of continuous glass bays.
 // The projecting faces above the old podium used to hide the plinth completely.
 // Paint the lateral shutters in relief, including the returns in the recess.
 for (const s of sides) {
   for (let j=0;j<7;j++) {
     const y=6.35+j*3.655
     for(const [x,z,d] of [[11.98,62.3,5.9],[17.0,61.43,4.15]]) {
       box(s*x,y+.1,z,.23,3.44,d,glass)
       for(let k=0;k<5;k++)box(s*(x+(x<13?1:-1)*.145),y+.1,z+(k-2)*d*.2,.07,3.44,.05,deep)
       for(let k=0;k<4;k++)box(s*(x+(x<13?1:-1)*.26),y+1.91+.29*k,z,.47,.092,d,slip)
     }
   }
 }
 // A recessed central bay and three floors of diagonal bracing.
 glassBay(0,8,59.3,13,21.6,6)
 for(let j=0;j<3;j++)for(const s of sides){
   const y=16.88+j*3.63
   tube([0,y+3.26,60.57],[3.69*s,y,60.57],.14,steel,.14,6)
   tube([0,y+3.05,60.63],[3.5*s,y,60.63],.063,0xd6e3dc,.063,5)
   tube([s*3.7,y+.13,60.43],[s*3.7,y+3.66,60.43],.085,steel)
 }
 tube([0,17,60.57],[0,28.1,60.57],.13,steel)
 arch(0,33.1,63.12,7.8,1.46,ivory,.24)
 box(0,34.84,62.65,8.4,1.48,1.14,ivory);box(0,36.28,62.68,8.55,.18,1.29,slip)
 for(const s of sides){
   glassBay(s*14.51,5.43,59.35,6.35,29.24,8,true)
   glassBay(s*24.04,2.72,59.48,6.24,24.12,6)
   box(24.04*s,6.12,60.21,.28,24.36,.77,ivory)
   box(s*24.04,30.16,59.9,2.65,.58,1.43,slip)
   for(const [xx,ww,top,front] of [[7.89,8.08,39.15,65.3],[19.92,5.92,35.96,63.57],[28.47,6.15,29.64,61.72]]){
     const x=s*xx
     box(x,0,57.25,ww-.7,6.43,(front-57.6)*2,0xb6afa3)
     for(let j=0;j<13;j++)flat(x,.42+j*.47,front-.33,ww-.65,.04,0x817b70)
     const sill=xx<10?9.84:6.33
     box(x,sill,(front+47)/2,ww,top-sill,front-47,ivory)
     if(xx<10){
       // Recessed entrance at the head of the stairs. Two stone piers
       // flank a rusticated panel with a dark, red-framed wall plaque.
       box(x,5,front-.84,ww,4.85,1.02,0xc8c5bb)
       for(let i=1;i<8;i++)flat(x,5+i*.57,front-.31,ww,.025,0x867a70)
       for(const k of sides){
         box(x+k*2.74,5.05,front-.25,.89,4.8,1.28,ivory)
         box(x+k*2.74,5,front-.24,1.16,.5,1.51,line)
         box(x+k*2.74,9.4,front-.23,1.15,.36,1.5,line)
         box(x+k*1.92,5.1,front-.3,.5,4.31,.25,deep)
       }
       box(x,6.28,front-.27,2.96,2,.17,0xa44632)
       flat(x,6.45,front-.175,2.57,1.66,0xe1d9c8)
       flat(x,6.8,front-.14,2.13,.96,0x443738)
       for(let k=-1;k<=1;k++)flat(x,7.23+k*.19,front-.12,k===1?.91:1.63,.045,0xc4ab90)
       box(x,9.59,front-.41,ww+.52,.29,1.8,line)
     }
     if(xx>=10)box(x,6.23,front-.64,ww+.42,.37,1.83,line)
     box(x,top-.17,front-.3,ww+.31,.28,1.09,slip)
     for(let j=0;7.45+j*1.72<top;j++)if(7.45+j*1.72>sill)flat(x,7.45+j*1.72,front+.011,ww,.022,line)
     for(const r of sides)flat(x+r*ww*.286,sill+.14,front+.013,.021,top-sill-.38,line)
     for(const r of sides){
       const u=x+r*.463
       flat(u,top-3.41,front+.031,.81,1.59,shade)
       flat(u,top-3.28,front+.047,.69,1.43,deep)
     }
     box(x,top-3.43,front+.07,2.05,.09,.34,slip)
     if(xx<10)for(let j=0;j<6;j++){
        const v=s*6.99,y=14.47+j*3.59
        flat(v,y,front+.032,4.02,.73,shade)
        flat(v,y+.11,front+.05,3.86,.56,0x405258)
        for(const k of [-1,0,1])flat(v+k*.937,y+.08,front+.068,.069,.58,line)
        box(v,y-.07,front+.07,4.16,.14,.26,slip)
     }
   }
 }
 // Dark entrance and round medallion, with low stone retaining walls.
 box(0,5,60,7.65,8.21,2.68,deep)
 for(let j=-1;j<=1;j++){
   flat(j*2.33,5.14,61.38,2.23,4.19,glass)
   box(j*2.33,5.2,61.46,.077,3.47,.093,steel)
   box(j*2.33,6.49,61.45,2.3,.094,.161,steel)
   for(const k of sides)box(j*2.33+k*.12,6.22,61.55,.056,.6,.091,line)
   box(j*2.33,8.67,61.4,2.33,.085,.15,shade)
 }
 box(0,9.72,62.2,7.73,3.27,2.83,ivory)
 for(const s of sides)box(s*1.82,9.7,63.7,.21,3.3,.44,line)
 box(0,9.61,63.04,7.82,.3,3.55,line)
 box(0,9.51,63.3,7.73,.13,3.41,ivory)
 for(let n=0;n<32;n++){
    const c=t=>[1.03*Math.cos(t),11.39+1.03*Math.sin(t),63.72],a=n*.19635
    face(0x677077,[0,11.39,63.72],c(a),c(a+.19635))
    tube(c(a),c(a+.19635),.056,shade)
 }
 for(let i=-8;i<=8;i++)box(i*1.94,38.79,61.64,.4,3.13,1.44,beam)
 for(const s of sides){
   box(s*16.35,33.26,48.15,9.44,4.3,23.28,deep)
   box(s*24.86,28.4,48.45,9.8,3.49,23.01,deep)
   for(let i=-3;i<=3;i++){
     box(s*18.66+i*1.14,35.48,60.93,.28,3.93,.56,beam)
     box(s*25.5+i*1.15,29.45,59.96,.31,4.34,.58,beam)
   }
   for(let j=0;j<6;j++)box(s*14.43,14.55+j*3.57,60.56,4.65,.095,.72,slip)
 }
 box(0,38.53,60.6,32.58,.29,3.02,beam)
 box(0,38.26,61.56,33.63,.29,1.13,0x914326)
 box(0,36.3,62.03,8.41,.19,2.04,slip)
 for(let i=-2;i<=2;i++)box(i*1.8,36.48,61.06,.32,2.44,.63,beam)
 for(let i=0;i<10;i++){
   const a=i*Math.PI/5,b=a+.63
   tube([.82*Math.cos(a),11.39+.82*Math.sin(a),63.77],[.82*Math.cos(b),11.39+.82*Math.sin(b),63.77],.039,line)
 }
 tube([0,10.87,63.83],[0,11.87,63.83],.076,line)
 function roof(x,z,w,d,base,rise,open=false){
   const point=(u,v,s)=>[x+u,base+rise*(v*.81+v*v*.19)+.74*Math.pow(Math.abs(2*u/w),5),z+s*d*(1-v)*.5]
   for(const s of sides){
     const n=Math.round(w/.28)
     for(let j=0;j<n;j++){
       const a=(j/n-.5)*w,b=a+w/n
       const cut=open&&Math.abs((a+b)/w)<.64
       for(let l=0;l<4;l++){
         if(cut&&l===3)continue
         const v=l/4,q=(l+1)/4
         face([tile,0xe76e3d,0xe9743e,0xe86838,0xd65b31][j%5],point(a,v,s),point(b,v,s),point(b,q,s),point(a,q,s))
         // Use a continuous pair of folded tile cheeks instead of four
         // capped pipes per pantile. They follow the curve at each subdivision.
         const mid=t=>{const p=point(a+.054,t,s);p[1]+=.06;return p}
         face(0xf37c44,point(a,v,s),mid(v),mid(q),point(a,q,s))
         face(0xc85936,mid(v),point(a+.113,v,s),point(a+.113,q,s),mid(q))
       }
       if(cut&&j%5===0)tube(point(a,.65,s),point(a,.876,s),.094,ivory,.089,4)
       if(j%3===0){
         const p=point(a,0,s)
         box(p[0],p[1]-.46,p[2]-s*.63,.224,.37,1.49,beam)
       }
       const p=point(a,0,s),q=point(b,0,s)
       face(brick,p,q,[q[0],q[1]-.26,q[2]],[p[0],p[1]-.26,p[2]])
     }
     for(const u of [-w/2,w/2])tube(point(u,0,s),point(u,1,s),.188,slip,.26,5)
     const bays=Math.ceil(w/2.35)
     for(let i=0;i<=bays;i++){
       const p=point(w*(i/bays-.5),0,s)
       box(p[0],base-2.81,p[2]-s*2.31,.39,2.63,.52,beam)
       box(p[0],p[1]-1.28,p[2]-s*1.61,.34,.46,3,beam)
       box(p[0],p[1]-.93,p[2]-s*1.46,.57,.37,3.29,0x7f3928)
     }
     box(x,base-2.3,z+s*(d*.5-2),w+.13,.34,.5,beam)
     box(x,base-.73,z+s*(d*.5-1),w+.1,.39,.74,beam)
   }
   // The central saddle is open to the sky. Thin horizontal ties
   // connect the two runs of white teeth to the ridge on each side.
   if(open)for(const s of sides) {
     for(const u of [-1.08,1.08]){
       tube(point(u,.235,s),point(u,1,s),.15,ivory,.155,6)
       tube(point(u,.235,s),point(u,.75,s),.094,ivory,.124,6)
       tube(point(u,.76,s),point(-u,.9,s),.073,slip,.073,4)
     }
     for(const k of sides) {
       tube(point(k*.91,.876,s),point(k*w*.32,.876,s),.125,ivory,.125,5)
       tube(point(k*w*.416,.8,s),point(k*w*.416,1,s),.12,ivory,.12,4)
     }
   }
   if(!open&&rise>6.8) {
     const p=Math.sign(x)
     // White ridge-end panel visible from Jiageng Square.
     const k=x+p*w*.31, y=base+rise+.32
     box(k,y,z,2.81,2.14,.57,ivory)
     for(const s of sides){
       box(k,y+.34,z+s*.28,2.4,1.28,.07,line)
       box(k,y+.45,z+s*.305,2.16,1.07,.08,ivory)
     }
     tube([k-p*1.74,y+2.02,z],[k+p*1.74,y+2.66,z],.223,slip,.22,5)
   }
   // From the aerial pass both side gables show a white inner truss
   // rising from terracotta infill, rather than a solid red triangle.
   if(open||rise>6.8)for(const side of sides){
      const X=x+side*(w*.5-.57)
      const gap=d*.5-.65
      box(X,base-.22,z,.44,rise+.44,.47,slip)
      for(const s of sides){
        const end=[X,base+.32,z+s*gap]
        tube(end,[X,base+rise+.13,z],.21,ivory,.21,4)
        tube([X,base+.61,z+s*gap*.7],[X,base+.61,z],.17,line,.17,4)
        box(X,base-.28,z+s*gap*.51,.34,1.75,.32,beam)
      }
   }
   for(let j=0;j<36;j++){
     const at=k=>[x+(k/36-.5)*(w+2.31),base+rise+.28+1.53*Math.pow(Math.abs(k/18-1),4),z]
     tube(at(j),at(j+1),.269,slip,.269,7)
   }
 }
 // The top is a perforated steep pitched frame, not a pagoda-like stack of flat hips.
 for(const side of sides){
    roof(side*25.93,47.2,9.94,29.46,33.51,7.1)
    roof(side*19.12,47.32,9.17,33.61,38.96,7.15)
    box(side*19.15,35.7,47.39,7.62,2.19,22.72,beam)
    roof(side*13.56,48.2,8.9,21.18,41.89,3.93)
 }
 roof(0,48.74,32.9,36.23,41.98,3.68)
 roof(0,49.5,21.7,23.5,46.26,11.92,true)
 flush('主三 · 内凹拱窗、六道横窗及镂空屋脊')
 box(0,0,65.44,63.42,5.03,8.69,0xc1b9ad)
 // Concentric risers form the fan-shaped foot of the main staircase.
 for(let k=0;k<31;k++){
   const y=.04+k*.1613
   const radius=40.2-k*.46
   const f=a=>[Math.sin(a)*radius,y,50.36+Math.cos(a)*radius]
   for(let j=0;j<44;j++){
     const p=f((j-22)*.0311),q=f((j-21)*.0311)
     const granite=[0xbfb8af,0xc9c1b5,0xbcb5a9,0xc8beb3,0xcac3b9]
     const seed=.5+.49*Math.sin(11.11*k+31.71*j+17.83*k*j)
     face(granite[Math.floor(seed*5)],p,q,[q[0],y+.17,q[2]],[p[0],y+.17,p[2]])
     face(0xe6ddd1,[p[0],y+.17,p[2]],[q[0],y+.17,q[2]],[q[0]*.975,y+.17,q[2]-.63],[p[0]*.975,y+.17,p[2]-.63])
   }
 }
 box(0,4.9,70.2,33.5,.32,12.83,0xd8cfc1)
 // The photograph shows reddish bands running down the landing, paired
 // cuboid bonsai plinths and two circular planted bowls on the first landing.
 for(const s of sides){
   for(const i of [4.51,11.86]){
     lid(i*s,5.236,70.63,1.07,11.85,0xb68a78)
     for(const k of sides)lid((i+.53*k)*s,5.24,70.63,.083,11.85,0x846056)
   }
   for(let k=0;k<7;k++){
     const y=.22+k*.649,x=s*(27-k*2.1),z=78-k*1.38
     box(x,0,z,6.55,y+1,5.21,line)
     box(x,y+.89,z,6.73,.16,5.33,slip)
     box(x,y+1.06,z,6.06,.18,4.72,pine)
     for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++){
       const u=x+a*1.17,v=z+b*1.44
       const q=.25+.09*Math.cos(23*u+47*v)
       box(u,y+1.21,v,1.18,q,1.49,[0x769349,0x75914b,0x708b42][(a+b+9)%3])
     }
   }
   for(const [x,z] of [[5.6,75.6],[8.2,67.93]]){
      box(x*s,5.22,z,2.94,1.03,2.16,0xc8c5bb)
      box(x*s,6.14,z,3.08,.16,2.37,0xe4ded3)
      clippedTree(x*s,6.28,z,1.09)
   }
   tube([11.35*s,5.22,74.11],[11.35*s,6.17,74.11],1.84,line,2.01,17)
   tube([11.35*s,6.13,74.11],[11.35*s,6.26,74.11],2.08,slip,2.08,17)
   clump(11.35*s,6.34,74.11,1.91,.62,1.99,1)
 }
 function clump(x,y,z,w,h,d,light=0){
    const color=light?[0x7d9442,0x74883f,0x8da64e]:[0x385536,0x47663d,0x59723a]
    const v=(j,k)=>{
      const a=j*Math.PI/6,b=k*Math.PI/4, r=Math.sin(b)*(1+.085*Math.sin(7*j+11*k))
      return [x+w*r*Math.cos(a),y-h*Math.cos(b),z+d*r*Math.sin(a)]
    }
    for(let j=0;j<12;j++)for(let k=0;k<4;k++)face(color[(j*11+k*3+Math.round(Math.cos(j*k))+6)%3],v(j,k),v(j+1,k),v(j+1,k+1),v(j,k+1))
 }
 function clippedTree(x,y,z,w){
    tube([x,y,z],[x,y+.46,z],w*.64,0x605546,w*.96,9)
    tube([x,y+.44,z],[x+.16,y+2.28,z],.17,0x615442,.087,6)
    for(let i=0;i<3;i++)clump(x+.245*Math.cos(i*3+x),y+.84+i*.674,z,w*(1.21-.22*i),.46,w*(1-.22*i))
 }
 flush('主三 · 扇面石阶')
}
