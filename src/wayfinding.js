import * as T from 'three'
import {makeCanvas,rideHeight,clamp} from './geometry.js'

// Tilt the arrows toward the rider to keep them legible from the low follow camera.
// Never bake navigation into survey images or the visitor's own photos.
export function wayfinding(scene){
  const tex=makeCanvas(128,128,g=>{
    g.lineJoin=g.lineCap='round'
    g.beginPath();g.moveTo(20,88);g.lineTo(64,40);g.lineTo(108,88)
    for(const [w,c] of [[30,'#824015ae'],[24,'#fffef6'],[14,'#ff872a']]){
      g.lineWidth=w;g.strokeStyle=c;g.stroke()
    }
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }),6)
  mesh.name='路线引导';mesh.frustumCulled=false;mesh.renderOrder=2
  mesh.visible=false;scene.add(mesh)
  const pose=new T.Object3D()
  return {mesh,update(game,t){
    const selected=!game.tour.active&&game.guidance?.route
    const r=selected?game.guidance:game.tour
    mesh.visible=(!!selected||r.active)&&!r.shot&&!r.auto&&!game.room&&!game.photo&&!game.closet&&!game.surveying&&
      !document.body.classList.contains('recording')&&r.off<25
    if(!mesh.visible)return
    const tight=game.sim.state.walking||r.d>207&&r.d<262
    const spacing=tight?2.45:4.2,size=tight?.92:1.38
    const start=Math.ceil((r.d+spacing*.5)/spacing)*spacing
    mesh.count=0
    for(let j=0;j<6;j++){
      const d=start+j*spacing
      if(d>r.route.length)break
      const p=r.route.frameAt(d),dist=d-r.d
      const shift=selected?0:tight?.9:1.34
      pose.position.set(p.x-shift*Math.cos(p.yaw),rideHeight(p.x,p.z)+(tight?.39:.54),p.z-shift*Math.sin(p.yaw))
      pose.rotation.set(-.88,-p.yaw,0,'YXZ')
      const edge=Math.min(1.55*(dist/spacing-.5),6.5-dist/spacing)
      pose.scale.setScalar(size*clamp(edge)*(.94+.06*Math.sin(t*3.5-d*.47)))
      pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }}
}
