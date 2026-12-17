import {places,gardens,meters} from './itinerary.js'
import {filmTrail,trail} from './trail.js'
import {mapImage} from './map.js'
import {clamp} from './geometry.js'
import {MapPin,Home,Navigation,Plus,Minus,Maximize,Search,DoorOpen,LocateFixed,ArrowRight} from 'lucide'
const modes=['全校','生活园区','光落嘉庚','骑到湖边去']
const display=p=>p.name==='主校门'?'中门':p.name
const area=p=>p.area||(p.x>600?'北区':p.x< -380?'南区':'中区')
const short=p=>p.short||({'公共教学楼一号':'公一','水上音乐广场':'音乐广场','主校门':'中门','学生活动中心':'活动中心'})[p.name]||p.name
const num=i=>String(i+1).padStart(2,'0')
export function guideHTML(icon){
 return `<nav id="guideTabs">${modes.map((v,i)=>`<button data-mode="${i}">${v}${i>=2?`<small>${i===2?16:7} 站</small>`:''}</button>`).join('')}</nav>
 <section class="guidePlot">
  <canvas aria-label="游戏校园路线图，南区在左，北区在右，可拖动或缩放"></canvas>
  <div class="plotKey"><span>北 →</span><span>游戏示意</span></div>
  <div class="plotTools">${[['plus','放大',Plus],['minus','缩小',Minus],['me','我的位置',LocateFixed],['reset','全览',Maximize]].map(([id,label,g])=>`<button data-zoom="${id}" title="${label}" aria-label="${label}">${icon(g,16)}</button>`).join('')}</div>
  <small>© OpenStreetMap contributors · ODbL</small>
 </section>
 <section class="guideSide">
  <label>${icon(Search,16)}<input id="findPlace" type="search" autocomplete="off" maxlength="24" placeholder="搜地点，如南安、图书馆" aria-label="搜索地点"></label>
  <div id="guideList" tabindex="-1"></div>
 </section>
 <footer class="tripEnd"></footer>`
}
export function attachGuide(article,{game,book,icon,planner,initial,select,mode=0}){
 const get=q=>article.querySelector(q),canvas=get('.guidePlot canvas'),ctx=canvas.getContext('2d')
 const list=get('#guideList'),search=get('#findPlace'),foot=get('.tripEnd')
 const player=game.tracking(),tour=game.tour,active=tour.active
 let selected=initial,visible=[],trip=mode===2?filmTrail:mode===3?trail:null,leg=-1,route=null,fit=null,w=0,h=0,zoom=1,cx=0,cy=0,scale,markers=[],gesture=false
 const isTrip=()=>mode>=2
 const gates=()=>isTrip()?trip.gates.map((d,i)=>({...trip.frameAt(d),name:trip.names[i],i})):visible.map(i=>({...places[i],i}))
 const sel=()=>isTrip()?leg:selected
 const caption=()=>display(places[selected])
 function updateList(){
   search.parentElement.hidden=isTrip()
   const q=search.value.trim().toLowerCase()
   visible=(mode===1?[...gardens].sort((a,b)=>places[a].x-places[b].x):places.map((_,i)=>i)).filter(i=>{
     const p=places[i]
     return [display(p),p.name,p.detail,short(p),area(p),p.label,p.room==='classroom'?'公一 教室':'',gardens.includes(i)?'园区 宿舍 生活区':''].join(' ').toLowerCase().includes(q)
   })
   // Names win over a neighbour's description (e.g. 博学 mentions 笃行).
   if(q&&!isTrip()){
     const named=visible.filter(i=>[display(places[i]),places[i].name,short(places[i])].some(k=>k.toLowerCase().includes(q)))
     const exact=named.filter(i=>[display(places[i]),places[i].name,short(places[i])].some(k=>k.toLowerCase()===q))
     if(exact.length)visible=exact
     else if(named.length)visible=named
   }
   if(!isTrip()&&visible.length&&!visible.includes(selected)){selected=visible[0];select(selected)}
   if(isTrip()){
     list.innerHTML=trip.gates.map((d,i)=>`<button data-leg="${i}"><b>${num(i)}</b><span>${trip.names[i]}</span><small>${i===0?'起点':meters(d)}</small></button>`).join('')
   }else{
     list.innerHTML=visible.map(i=>{
       const p=places[i],garden=gardens.includes(i)
       return `<button data-stop="${i}"><b class="${garden?'house':book.has(i)?'been':''}">${garden?icon(Home,15):p.room?icon(DoorOpen,15):icon(MapPin,14)}</b><span>${display(p)}</span><small>${area(p)}</small></button>`
     }).join('')||'<p>没有匹配的地点，试试简称或切换到全校。</p>'
   }
   list.scrollTop=0
 }
 function describe(){
   for(const b of list.querySelectorAll('button')){
     const on=Number(b.dataset.stop??b.dataset.leg)===sel()
     b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',String(on))
   }
   if(isTrip()){
     const same=active&&trip===tour.route
     const text=leg<0?`中门 → 栖霞湖 · ${trip.names.length} 站`:`第 ${num(leg)} 站 · ${trip.names[leg]}`
     const detail=leg<=0?`全程 ${meters(trip.length)}　·　${mode===2?'约 10 分钟':'约 2 分 20 秒'}`:`从${trip.names[leg-1]}出发 · 本段 ${meters(trip.gates[leg]-trip.gates[leg-1])}`
     let buttons=active?`<button class="primary" data-a="journey">${same?'返回本次漫游':'查看进行中路线'}</button>`:`<button class="primary secondary" data-a="${mode===2?'lightManual':'manual'}">自己骑</button><button class="primary" data-a="${mode===2?'lightAuto':'again'}">从中门出发 ${icon(ArrowRight,15)}</button>`
     foot.innerHTML=`<div><strong>${text}</strong><p>${detail}</p></div><div class="dest">${buttons}</div>`
     return
   }
   if(!visible.length){foot.innerHTML='<div><strong>未找到地点</strong><p>可搜索区域、道路或建筑名称</p></div><button class="primary" data-clear>查看全部</button>';return}
   const p=places[selected]
   route=planner.plan(player,selected)
   const dist=route?route.length:Math.hypot(p.x-player.x,p.z-player.z)
   const desc=dist<12?'你在这里':(route?'沿路约 ':'直线约 ')+meters(dist)
   foot.innerHTML=`<div><strong>${caption()} <em>${desc}</em></strong><p>${p.detail}</p></div><div class="dest"><button class="primary secondary" data-a="navigate">${route?'路线引导':'指方向'}</button>${p.room?`<button class="primary door" data-room="${selected}">${selected===12?'进馆':'进教室'}</button>`:''}<button class="primary" data-a="go">${icon(Navigation,15)} ${p.room?'到楼外':'传送到这里'}</button></div>`
 }
 function setMode(n,first=false){
   mode=n;route=null;leg=-1;search.value=''
   trip=mode===2?filmTrail:mode===3?trail:null
   for(const b of article.querySelectorAll('#guideTabs button'))b.setAttribute('aria-pressed',String(+b.dataset.mode===mode))
   if(!first&&mode===1){selected=gardens[0];select(selected)}
   if(isTrip()&&active&&tour.route===trip)leg=Math.min(trip.names.length-1,tour.passed)
   updateList();describe();frame('all')
   if((first||isTrip())&&sel()>=0)scrollToChoice()
 }
 function scrollToChoice(){
   const b=list.querySelector('.chosen')
   if(b)list.scrollTop+=b.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight*.4
 }
 function pick(i,center=true){
   if(isTrip())leg=i
   else{selected=i;select(selected)}
   describe();scrollToChoice()
   if(center)frame('target')
   else draw()
 }
 const geo=p=>[p.x,p.z]
 function frame(type){
   fit=type
   let pts=[[-1020,-606],[1160,313]]
   if(isTrip()){
     pts=trip.path
     if(type==='target'&&leg>=0)pts=trip.path.slice(Math.floor(trip.gates[Math.max(leg-1,0)]),Math.ceil(trip.gates[leg||1])+1)
   }else if(type==='target'&&visible.length){
     pts=route?.path||[geo(places[selected]),geo(player)]
   }else if((mode===1||search.value)&&visible.length)pts=visible.map(i=>geo(places[i]))
   // Show the fields on the north side and the foot of the ramp, even if
   // the search results only include the two bridgeheads or Nanguang.
   if(type==='all'&&!isTrip()&&visible.length===2&&visible.every(i=>places[i].name.endsWith('桥头')))pts=[...pts,[112,-115],[715,96]]
   if(type==='all'&&!isTrip()&&visible.length===1&&places[visible[0]].name==='南光园区')pts=[...pts,[-601,242],[-388,77]]
   if(type==='me')pts=[geo(player)]
   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
   for(const p of pts){l=Math.min(l,p[0]);t=Math.min(t,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1])}
   const gutter=w<460?38:56
   const target=Math.min((w-gutter*2)/Math.max(160,r-l),(h-(h<220?61:83))/Math.max(148,b-t))
   zoom=clamp(target/base(),1,12)
   cx=(r+l)/2-9/(zoom*base());cy=(t+b)/2
   draw()
 }
 const base=()=>Math.max(.02,Math.min((w-38)/2280,(h-34)/1000))
 function project(x,y){return [(x-cx)*scale+w/2,(y-cy)*scale+h/2]}
 function draw(){
   const c=ctx
   if(!w||!h)return
   scale=base()*zoom
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
   c.fillStyle='#c6dfbf';c.fillRect(0,0,w,h)
   const [x,y]=project(-1150,-740)
   c.drawImage(mapImage,x,y,2400*scale,1200*scale)
   c.lineCap='round';c.lineJoin='round'
   c.textAlign='center';c.textBaseline='middle'
   if(zoom<2.4&&w>550){
     c.font='700 '+(w>560?16:12)+'px sans-serif';c.fillStyle='#386d58'
     for(const [title,u,v] of [['南 区',-722,-317],['中 区',-20,-391],['北 区',833,-492]])c.fillText(title,...project(u,v))
   }
   function stroke(pts,color,width,from=0,to=pts.length-1){
     c.beginPath()
     let prev
     for(let i=from;i<=Math.min(to,pts.length-1);i++){
       const p=pts[i]
       if(i!==to&&prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])*scale<1.5)continue
       c[prev?'lineTo':'moveTo'](...project(...p));prev=p
     }
     c.strokeStyle='#fffcf1ef';c.lineWidth=width+2.6;c.stroke()
     c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
   if(isTrip()){
     stroke(trip.path,leg>0?'#729d96':'#d06436',w<440?2.4:3.4)
     if(leg>0)stroke(trip.path,'#db572f',4,Math.floor(trip.gates[leg-1]),Math.ceil(trip.gates[leg]))
   }else if(visible.length&&route&&route.length>10)stroke(route.path,'#dc602d',3.7)
   const [a,b]=project(player.x,player.z)
   if(!isTrip()){
     c.beginPath();c.arc(a,b,10,0,7);c.fillStyle='#147ab638';c.fill()
     c.beginPath();c.arc(a,b,5,0,7);c.fillStyle='#136fbe';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke()
   }
   const items=gates(),compact=w<530||h<225
   const boxes=[[0,0,85,31],[w-43,0,44,Math.min(h,158)],[0,h-20,169,21]]
   markers=[]
   const priority=p=>p.i===sel()?-100:isTrip()?p.i===0||p.i===items.length-1?-80:0:gardens.includes(p.i)?mode===1?-20:4:[1,5,12,8,10,19].includes(p.i)?-10:0
   items.sort((a,b)=>priority(a)-priority(b))
   const paint=[]
   for(const p of items){
     const [x,y]=project(p.x,p.z)
     if(x<-8||x>w+8||y<-8||y>h+8)continue
     const hot=p.i===sel(),garden=!isTrip()&&gardens.includes(p.i)
     const col=hot?'#b54220':garden?'#79522f':isTrip()?'#18594b':'#285e50'
     const radius=hot?5:3.5
     c.beginPath();c.arc(x,y,radius,0,7);c.fillStyle=col;c.fill();c.strokeStyle='white';c.lineWidth=1.4;c.stroke()
     if(!isTrip()&&compact&&zoom<1.65&&mode===0&&priority(p)>=0&&visible.length>18&&![23,20,3,10,11,32,24].includes(p.i)){markers.push({i:p.i,x,y});continue}
     const size=compact?11:12
     c.font='bold '+size+'px "PingFang SC",sans-serif'
     let label=isTrip()?(compact&&!hot&&p.i!==0&&p.i!==items.length-1?num(p.i):num(p.i)+' '+short(p)):short(p)
     let rect=null
     function place(label,n){
       const bw=10+c.measureText(label).width,bh=compact?18:21
       const bridge=!isTrip()&&p.name.endsWith('桥头')&&scale>.4
       for(let i=0;i<n;i++){
         const d=Math.floor(i/8),u=bridge?(p.name.startsWith('主五')?[5,3,4,2,6,7,1,0]:[4,3,5,2,6,7,1,0])[i%8]:i%8
         const offsetX=[0,0,1,-1,1,-1,1,-1][u],offsetY=[-1,1,0,0,-1,-1,1,1][u]
         const l=clamp(x-bw/2+offsetX*(bw/2+6+17*d),3,w-bw-3)
         const t=clamp(y-bh/2+offsetY*(bh/2+6+17*d),3,h-bh-3)
         if(!boxes.some(([X,Y,W,H])=>l<X+W+3&&l+bw+3>X&&t<Y+H+2&&t+bh+2>Y))return [l,t,bw,bh]
       }
     }
     rect=place(label,hot?48:isTrip()||mode===1?20:8)
     if(!rect&&mode===1)rect=place(label,80)
     if(!rect&&isTrip()){label=num(p.i);rect=place(label,48)}
     if(!rect){markers.push({i:p.i,x,y});continue}
     boxes.push(rect)
     const [l,t,bw,bh]=rect
     c.beginPath();c.moveTo(x,y);c.lineTo(l+bw/2,t+bh/2);c.lineWidth=1;c.strokeStyle=col;c.stroke()
     paint.push(()=>{
     c.beginPath()
     if(c.roundRect)c.roundRect(l,t,bw,bh,6);else c.rect(l,t,bw,bh)
     c.fillStyle=hot||isTrip()?col:'#fffdf3f7';c.fill()
     c.fillStyle=hot||isTrip()?'white':col;c.fillText(label,l+bw/2,t+bh/2+.3)
     })
     markers.push({i:p.i,x,y,rect})
   }
   for(const tag of paint)tag()
   if((scale<.46&&!(visible.length===2&&visible.every(i=>places[i].name.endsWith('桥头'))&&scale>.32))||isTrip())return
   // Reference labels are quieter than the tappable destinations and never
   // displace the player's position, destination tags or the map controls.
   boxes.push([a-10,b-10,20,20])
   const notes=[
     ['上坡 ↗',-494,156,0,-15],['南区田径场',-592,169],['南门',-504,242,0,22],
     ['主五',168,62],['足球场',417,55],['篮球场',523,51],['十字路口',390,2,-33,16],
     ['主五侧桥',196,-73],['南侨路桥',390,-22],['风雨球馆',709,82],
     ['南光路',-504,197,-28,0],['嘉庚大道',-408,228],['南区食堂',-549,40],
     ['至善大道',298,-13],['南侨路',391,121]
   ]
   c.save()
   c.font='600 '+(compact?10.5:11.5)+'px "PingFang SC",sans-serif'
   for(const [label,u,v,dx=0,dy=0] of notes){
     if(items.some(p=>short(p)===label||p.name===label))continue
     const [px,py]=project(u,v),x=px+dx,y=py+dy,W=c.measureText(label).width+6
     if(x-W/2<2||x+W/2>w-2||y<10||y>h-10)continue
     if(boxes.some(([l,t,bw,bh])=>x-W/2<l+bw&&x+W/2>l&&y-8<t+bh&&y+8>t))continue
     boxes.push([x-W/2,y-8,W,16])
     c.lineWidth=3;c.strokeStyle='#fffef2ed';c.strokeText(label,x,y)
     c.fillStyle=label.startsWith('上坡')?'#a84423':'#345c51';c.fillText(label,x,y)
   }
   c.restore()
 }
 function resize(){
   
   w=canvas.clientWidth;h=canvas.clientHeight
   const density=Math.min(devicePixelRatio||1,2)
   canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
   frame(fit||'all')
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 function zoomBy(f,x=w/2,y=h/2){
   const prev=scale
   fit=null;zoom=clamp(zoom*f,1,12)
   const off=1/prev-1/(base()*zoom)
   cx=clamp(cx+(x-w/2)*off,-1030,1170);cy=clamp(cy+(y-h/2)*off,-640,335);draw()
 }
 canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   zoomBy(Math.exp(-clamp(e.deltaY,-150,150)*.005),e.offsetX,e.offsetY)
 },{passive:false})
 const fingers=new Map(),gap=()=>{const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 canvas.onpointerdown=e=>{
   if(!fingers.size)gesture=false
   else gesture=true
   fingers.set(e.pointerId,[e.offsetX,e.offsetY]);canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
   const p=fingers.get(e.pointerId)
   if(!p)return
   const dx=e.offsetX-p[0],dy=e.offsetY-p[1]
   if(!gesture&&Math.hypot(dx,dy)<4)return
   const prev=fingers.size===2?gap():0
   gesture=true;fit=null;fingers.set(e.pointerId,[e.offsetX,e.offsetY])
   if(prev>0){zoomBy(gap()/prev,e.offsetX,e.offsetY);return}
   cx=clamp(cx-dx/scale,-1040,1160);cy=clamp(cy-dy/scale,-635,343);draw()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 canvas.onclick=e=>{
   if(gesture)return
   const x=e.offsetX,y=e.offsetY
   const hit=markers.find(({rect:r})=>r&&x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3])
   const point=hit||markers.filter(p=>Math.hypot(p.x-x,p.y-y)<12).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
   if(point)pick(point.i,false)
 }
 article.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.dataset.a||b.dataset.room!=null)return
   e.stopPropagation()
   const d=b.dataset
   if(d.clear!=null){setMode(0);return}
   if(d.mode!=null){setMode(+d.mode);return}
   if(d.zoom){if(['plus','minus'].includes(d.zoom))zoomBy(d.zoom==='plus'?1.6:.625);else frame(d.zoom==='me'?'me':'all');return}
   if(d.stop!=null)pick(+d.stop)
   if(d.leg!=null)pick(+d.leg)
 })
 search.oninput=()=>{updateList();describe();frame(visible.length===1?'target':'all')}
 search.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Escape'){search.value='';search.oninput();search.blur()}
   if(e.key==='Enter'&&visible.length){pick(visible[0]);search.blur()}
 })
 w=canvas.clientWidth;h=canvas.clientHeight
 setMode(mode,true);resize()
 return ()=>observer.disconnect()
}
