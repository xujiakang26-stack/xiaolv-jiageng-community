// Teaching wings for the architectural film. Proportions estimated from plates
// 4, 8 and 12: https://news.xmu.edu.cn/info/1771/480011.htm
// Standalone film geometry. Coordinates share the existing group and arcade axes.
export function buildWing({frame,box,flat,tube,lid,face,hit,flush,pane,arch,roof},s,no,x0,z0){
  const white=0xfffdf3,wall=0xfff8e9,shade=0xe1d9c8,stone=0xc9b69f,ash=0xa79d92
  const stone2=0xc8c5bb,concrete=0xaba99f,brick=0xba523c,brick2=0xa44632
  const tile=0xe36136,timber=0x794637,glass=0x32616a,glass2=0x547573,deep=0x253c40
  const side=[-1,1],pi=Math.PI
  const x=n=>s*(x0+n),z=n=>z0+n
  // Cream painted reveals, green glass and a narrow top light.
  function windowPair(X,Y,Z,w,h,t=0){
    flat(X,Y-.05,Z+.018,w+.13,h+.11,0xc7c5b9)
    flat(X,Y,Z+.034,w,h,deep)
    for(const k of side){
      flat(X+k*w*.25,Y+.075,Z+.048,w*.5-.16,h*.68,t%3===2?glass2:glass)
      flat(X+k*w*.25,Y+h*.76,Z+.048,w*.5-.16,h*.20,t%2?0x739397:0x598698)
      flat(X+k*w*.25,Y+.07,Z+.063,.047,h*.685,0x677471)
    }
    flat(X,Y-.08,Z+.082,.13,h+.19,white)
    flat(X,Y+h*.72,Z+.081,w,.09,white)
    flat(X,Y-.11,Z+.09,w+.2,.105,shade)
  }
  function rusticated(X,Z,w,h,d){
    box(X,0,Z,w,h,d,stone2)
    for(let i=.39;i<h-.04;i+=.455)flat(X,i,Z+d/2+.016,w,.024,0x898880)
    box(X,.08,Z,w+.12,.2,d+.14,ash)
    box(X,h-.15,Z,w+.17,.16,d+.17,concrete)
  }
  function masonryPanel(X,Z,w,h,y=4.6){
    box(X,y,Z-.51,w,h-y,1.02,white)
    for(let b=y+1.65;b<h-.3;b+=2.03)flat(X,b,Z+.024,w,.031,0xe8e4d9)
    for(let i=1;i<Math.ceil(w/2.65);i++)flat(X-w*.5+w*i/Math.ceil(w/2.65),y,Z+.025,.021,h-y,0xeae5dc)
    box(X,h-.14,Z-.53,w+.11,.21,1.22,shade)
  }
  // The long paired blocks follow the splay visible in the aerial photographs.
  function row(a,b,c,d,width,orientation,first,last){
    const dx=x(c)-x(a),dz=d-b,L=Math.hypot(dx,dz)
    frame((x(a)+x(c))/2,z((b+d)/2),Math.atan2(-dz,dx),()=>{
      box(0,0,0,L+.12,4.68,width,brick)
      box(0,4.66,0,L+.14,16.68,width,wall)
      box(0,4.35,0,L+.19,.35,width+.76,stone2)
      box(0,21.2,0,L+.14,.29,width+.61,white)
      hit(0,0,L,width)
      for(const dir of side)frame(0,dir*width*.5,dir>0?0:pi,()=>{
        const bays=Math.max(3,Math.round(L/4.39)),step=L/bays
        for(let j=0;j<bays;j++){
          const a=step*(j+.5)-L*.5
          flat(a,.9,.019,step*.65,2.71,deep)
          flat(a,1.05,.034,step*.59,2.42,glass)
          flat(a,1,.044,.083,2.47,0x86a19d)
          flat(a-.003,.83,.051,step*.72,.19,white)
          for(let i=0;i<4;i++)
            windowPair(a,5.6+i*4.12,0,step*.635,2.61,i+j+no)
          if(dir===orientation){
            const u=a-step/2
            box(u,0,.19,step*.28,4.43,.55,stone2)
            for(let y=.45;y<4.34;y+=.46)flat(u,y,.49,step*.28,.025,0x93938a)
            for(let i=0;i<7;i++){
              const a1=-1+i*2/7,a2=-1+(i+1)*2/7
              const y=k=>3.32+.37*(1-k*k)
              face(white,[a+a1*step*.36,y(a1),.09],[a+a2*step*.36,y(a2),.09],
                [a+a2*step*.36,y(a2)+.16,.09],[a+a1*step*.36,y(a1)+.16,.09])
            }
            box(a,4.68,.14,.17,16.47,.33,white)
            if(j%3===1)box(u,4.74,.14,.46,16.52,.48,white)
          }else{
            for(let k=0;k<4;k++)flat(a,4.73+k*4.12,.052,step,.58,brick)
          }
        }
      })
      // Continuous pitched tiles. The longer gabled seam lifts only at the ends.
      const ht=21.77,r=width*.5+1.19,lo=-L*.5-(first?1.3:.18),hi=L*.5+(last?1.29:.18)
      box(0,21.42,0,L+.4,.45,width+.52,timber)
      for(const dir of side){
        const A=[lo,ht,dir*r],B=[hi,ht,dir*r],C=[hi,ht+4.16,0],D=[lo,ht+4.16,0]
        if(a===7.5&&dir===-s){
          // The inner plane of each long roof is open over the gallery.
          // Skylights are holes in the tile field, with rendered reveals,
          // return rafters and a shadowed lower deck visible through them.
          const P=(u,t,v=0)=>[u,ht+4.16*t+v,dir*r*(1-t)]
          const Q=(u,v,x,y,c)=>face(c,P(u,x),P(v,x),P(v,y),P(u,y))
          const left=lo+4.3,right=hi-18.6,n=Math.round((right-left)/4.2),step=(right-left)/n
          Q(lo,left,0,1,tile);Q(right,hi,0,1,tile)
          Q(left,right,0,.14,tile);Q(left,right,.72,1,tile)
          for(let k=0;k<n;k++){
            const u=left+step*k,v=u+step
            Q(u,u+.56,.14,.72,white)
            for(const x of [u,u+.56]){
              face(shade,P(x,.14),P(x,.72),P(x,.72,-.64),P(x,.14,-.64))
            }
            face(timber,P(u+.56,.72),P(v,.72),P(v,.72,-.58),P(u+.56,.72,-.58))
            box(u+.24,21.71,dir*r*.31,.32,2.87,.4,white)
            box((u+v)*.5,21.68,dir*r*.29,step,.33,.18,shade)
          }
          box((left+right)*.5,ht+2.95,dir*r*.28,right-left+.7,.14,.19,shade)
        }else face(tile,A,B,C,D)
        face(white,A,B,[hi,ht-.24,dir*r],[lo,ht-.24,dir*r])
        if(first)face(tile,A,D,[lo,ht,0])
        if(last)face(tile,B,C,[hi,ht,0])
        // Alternating light catches on the parallel runs of barrel tiles.
        for(let q=lo+.1;q<hi;q+=.54){
          if(a===7.5&&dir===-s&&q>lo+4.3&&q<hi-18.6)continue
          face(0xf18958,[q,ht+.028,dir*r],[q+.047,ht+.028,dir*r],[q+.047,ht+4.18,0],[q,ht+4.18,0])
        }
      }
      box(0,ht+4.02,0,L+.8,.33,.39,0xd66139)
    })
  }
  row(7.5,0,7.5,107.3,15,s,true,true)
  row(42,0,42,32.05,16,-s,true,false)
  row(42.05,31.4,36,70.3,15.72,-s,false,false)
  row(36,69.58,36,107.3,15.8,-s,false,true)
  // Glass lift and bridge between the two rear classroom wings.
  frame(x(25),z(-.5),pi,()=>{
    for(const k of side){
      const u=17.35*k
      box(u,.12,0,15.12,4.23,1.55,stone2)
      box(u,4.38,0,15.31,16.95,1.56,white)
      for(let j=0;j<5;j++)for(const m of [-1,0,1])
        windowPair(u+4.53*m,1.04+4.17*j,.8,3.09,2.65,j+m)
      roof(u,21.78,.9,17.8,10.9,3.72,1)
      for(let j=0;j<4;j++){
        box(k*5.12,4.35+4.17*j,-1.1,10.36,.49,4.53,white)
        flat(k*5.12,4.85+j*4.17,1.1,9.7,3.52,0x598698)
      }
      box(k*7.75,0,.37,.62,21.06,.67,white)
    }
    box(0,0,.02,6.2,24.55,8.42,0x547573)
    for(let j=0;j<6;j++)box(0,4.09*j+.54,.12,6.32,.27,8.47,0xabc2bb)
    for(let j=-2;j<=2;j++)box(j*1.51,0,4.26,.17,24.56,.17,0xd0d7d0)
    for(const dir of side)frame(3.11*dir,0,dir*pi*.5,()=>{
      for(let i=-2;i<=2;i++)box(i*1.61,0,.041,.11,24.48,.13,0x9ebeb9)
      for(let j=0;j<6;j++)box(0,4.09*j+.42,.055,8.36,.24,.15,0x90b7b0)
    })
    box(0,24.48,0,6.75,.28,9.12,shade)
    lid(0,24.78,0,5.75,8.1,0x7a8584)
  })
  // Front volume. The opening contains a single central column and a recessed
  // brick loggia; only the upper lunette is arched.
  frame(x(21.9),z(107.3),0,()=>{
    const F=7.84,r=3.65
    for(const k of side){
      const U=k*18.52
      masonryPanel(U,.85,6.86,21.44)
      rusticated(U,.19,6.85,4.6,1.39)
      flat(U,.18,.92,1.28,3.48,deep)
      flat(U,.2,.95,.19,3.46,stone2)
      const a=k*12.3
      box(a,0,-.31,5.29,21.2,2.36,brick)
      for(let j=0;j<4;j++){
        box(a,4.6+j*4.16,.93,5.32,.25,1.29,white)
        if(j>0)windowPair(a,5.76+j*4.16,1.03,4.09,2.19,j)
      }
      // Deep side return, cut away above the entrance floor.
      box(7.31*k,4.49,2.74,7.3,16.43,7.54,white)
      for(let f=0;f<2;f++)frame(k*10.99,3.63,k*pi*.5,()=>{
        windowPair(.3,10.61+f*4.13,.135,3.58,2.11,f)
      })
      rusticated(k*8.81,6.15,4.25,4.58,3.34)
      rusticated(k*3.65,F-.47,.94,4.61,1.13)
      masonryPanel(k*(r+10.95)*.5,F,10.95-r,21.84)
      masonryPanel(k*6.2,F+.13,5.1,23.04)
      masonryPanel(k*5.07,F+.24,2.84,24.24)
      box(k*8.23,4.44,F-.54,6.02,.21,1.65,stone2)
    }
    box(0,0,-8.7,15.16,23.9,12.71,brick2)
    hit(0,-7.52,21.82,16.6)
    // Slabs and railings remain visible through the open centre.
    for(let i=0;i<4;i++){
      const y=4.56+i*4.13
      box(0,y,-.88,17,.37,5.6,white)
      box(0,y+.37,1.83,15,.84,.15,brick)
      flat(0,y+1.35,-2.288,13.9,2.36,deep)
      for(let j=-3;j<=3;j++){
        flat(j*1.94,y+1.54,-2.27,1.78,1.98,j%3===1?0x385550:0x2c4845)
        flat(j*1.94,y+1.54,-2.25,.054,2,0x566866)
      }
      box(0,y,1.3,15,.13,1.22,0x655548)
      flat(0,y+.51,1.927,14.9,.65,0x9f3f2c)
      for(const k of side)box(k*2.86,y+.27,.73,.37,4.12,.51,white)
    }
    box(0,.27,-1.55,13.36,4.1,1.16,glass)
    for(let j=-3;j<=3;j++)box(j*1.52,.39,-.92,.07,3.58,.12,0x8c8373)
    box(0,4.51,F-.59,21.99,.38,1.44,stone2)
    box(0,5.99,F-.66,7.45,1.1,1.37,white)
    flat(0,5.12,2.37,6.89,.77,deep)
    box(0,6.13,4.12,7.47,.26,7.15,white)
    box(0,6.06,F-.09,7.52,.14,.42,shade)
    box(0,7.08,F-.55,7.39,.13,1.32,shade)
    tube([0,7.2,F-.46],[0,18.43,F-.46],.31,wall,.31,16)
    box(0,18.38,F-.49,7.48,1.1,1.19,white)
    box(0,19.42,F-.39,7.69,.13,1.62,shade)
    const ring=(q,dr=0,dz=0)=>[(r+dr)*Math.cos(q),19.54+(3.01+dr)*Math.sin(q),F+.26+dz]
    for(let j=0;j<26;j++){
      let a=j*pi/26,b=(j+1)*pi/26,A=ring(a),B=ring(b)
      face(white,A,B,[B[0],24.28,B[2]],[A[0],24.28,A[2]])
      face(shade,A,B,ring(b,0,-1.32),ring(a,0,-1.32))
      face(0xe7e2d8,ring(a,0,.015),ring(b,0,.015),ring(b,.17,.015),ring(a,.17,.015))
    }
    face(white,[-6.58,24.23,F+.26],[6.58,24.23,F+.26],[0,27.33,F+.26])
    for(const k of side){
      tube([0,27.31,F+.26],[k*6.59,24.27,F+.26],.15,shade,.15,4)
      face(tile,[0,27.29,F+.06],[k*6.52,24.25,F+.06],[k*6.52,24.25,-2],[0,27.29,-2])
      box(k*3.65,4.69,F-.39,.49,1.43,.69,white)
      box(k*3.68,7.15,F-.34,.21,11.3,.31,shade)
      // Small ridgeline finials on each flanking hip.
      box(k*14.67,25.72,-1.61,.58,1.02,.67,wall)
      box(k*14.67,26.71,-1.61,.82,.12,.88,shade)
    }
    // The cross gable is a ventilated secondary roof behind the white parapet.
    box(0,21.29,-7.16,16,.37,12.55,white)
    for(let i=-4;i<=4;i++){
      const h=9.35-1.13*Math.abs(i)
      box(i*2.69,21.54,-.52,.32,h,.51,timber)
      box(i*2.69,21.54,-9.35,.34,h,.52,timber)
      if(i<4){
        const centre=(i+.5)*2.69,H=8.38-1.13*Math.abs(i+.5)
        flat(centre,21.53,-1.55,2.73,H,0x3b3834)
        for(let a=0;a<3;a++)flat(centre+(a-1)*.78,21.8,-1.51,.71,H-.48,0x423d39)
      }
    }
    for(const k of side){
      // The glass lanterns fill the two shoulders behind the raised gable.
      lid(k*8.64,21.97,3.52,4.55,7.64,0x7d908d)
      for(let a=0;a<8;a++)box(k*(6.44+a*.63),21.975,3.5,.071,.068,7.69,0x494e50)
      for(let a=0;a<10;a++)box(k*8.64,21.98,.04+a*.8,4.56,.063,.081,0x635e59)
      box(10.92*k,21.87,3.53,.22,.35,7.8,0xd8d4c7)
      flat(k*5.64,21.52,-.75,10.39,4.71,0x4c3930)
    }
    box(0,24.65,-.4,22.19,.34,1.31,timber)
    box(0,21.41,-.91,21.92,.36,1.58,0x6c4940)
    flat(0,19.55,.01,7.55,2.45,0x442e28)
    tube([-3.6,20.09,7.06],[3.6,20.09,7.06],.043,0x686560,.043,6)
    for(let i=-4;i<=4;i++)box(.79*i,19.55,7.06,.037,.54,.035,0x746e65)
    for(const k of side){
      const top=[0,31.03,1.03],edge=[k*15.85,24.35,1.03]
      face(tile,top,edge,[k*15.85,24.35,-16.52],[0,31.03,-16.52])
      face(white,top,edge,[edge[0],edge[1]-.29,edge[2]],[0,30.74,1.03])
      face(timber,[0,30.74,.37],[k*12.27,25.62,.37],[0,25.62,.37])
      tube([0,31.19,1.08],[k*15.93,24.36,1.08],.116,white,.116,6)
      for(let i=1;i<23;i++){
        let u=i/23
        box(k*15.73*u,30.68-6.64*u,.1,.12,.19,1.97,timber)
      }
      for(let i=0;i<26;i++){
        const z=.76-i*.66
        face(0xef8245,[0,31.05,z],[k*15.8,24.4,z],[k*15.8,24.4,z-.055],[0,31.05,z-.055])
      }
    }
    box(0,30.96,-7.72,.35,.26,17.88,0xd57141)
    for(const k of side)for(let i=0;i<7;i++){
      const u=i/7,v=(i+1)/7
      const P=t=>[0,30.98+.96*t*t,-7.72+9.47*k*t]
      tube(P(u),P(v),.15,0xc45437,.15,5)
    }
    for(let v of [1.01,-16.56]){
      box(0,30.61,v,.58,1.32,.39,shade)
      box(0,31.94,v,.89,.19,.54,white)
    }
    // Low, shallow circular entrance apron.
    for(let step=0;step<3;step++){
      const R=11.53-step*.48,H=.17+step*.14
      const q=a=>[Math.cos(a)*R,H,F-.36+Math.sin(a)*R*.43]
      for(let i=0;i<36;i++){
        const a=q(pi*i/36),b=q(pi*(i+1)/36)
        face(0xd0c7b7,a,b,[0,H,F-.38])
        face(ash,a,b,[b[0],H-.15,b[2]],[a[0],H-.15,a[2]])
      }
    }
    lid(0,.451,F*.37,12.96,9.64,0xcac2b3)
    for(const k of side)lid(k*3.52,.465,5.91,.21,11.46,0xa97960)
  })
  flush('主楼群 '+no+' 号楼 · 白山墙与红砖廊')
}
