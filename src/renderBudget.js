// Cap the live drawing buffer independently of the CSS viewport. Photo export
// uses its own projection and dimensions. No per-frame reallocations.
export function renderBudget(renderer,mobile){
 let tier=1,level=0,frames=0,seconds=0,stable=0,cooldown=0,late=0
 const scales=[1,.86,.72,.60]
 function ratio(q=tier){
   const area=Math.max(1,innerWidth*innerHeight)
   if(q===2)return Math.min(2.5,Math.max(1.5,devicePixelRatio))
   const budget=q===0?(mobile?480000:770000):(mobile?840000:1320000)
   const limit=q===0?(mobile?1.15:.85):(mobile?1.6:1.45)
   const r=Math.min(devicePixelRatio,limit,Math.sqrt(budget/area))
   return (r>=1&&r<1.05?1:r)*(q===1?scales[level]:1)
 }
 function apply(){
   const r=ratio(),canvas=renderer.domElement
   if(renderer.getPixelRatio()!==r||canvas.width!==Math.floor(innerWidth*r)||canvas.height!==Math.floor(innerHeight*r)){
     renderer.setDrawingBufferSize(innerWidth,innerHeight,r)
   }
   frames=seconds=stable=late=0;cooldown=.65
 }
 function reset(q){tier=q;level=0;apply()}
 function sample(dt,playing){
   if(tier!==1)return
   if(!playing||dt<=0||dt>.3){frames=seconds=stable=late=0;return}
   if(cooldown>0){cooldown-=dt;return}
   seconds+=dt;frames++
   if(dt>.041)late++
   if(seconds<1.25)return
   const fps=frames/seconds
   // A regular 30 Hz cadence is common in battery-saving browsers.
   // A lower resolution cannot lift that cap. React to actual missed frames.
   const paced30=fps>=29&&fps<=31&&late<=1
   const slow=fps<28||fps<35&&late>frames*.12
   stable=fps>54||paced30?stable+seconds:0
   frames=seconds=late=0
   // Require sustained headroom before raising quality. Isolated scene cuts
   // or a single slow texture upload must not resize the drawing buffer.
   if(slow&&level<scales.length-1){level++;apply()}
   else if(stable>=9&&level>0){level--;apply()}
 }
 return {reset,sample,get level(){return level}}
}
