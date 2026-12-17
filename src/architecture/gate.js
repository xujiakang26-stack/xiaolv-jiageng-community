// Reconstruction of the main entrance seen from the east.
// Front: https://zzxq.xmu.edu.cn/images/24/09/18/1ghfmburxl/2.jpg
// Side:  https://zzxq.xmu.edu.cn/Uploads/image/20130903/20130903032416_97843.jpg
// Metric proportions inferred from the aligned views. No imported textures.
export function buildGate({frame,hit,box,tube,lid,face,flush}){
  const tau=2*Math.PI, ivory=0xfffcf3, shade=0xe7dfcf, trim=0xc3b8a6
  const warm=0xdec0aa, granite=0xd4b39a, dark=0x393941, jade=0x72b5ac, mint=0x408279
  const angular=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)]
  const polar=(r,y,n,dir=1)=>Array.from({length:n},(_,i)=>angular(dir*tau*i/n,r,y))
  const column=(x,z,large)=>{
    frame(x,z,0,()=>{
      const r=large?.815:.674,cap=large?11.44:4.72
      hit(0,0,2.22*r,2.22*r)
      tube([0,.135,0],[0,.262,0],r*1.24,dark,r*1.24,32)
      tube([0,.263,0],[0,.553,0],r*1.24,0x41424a,r*1.014,32)
      tube([0,.554,0],[0,cap,0],r*.96,granite,r*.96,30)
      const courses=large?7:3
      for(let i=0;i<courses;i++){
        const a=.554+(cap-.554)*i/courses,b=.554+(cap-.554)*(i+1)/courses
        if(i<2){
          tube([0,a,0],[0,b-.02,0],r,i===1?0xe1c5ac:warm,r,48)
        }else{
          // Alternating concave slots run continuously along the upper stone drums.
          const border=[]
          for(let n=0;n<32;n++)for(const [step,depth] of [[0,1],[.17,1],[.47,.965],[.69,.965]])
            border.push(angular(tau*(n+step)/32,r*depth,0))
          for(let n=0;n<border.length;n++){
            const [x,,z]=border[n],[u,,v]=border[(n+1)%border.length]
            face([0xe7c6ab,warm,0xcfac91,0xe0bfa3][n%4],[x,a,z],[x,b-.018,z],[u,b-.018,v],[u,a,v])
          }
        }
        tube([0,b-.028,0],[0,b+.004,0],r*1.002,0x977866,r*1.002,36)
      }
      tube([0,cap,0],[0,cap+.129,0],r*1.015,trim,r*1.015,36)
      tube([0,cap+.129,0],[0,cap+.171,0],r,ivory,r,36)
      if(large){
        for(const sign of [-1,1]){
          box(.21*sign,11.609,0,.14,1.77,.44,ivory)
          box(0,11.61,.21*sign,.23,1.76,.12,shade)
        }
        box(0,12.65,0,.7,.22,.7,ivory)
      }
    })
  }
  // Rectangular steel members, including the tapered diagonal rafters.
  function strut(start,end,w,h,c=ivory){
    const [x,y,z]=start,[u,v,t]=end
    const len=Math.hypot(u-x,t-z)||1,diag=Math.hypot(u-x,t-z,v-y)
    const sx=(z-t)/len*w*.5,sz=(u-x)/len*w*.5
    const hx=-(v-y)*(u-x)*h/(2*len*diag), hy=len*h/(2*diag),hz=-(v-y)*(t-z)*h/(2*len*diag)
    const section=([a,b,c])=>[[a+sx+hx,b+hy,c+sz+hz],[a-sx+hx,b+hy,c-sz+hz],[a-sx-hx,b-hy,c-sz-hz],[a+sx-hx,b-hy,c+sz-hz]]
    const A=section(start),B=section(end)
    for(let i=0;i<4;i++)face(c,A[i],A[(i+1)%4],B[(i+1)%4],B[i])
    face(c,...A);face(c,...B.reverse())
  }
  function cap(){
    for(const i of [0,1,2,3])frame(0,0,i*Math.PI/2,()=>{
      // Open centre and square top frame, with shallow green eaves.
      box(0,12.61,2.15,4.57,.32,.28,ivory)
      box(0,13.05,2.15,4.57,.21,.19,shade)
      box(0,12.21,5.21,10.54,.227,.16,ivory)
      box(0,13.97,2.12,4.53,.22,.21,ivory)
      for(const k of [-1,1]){
        box(k*2.15,12.42,3.73,.19,.22,3.12,ivory)
        strut([k*2.15,12.66,2.16],[k*5.2,12.32,5.2],.19,.25)
        strut([k*2.15,12.74,2.16],[k*3.77,13.05,2.5],.18,.21)
        strut([k*2.15,12.25,2.16],[k*2.15,12.72,4.39],.18,.22)
        strut([k*2.14,12.78,2.16],[k*2.14,13.5,2.88],.18,.17)
        strut([k*2.15,13.74,2.15],[k*4.67,12.64,4.67],.19,.18)
      }
      // Radial ribs stop at the box frame. The undercroft is open to the sky.
      for(let j=-9;j<=9;j++){
        strut([j*.222,14.07,2.15],[j*.527,12.3,5.19],.112,.127)
        strut([j*.222,14.09,2.16],[j*.46,12.9,4.57],.068,.051,mint)
      }
      for(let j=-9;j<9;j++){
        const p=a=>[a*.223,14.13,2.17],q=a=>[a*.48,12.84,4.66]
        face([0x7ebbaf,0x7eb8ae,0x82c3b4,0x8abfb4,0x91b8ab][(j+10+i)%5],p(j),p(j+1),q(j+1),q(j))
        face(j%2?0xb2c9ba:0x9ebdad,[j*.223,14.063,2.17],[(j+1)*.223,14.063,2.17],[(j+1)*.48,12.761,4.66],[j*.48,12.761,4.66])
      }
      box(0,12.795,4.65,9.3,.101,.12,jade)
      tube([-4.95,12.67,4.93],[4.95,12.67,4.93],.052,ivory)
      for(let n=-4;n<=4;n++)strut([n*1.085,12.62,4.98],[n*1.085,12.77,4.62],.059,.064)
      // Four concave white finials project above the square opening.
      const pt=u=>[u*2.15,14.21+.76*u*u,2.11]
      for(let k=0;k<14;k++){
        const a=k/7-1,b=(k+1)/7-1
        for(const s of [1,-1]){
          const A=pt(a),B=pt(b)
          const C=[B[0],B[1]+.124,B[2]+.15*s],D=[A[0],A[1]+.124,A[2]+.15*s]
          face(ivory,A,B,C,D)
          tube(D,C,.036,ivory,.035,5)
        }
      }
      tube([0,14.12,2.12],[0,14.264,2.12],.155,ivory)
      for(const k of [-1,1])strut([k*1.195,14.1,2.12],[k*1.142,14.55,2.12],.14,.13)
    })
    for(const [radius,y] of [[1.06,12.12],[.67,11.68]]){
      const loop=polar(radius,y,22)
      for(let k=0;k<loop.length;k++)tube(loop[k],loop[(k+1)%loop.length],.045,ivory,.045,5)
    }
    for(let k=0;k<8;k++){
      const a=tau*k/8
      tube(angular(a,1.06,12.12),angular(a,.665,11.68),.022,0xbaa079)
      if(k%2===1)tube(angular(a,1.06,12.12),angular(a,2.98,14.02),.024,ivory)
    }
    tube([0,11.77,0],[0,11.9,0],.587,0x947452,.58,16)
    tube([0,11.68,0],[0,11.775,0],.383,0xfff5cc,.587,16)
  }
  function scroll(x,z,a){
    frame(x,z,a,()=>{
      box(0,3.79,.15,.74,.77,.73,warm)
      box(0,4.52,.16,.85,.156,.76,shade)
      tube([0,4.074,.49],[0,4.074,.85],.323,warm,.323,23)
      let p
      for(let k=0;k<=28;k++){
        const q=k/28,rad=.29-.241*q,a=q*tau*1.47
        const n=[Math.cos(a)*rad,4.074+Math.sin(a)*rad,.865]
        if(p)tube(p,n,.026,0xf1d6b7,.026,5)
        p=n
      }
    })
  }
  function serviceRoom(){
    box(0,.152,0,4.1,.445,4.19,0x393c44)
    box(0,.59,0,3.91,2.34,3.89,0x32616a)
    for(let j=0;j<4;j++)frame(0,0,j*Math.PI/2,()=>{
      box(0,.55,1.97,4.03,.19,.082,trim)
      box(0,2.93,1.96,4.04,.236,.19,ivory)
      for(let n=-7;n<=7;n++)box(n*.249,.736,1.963,.019,2.198,.029,0x839595)
      for(let n=1;n<9;n++)box(0,.735+n*.244,1.966,3.68,.016,.031,0x8b9b94)
      box(0,.584,1.99,.119,2.354,.094,shade)
      for(let d of [-1,1])scroll(d*2.15,2.614,0)
      tube([-2.05,3.826,3.196],[2.05,3.826,3.196],.089,ivory)
      box(0,4.122,3,3.8,.067,.48,0x79b3ac)
      box(0,4.169,3.25,3.8,.039,.04,0x45625c)
    })
    box(0,3.19,0,4.19,.29,4.18,shade)
    // The glass-block shoulder casts a narrow shadow along the sill.
    box(0,.494,0,4.09,.081,4.12,trim)
    box(0,3.156,0,4.21,.048,4.21,0x5f6360)
    hit(0,0,4.32,4.32)
  }
  function sideCanopy(){
    for(const i of [-1,1])for(let j=0;j<=3;j++){
      const z=(j-1.5)*2.59
      box(2.07*i,.15,z,.103,3.11,.106,0xbfc4c2)
      box(2.07*i,.14,z,.19,.18,.196,dark)
    }
    const point=(q,z)=>[2.14*q,3.48-.32*q*q,z]
    for(let n=0;n<16;n++){
      const a=n/8-1,b=(n+1)/8-1
      face(0x484b54,point(a,-3.91),point(a,3.91),point(b,3.91),point(b,-3.91))
      for(let j=0;j<=3;j++){
        const z=(j-1.5)*2.59
        tube(point(a,z),point(b,z),.049,0xbdc4bc,.049,5)
      }
    }
    for(const k of [-1,1])box(2.14*k,3.08,0,.098,.137,7.88,0xb1b5ba)
  }
  function topiary(x,z){
    frame(x,z,0,()=>{
      tube([0,.191,0],[0,.67,0],.783,0x997552,.934,8)
      tube([0,.601,0],[0,.716,0],.942,0xbd9883,.953,8)
      tube([0,.71,0],[0,.724,0],.821,0x5c5548,.812,8)
      tube([0,.722,0],[0,1.68,0],.121,0x756049,.069,7)
      const r=(i,k)=>.9+.102*Math.sin(i*87.2+k*1.481)
      const leaf=[0x315737,0x4d703d,0x326245,0x506b3e,0x4e7d49,0x477333]
      // Radial tufts break the outline of the clipped shrub without leaf cards.
      for(let j=0;j<136;j++){
        const a=j*2.399963,b=Math.acos(1-(j+.5)/68)
        const point=(u,v,d)=>angular(a+u,Math.sin(b+v)*d,2.14+Math.cos(b+v)*d*1.09)
        const rad=.984+.09*Math.sin(a*2.53)
        face(leaf[(j*5)%6],point(-.19,.04,.8),point(.11,.13,rad),point(.02,-.16,rad+.07),point(-.19,-.11,.89))
      }
      for(let k=0;k<24;k++){
        const ring=(j,i)=>{
          const b=Math.PI*i/13-.5*Math.PI,ang=tau*j/24+r(j,i)*.083
          return angular(ang,.998*Math.cos(b)*r(j,i),2.168+Math.sin(b)*r(j,i)*1.12)
        }
        for(let i=0;i<13;i++){
          const n=(k+1)%24,tone=(i*3+k*5+Math.floor(3*Math.sin((i+k)*3))+6)%6
          face(leaf[tone],ring(k,i),ring(k,i+1),ring(n,i+1),ring(n,i))
        }
      }
    })
  }
  for(const s of [-1,1])frame(12.55*s,259,0,()=>{
    box(0,.035,0,8.14,.13,13.12,0xb5aaa0)
    lid(0,.168,0,8,12.97,0xcac2b3)
    // Granite service aprons and curb caps observed in the overhead view.
    lid(s*4.66,.112,0,3.25,11.72,0xcac2b3)
    box(0,.125,6.49,8.07,.083,.145,0xe4ded3)
    for(const k of [-1,1])box(k*3.99,.125,0,.126,.083,12.95,0xe4ded3)
    for(const j of [-1,1])for(const k of [-1,1])column(j*2.15,k*2.15,true)
    cap();serviceRoom()
    frame(s*5.359,0,0,sideCanopy)
    topiary(0,4.712)
    frame(s*9.594,0,0,()=>{
      box(0,.035,0,6.37,.13,14.74,0xb5aaa0)
      box(0,.165,0,4,.29,12.57,dark)
      for(const i of [-1,1])for(const j of [-3,-1,1,3])column(i*1.84,j*1.92,false)
      for(let j=-1;j<=1;j++)frame(0,j*3.84,0,()=>{
        box(0,.38,0,3.74,3.63,3.87,0x80908b)
        box(0,4.025,0,3.6,.095,3.825,0x5c514a)
        for(let i=-1;i<=1;i++)box(i*.96,.49,0,.79,2.76,3.895,0x32616a)
        for(const d of [-1,1])frame(2.31*d,0,d*Math.PI/2,()=>{
          tube([-1.85,3.826,.298],[1.85,3.826,.298],.089,ivory)
          box(0,4.126,.185,3.96,.076,.751,0x8bc0b5)
          box(0,4.093,.596,3.96,.065,.103,ivory)
          for(const k of [-1,1])scroll(k*1.91,0,0)
        })
      })
      for(const d of [-1,1])frame(0,6.12*d,d===1?0:Math.PI,()=>{
        tube([-1.85,3.826,.298],[1.85,3.826,.298],.089,ivory)
        box(0,4.126,.185,3.96,.076,.751,0x8bc0b5)
        box(0,4.093,.596,3.96,.065,.103,ivory)
        for(const k of [-1,1])scroll(k*1.91,0,0)
      })
      hit(0,0,4.6,12.26)
    })
    // The folded pedestrian rail and the channel along the sides of the main vehicular bay.
    for(let j=0;j<11;j++)for(const d of [-1,1]){
      let x=s*3.34
      tube([x,.176,j*.41-2],[x,1.344,j*.41-2+.38*d],.025,0x737775)
      tube([x,.166,j*.41-2],[x,1.46,j*.41-2],.033,0xa1a09b)
    }
    for(let i of [-1,1]){
      let x=-3.48*s,z=i*3.69
      box(x,.172,z,.74,1.213,.57,0x39434a)
      for(let j=-1;j<=1;j++)strut([x-.365,.33+j*.293+.35,z+i*.291],[x+.365,.742+j*.293+.35,z+i*.291],.021,.146,0xe4b044)
    }
    for(let i=0;i<8;i++){
      const a=-4.765+1.19*i
      box(-12.28*s,.124,a,.09,1.07,.062,0xb3ab94)
      tube([-12.28*s,1.199,a],[-12.28*s,1.199,a+.98],.026,0x9c9687)
      if(i===0||i===7)box(-12.28*s,.126,a,.21,1.12,.11,0x383b44)
    }
    flush('中门 · '+(s<0?'南':'北')+'侧博士帽与门廊')
  })
  hit(0,259,.7,12.45)
  box(0,.059,259,1.22,.071,13.06,0xb6ab98)
  box(0,.13,259,.31,.039,12.74,0x898378)
  for(let i=-5;i<=5;i++)box(0,.17,259+i*1.16,.286,.018,.441,0xe8b053)
  for(const s of [-1,1]){
    box(s*10.14,.014,260,3.15,.112,13.56,0xc8bca7)
    for(let t=0;t<2;t++){
      const x=s*(9.14-t*.51),z=265+t*1.24
      box(x,.114,z,.08,.96,.08,ivory)
      strut([x,1.062,z],[x-.51*s,1.062,z+1.24],.06,.08,ivory)
      for(let j=0;j<7;j++)box(x-.51*s*j/7,.19,z+1.24*j/7,.022,.86,.022,ivory)
    }
  }
  // Granite joints emphasise the central axis without introducing a fictitious sign.
  for(let i=-5;i<=5;i++)lid(i*6.45,.063,268,.104,39,0x98938b)
  for(let i=0;i<=5;i++)lid(0,.064,248.5+i*6.45,64.53,.104,0x98938b)
  flush('中门 · 前坪')
}
