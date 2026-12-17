// Campus gallery references, /xqgk/xyfg/1.htm and /2.htm. The two
// construction types are inferred from the views, not surveyed bridge names.
export function crossingDetails(B,r,colliders){
  const timber=r.id===729878291
  if(!timber&&r.id!==729878290)return
  const [[x,z],[u,v]]=r.pts
  const length=Math.hypot(u-x,v-z),angle=Math.atan2(u-x,v-z)
  const sn=(u-x)/length,cs=(v-z)/length
  // Local +Z follows the road. Distances are measured from its first end.
  const X=(s,t)=>x+sn*s+cs*t,Z=(s,t)=>z+cs*s-sn*t
  const box=(s,t,y,w,h,d,c,rotation=angle)=>B.box(X(s,t),y,Z(s,t),w,h,d,c,rotation)
  const half=r.width/2
  if(timber){
    const colors=[0xa27756,0x996e50,0x9d7456,0xa87955,0x986e52,0x956948,0xaa7d5e]
    const count=Math.round(length/.285),pitch=length/count
    box(length/2,0,-.082,r.width+.42,.23,length,0x583f33)
    for(let i=0;i<count;i++){
      const shade=colors[(i*13+Math.floor(i/5)*3)%colors.length]
      box((i+.5)*pitch,0,.019,r.width+.50,.086,pitch-.009,shade)
    }
  }else{
    // Preserve the road's asphalt surface at 0.040 through both junctions.
    box(length/2,0,-.135,r.width+.76,.31,length,0xb6ad9d)
  }

  // Keep turning space clear beside the cross streets. A 45 cm rail hull
  // follows the same local axis as the mesh and is ignored by the camera boom.
  const begin=timber?1.45:5.65,end=length-(timber?1.45:2.95)
  const mid=(begin+end)/2,span=end-begin
  for(const side of [-1,1]){
    const t=side*(half+(timber ? .075 : .18))
    const cap=timber ? .18 : .905
    colliders.push({x:X(mid,t),z:Z(mid,t),w:.45,d:span+2*cap,angle})
    if(timber){
      const bays=Math.round(span/2.16),step=span/bays
      box(mid,t,.135,.19,.15,span+.25,0x553d30)
      box(mid,t,1.153,.22,.115,span+.27,0x6a4532)
      box(mid,t,1.064,.093,.063,span,0xc9c8af)
      for(let i=0;i<=bays;i++){
        const s=begin+i*step
        box(s,t,.612,.154,1.014,.14,0x765441)
        if(i===bays)continue
        // V braces meet on the sill, leaving the lake visible through the rail.
        for(const sign of [-1,1]){
          const tilt=sign*Math.atan2(.88,step*.5)
          box(s+step*(.5-sign*.25),t,.622,.103,.122,Math.hypot(step*.5,.88),0x957056,[tilt,angle,0,'YXZ'])
        }
      }
    }else{
      const bays=Math.round(span/2.55),step=span/bays
      // A low granite walk and the narrower open panels below the coping.
      box(mid,side*(half-.32),.098,1.1,.145,span+1.95,0xd4cabb)
      box(mid,t,.26,.405,.205,span+.51,0xbdb4a5)
      box(mid,t,.98,.218,.165,span+.17,0xeee7d7)
      for(let i=0;i<=bays;i++){
        const s=begin+i*step
        box(s,t,.687,.278,1.02,.278,0xddd6c7)
        box(s,t,.367,.342,.132,.342,0xccc1ad)
        box(s,t,1.19,.379,.104,.379,0xeee8d9)
        B.ball(X(s,t),1.37,Z(s,t),.163,.163,.163,0xebe5d8)
        if(i<bays){
          box(s+step*.5,t,.592,.134,.286,step-.23,i%3===1?0xe2dbcb:0xdad2c2)
          for(const f of [.18,.82])box(s+step*f,t,.659,.16,.542,.127,0xe7dfd1)
        }
      }
      // Stepped circular end stones match the low curls in the reference.
      for(const sign of [-1,1]){
        const tip=sign<0?begin:end
        for(const [delta,radius] of [[.32,.345],[.69,.215]]){
          const s=tip+sign*delta
          B.stick(X(s,t),.18+radius,Z(s,t),radius,.265,radius,0xe3dbca,[0,angle,Math.PI/2,'YXZ'])
        }
      }
    }
  }
}
