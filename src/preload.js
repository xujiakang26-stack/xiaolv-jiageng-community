import {WebGLRenderTarget} from 'three'

// Reflections use different shader programs to the main pass. Prepare them
// in small batches instead of linking them all when water first enters view.
export function preload(renderer,camera,world,library,game){
 const pending=[]
 const scratch=new WebGLRenderTarget(4,4,{depthBuffer:false})
 function enqueue(scene){
   const seen=new Set(),textures=new Set()
   let reflects=false
   const meshes=[]
   scene.traverse(o=>{
     if(!o.isMesh&&!o.isPoints)return
     if(o.isReflector)reflects=true
     const m=o.material
     if(m.map?.isCanvasTexture)textures.add(m.map)
     const key=[m.id,!!o.isInstancedMesh,!!o.instanceColor,!!o.geometry.attributes.color].join()
     if(!seen.has(key)){meshes.push(o);seen.add(key)}
   })
   for(const mesh of meshes){
     pending.push(()=>{
       renderer.compile(mesh,camera,scene)
       if(!reflects||mesh.isReflector)return
       const current=renderer.getRenderTarget()
       try{
         renderer.setRenderTarget(scratch)
         renderer.compile(mesh,camera,scene)
       }finally{renderer.setRenderTarget(current)}
     })
   }
   for(const map of textures)pending.push(()=>renderer.initTexture(map))
   // Three r180 defers attribute and uniform lookup until first use.
   // Spread those driver queries over idle slots, only for linked programs.
   pending.push(()=>{
     for(const program of renderer.info.programs||[]){
       pending.push(()=>{
         if(program.program&&program.isReady?.())program.getUniforms?.()
       })
     }
   })
 }
 let queued=false,scheduled=false
 function step(deadline){
   if(document.hidden||game.surveying||game.photo||document.body.classList.contains('recording')){
     setTimeout(schedule,600);return
   }
   const start=performance.now()
   const cutoff=game.paused?7:2
   do{
     pending.shift()()
   }while(pending.length&&performance.now()-start<cutoff&&(!deadline||deadline.timeRemaining()>3))
   if(pending.length)schedule()
   else{scheduled=false;scratch.dispose()}
 }
 function schedule(){
   scheduled=true
   if(window.requestIdleCallback)window.requestIdleCallback(step,{timeout:250})
   else setTimeout(step,24)
 }
 enqueue(world)
 schedule()
 return ()=>{
   if(queued)return
   queued=true
   pending.unshift(()=>enqueue(library()))
   if(!scheduled)schedule()
 }
}
