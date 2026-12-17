import {ChevronUp,ChevronDown,Zap,ChevronLeft,ChevronRight,Gauge} from 'lucide'

export function driveMarkup(icon){
 const pedal=(k,glyph,label,text='')=>`<button data-hold="${k}" aria-label="${label}">${icon(glyph)}${text?'<span>'+text+'</span>':''}</button>`
 return `<section id="mobile" aria-label="骑行与步行">
   <div class="pedals">
    ${pedal('Boost',Zap,'持续加速','加速')}
    ${pedal('KeyW',ChevronUp,'油门，上滑加速','油门')}
    ${pedal('Space',ChevronDown,'刹车，停稳后再按倒车','刹车')}
   </div>
   <div class="steering">
    ${pedal('KeyA',ChevronLeft,'左转')}
    ${pedal('KeyD',ChevronRight,'右转')}
   </div>
   <div id="walkStick" role="group" aria-label="移动摇杆，轻推慢走，推到底奔跑">
     <i></i><i></i><i></i><i></i><b></b>
   </div>
 </section>
 <button id="cruise" data-a="cruise" aria-label="切换巡航" aria-pressed="false">${icon(Gauge,17)}<span>巡航</span><b>取消巡航</b></button>`
}
export function driveOptions(mirror,full){
 return `<div class="driveOptions"><div class="padTitle"><h3>油门位置</h3>${full}</div>
   <div class="choice">${['左手油门','右手油门'].map((label,i)=>`<button data-mirror="${i}" aria-pressed="${!!i===mirror}" class="${!!i===mirror?'active':''}">${label}</button>`).join('')}</div>
   <p>油门上滑加速，滑回保持油门，松手滑行。按 ↓ 刹停，松开再按倒车。下车后左手推摇杆，右手环视。</p></div>`
}

export function bindDriveKeys(mobile,game,prefs){
 const {held,stick,state}=game.sim,pressed=new Map(),physical=new Set()
 const buttons=new Map(Array.from(mobile.querySelectorAll('[data-hold]'),b=>[b.dataset.hold,b]))
 const pad=mobile.querySelector('#walkStick'),stop=buttons.get('Space'),caption=stop.querySelector('span')
 let hand=null,reverse=false
 function station(){return Math.abs(state.speed)<.02&&!state.cruise}
 function label(){
   const backing=held.has('KeyS')||station()&&!held.has('Space')&&!hasGas()
   if(backing===reverse)return
   reverse=backing
   caption.textContent=reverse?'倒车':'刹车'
   stop.setAttribute('aria-label',reverse?'倒车':'刹车，停稳后再按倒车')
   stop.classList.toggle('backing',reverse)
 }
 const gas=['KeyW','ArrowUp','ShiftLeft','ShiftRight','Boost']
 function hasGas(){return gas.some(k=>held.has(k))}
 // Decide whether a brake press means reverse only on first contact. A
 // continuous press cannot switch into reverse after the vehicle stops.
 function sync(){
   for(const [key,btn] of buttons){
     let on=false
     for(const p of pressed.values())if(p.key===key){on=true;break}
     btn.classList.toggle('pressed',on)
     if(key!=='Space'){
       if(on||physical.has(key))held.add(key)
       else held.delete(key)
     }
   }
   let braking=physical.has('Space'),backing=false
   for(const p of pressed.values())if(p.key==='Space'){
     if(p.brake||hasGas()||braking)braking=true
     else backing=true
   }
   if(braking){
     state.cruise=false
     for(const p of pressed.values())if(p.key==='Space')p.brake=true
   }
   if(braking)held.add('Space');else held.delete('Space')
   if((backing&&!braking)||physical.has('KeyS'))held.add('KeyS');else held.delete('KeyS')
   label()
 }
 function layout(){mobile.classList.toggle('mirror',!!prefs.mirrorDrive)}
 layout()
 function center(){
   stick.active=false;stick.x=stick.y=0;hand=null
   pad.classList.remove('engaged','running')
   pad.style.removeProperty('--dx');pad.style.removeProperty('--dy')
 }
 function clear(){
   pressed.clear();physical.clear();held.clear();center()
   for(const b of buttons.values())b.classList.remove('pressed')
 }
 function moveStick(e){
   const dx=e.clientX-hand.x,dy=e.clientY-hand.y,d=Math.hypot(dx,dy)
   const power=Math.min(1,Math.max(0,(d/hand.r-.095)/.72))
   const x=dx/(d||1),y=dy/(d||1),travel=Math.min(d,hand.r*.65)
   stick.x=x*power;stick.y=-y*power;stick.active=true
   pad.style.setProperty('--dx',travel*x+'px')
   pad.style.setProperty('--dy',travel*y+'px')
   pad.classList.toggle('running',power>.73)
 }
 function release(e){
   if(e.pointerId===hand?.id)center()
   if(pressed.delete(e.pointerId))sync()
 }
 mobile.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   if(state.walking){
     if(!pad.contains(e.target)||hand)return
     e.preventDefault()
     if(!game.room)game.tour.takeOver()
     pad.setPointerCapture(e.pointerId)
     const rect=pad.getBoundingClientRect()
     hand={id:e.pointerId,x:rect.left+rect.width/2,y:rect.top+rect.height/2,r:rect.width/2}
     pad.classList.add('engaged')
     moveStick(e);return
   }
   const b=e.target.closest('[data-hold]')
   if(!b)return
   e.preventDefault()
   if(!game.room)game.tour.takeOver()
   b.setPointerCapture(e.pointerId)
   const key=b.dataset.hold
   pressed.set(e.pointerId,{group:b.parentElement,key,brake:key==='Space'&&(!station()||hasGas()||held.has('Space'))})
   sync()
 })
 mobile.addEventListener('pointermove',e=>{
   if(e.pointerId===hand?.id){moveStick(e);return}
   const p=pressed.get(e.pointerId)
   if(!p)return
   const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hold]')
   let key=next?.parentElement===p.group?next.dataset.hold:null
   if(key===p.key)return
   if(!key&&p.key){
     const r=buttons.get(p.key).getBoundingClientRect()
     // Keep pressure across the small gap, and forgive a long upward swipe.
     const dx=e.clientX-r.left-r.width/2
     if(Math.abs(dx)<r.width*.68&&e.clientY>r.top-(p.key==='Boost'?r.height*.8:14)&&e.clientY<r.bottom+14)return
     if(p.key==='KeyW'&&Math.abs(dx)<r.width*.68&&e.clientY<r.top&&e.clientY>r.top-1.6*r.height)key='Boost'
   }
   if(key==='Space')p.brake=true
   p.key=key
   sync()
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])mobile.addEventListener(name,release)
 mobile.addEventListener('contextmenu',e=>e.preventDefault())
 window.addEventListener('resize',()=>{if(pressed.size||hand)clear()})
 return {clear,layout,label,key(code,on){
   if(on)physical.add(code);else physical.delete(code)
   if(on)held.add(code);else held.delete(code)
   sync()
 }}
}
