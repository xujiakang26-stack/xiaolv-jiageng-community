import * as T from 'three'

// The closing shot looks from the pond toward the west elevation.
// Lamps lie behind the existing horizontal fins and reflect in the same plane as the tower.
export function evening(scene){
 const group=new T.Group();scene.add(group)
 const windowMat=new T.MeshBasicMaterial({color:0xffc270,side:T.DoubleSide})
 const pane=new T.PlaneGeometry(1,1)
 for(const s of [-1,1])for(let j=0;j<3;j++)for(let k=0;k<5;k++){
   if((j*11+k*3+s+1)%5===2)continue
   const mat=windowMat.clone()
   mat.color.multiplyScalar(.72+.17*((j*35+k*21+s)%4))
   for(const side of [-1,1]){
     const panel=new T.Mesh(pane,mat)
     panel.position.set(s*(10.95+k*3.52+side*.825),10.29+j*3.7,-26.415)
     panel.scale.set(1.52,2.86,1)
     group.add(panel)
   }
 }
 // Small flock in staggered formation. Each folded neck, beak and trailing
 // pair of feet belongs to its own bird. Wing joints bend on the recovery beat.
 const white=new T.MeshStandardMaterial({color:0xfff9e8,emissive:0x9d8472,roughness:.6,side:T.DoubleSide})
 const bill=new T.MeshBasicMaterial({color:0xf1a744})
 const legs=new T.MeshLambertMaterial({color:0x494340})
 const birds=[]
 function egret(){
   const body=new T.Group();group.add(body)
   const ell=(x,y,z,a,b,c,mat=white)=>{
     const m=new T.Mesh(new T.SphereGeometry(1,12,8),mat)
     m.position.set(x,y,z);m.scale.set(a,b,c);body.add(m)
     return m
   }
   ell(0,0,0,.33,.112,.102)
   ell(-.235,.067,0,.126,.083,.076)
   ell(-.285,.129,0,.1,.063,.057)
   ell(-.355,.162,0,.078,.063,.06)
   ell(-.481,.15,0,.13,.018,.022,bill)
   for(const s of [-1,1])ell(.392,.012,s*.04,.232,.012,.013,legs)
   const wings=[]
   for(const side of [-1,1]){
     const pivot=new T.Group(),tip=new T.Group()
     body.add(pivot);pivot.add(tip)
     pivot.position.set(0,.054,0)
     tip.position.z=side*.438
     for(const [base,outline] of [
       [pivot,[[-.13,0,.05],[-.152,.06,.211],[-.14,.065,.438],[.164,.045,.438],[.186,0,.17],[.135,0,.045]]],
       [tip,[[-.14,.065,0],[-.145,.063,.12],[-.10,.052,.246],[.092,.008,.407],[.14,.003,.323],[.191,.019,.178],[.164,.045,0]]]
     ]){
       const geo=new T.BufferGeometry()
       geo.setAttribute('position',new T.Float32BufferAttribute(outline.flatMap(([x,y,z])=>[x,y,side*z]),3))
       const index=[]
       for(let j=1;j<outline.length-1;j++)index.push(0,j,j+1)
       geo.setIndex(index);geo.computeVertexNormals()
       base.add(new T.Mesh(geo,white))
     }
     wings.push({pivot,tip,side})
   }
   birds.push({body,wings})
 }
 for(let n=0;n<5;n++)egret()
 return (s)=>{
   group.visible=s.i===19
   if(!group.visible)return
   birds.forEach(({body,wings},i)=>{
     const t=s.dt,phase=10.2*t+i*1.47+i*.14*t
     const v=Math.cos(t*2.51+i*1.29)*.27+.68
     body.position.set(24.5-16.2*t+i*3.71,8.27+Math.sin(i*2.33)*1.44+.68*t+.08*Math.cos(phase),-155+4.11*(i%3)-t*2.55)
     body.rotation.set(.045*Math.cos(phase),-.156,.018*Math.sin(phase))
     for(const {pivot,tip,side} of wings){
       pivot.rotation.x=-side*(.125+.81*v*Math.sin(phase))
       tip.rotation.x=side*(.23+.54*v*Math.cos(phase+.31))
     }
   })
 }
}
