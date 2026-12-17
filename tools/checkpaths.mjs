export async function run({page,test}){
  const result=await test(()=>{
    const {sim}=rideQA.game
    const roads=rideQA.roads
    if(!roads)return 'no roads'
    let failures=[],sample=0
    for(let r of roads){
      let last
      for(let j=1;j<r.pts.length;j++){
        let [x,z]=r.pts[j-1], [dx,dz]=r.pts[j],n=Math.ceil(Math.hypot(dx-x,dz-z))
        for(let i=0;i<n;i++){
          let u=x+(dx-x)*i/n,v=z+(dz-z)*i/n;sample++
          if(sim.blocked(u,v)||rideQA.colliders.some(b=>Math.abs((u-b.x)*b.cos-(v-b.z)*b.sin)<b.w*.5+.45&&Math.abs((u-b.x)*b.sin+(v-b.z)*b.cos)<b.d*.5+.45)){
            if(!last){last={name:r.name,id:r.id,at:[Math.round(u),Math.round(v)],length:1,c:rideQA.colliders.filter(b=>Math.abs((u-b.x)*b.cos-(v-b.z)*b.sin)<b.w*.5+.45&&Math.abs((u-b.x)*b.sin+(v-b.z)*b.cos)<b.d*.5+.45).map(b=>[b.x,b.z,b.w,b.d].map(Math.round))};failures.push(last)}
            else last.length++
          }else last=null
        }
      }
    }
    return {sample,failures}
  })
  console.log(result)
  if(!result.sample||result.failures.length)throw Error("校道路面有阻挡")
}
