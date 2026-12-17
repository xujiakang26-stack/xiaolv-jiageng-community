import {Route,Bike,Footprints,Aperture,Pause,Play,X,Camera,Download,Check,Sunrise,ChevronRight,ChevronsRight,SkipForward,Music2} from 'lucide'
import {trail,chapters,filmTrail} from './trail.js'
import {clamp} from './geometry.js'

const {length}=trail
const number=n=>String(n).padStart(2,'0')
const labels=['晨光','晨光','晴日','晴日','书香','午后','午后','午后','午后','午后','午后','斜阳','斜阳','日落','暮色','蓝调']
const total=Math.round(length)
const hints=['从两座门亭之间出发','沿涌泉池左侧直行','正对主三，靠近大台阶','从左侧拱门进连廊','沿树荫转上南洋路','沿至善大道到馆前','在荷塘边停一停']
export function tourUI(game,{icon,open,close,show,film,chime,resetInput,refresh,modal,music,toggleSound,weather}){
 const tour=game.tour,s=game.sim.state
 const $=q=>document.querySelector(q)
 const tap=(a,ic,label)=>`<button data-a="${a}" title="${label}" aria-label="${label}">${icon(ic,18)}</button>`
 $('#hud').insertAdjacentHTML('beforeend',`<section id="trail">
   <button id="lightStart" data-a="light" title="光落嘉庚 · 16 站 N">${icon(Sunrise,20)}光落嘉庚<span>16 站</span><kbd>N</kbd></button>
   <button id="tStart" data-a="journey" title="精品路线 G">${icon(Route,19)}<b>骑到湖边去</b><span>7 站</span><kbd>G</kbd></button>
   <div id="tStatus"><button data-a="journey" id="tBody"><b></b><div><strong></strong><span></span></div>${icon(ChevronRight,15)}</button>
   <i></i><button id="tAuto" data-a="auto"></button></div></section>
   <section id="reelUI">
    <div id="reelTitle"><small></small><strong></strong></div>
    <div id="reelKeys">
    <button data-a="auto" id="reelPause"></button>
    <button data-a="print" title="保存此刻 · 回车键">${icon(Camera,18)}留影</button>
    <button data-a="skip" title="跳过 · Esc">${icon(SkipForward,17)}跳过</button>
    </div><i></i></section>
   <button id="watchHere" data-a="watch"></button>`)
 const status=$('#tStatus'),toggle=$('#tAuto')
 const watch=$('#watchHere'),reelUI=$('#reelUI')
 let seen=0,last='',stamp=false,picture='',captured=false,cinema=false,shotKey=''
 const covers=new Map()
 const paceLabel=()=>({1:'全程约 10 分钟',1.5:'全程约 7 分钟',2:'全程约 6 分钟'})[tour.pace]
 const photoCount=()=>filmTrail.names.filter((name,i)=>tour.photos&(1<<i)).length
 try{stamp=localStorage.getItem('ride-lake')==='1'}catch{}
 function menu(finished){
   if(cinema)return lightMenu(finished)
   const title=finished?'七站，刚好到湖边':'骑到湖边去'
   return `<header><i>${icon(finished?Check:Route,24)}</i><div><h2>${title}</h2><p>${total} 米 · 七站　<button class="readRoute" data-a="lakeMap">路线图 ↗</button></p></div>${tap('close',X,'关闭路线')}</header>
   <div class="tHero"><img alt="${finished?'栖霞湖完骑纪念卡':'主楼群广场实机取景'}" src="${picture}">
   ${finished?'':'<span>01　主校门　→　07　栖霞湖</span>'}</div>
   <div class="tRail">${chapters.map((name,i)=>`<div class="${(finished||tour.active&&i<tour.passed)?'stamped':tour.active&&i===tour.passed?'now':''}"><b>${(finished||tour.active&&i<tour.passed)?icon(Check,14):'0'+(i+1)}</b><span>${name}</span></div>`).join('')}</div>
   <p class="tInfo">${finished?'湖边到了。把这张纪念卡带走，或留下来沿着岸边慢慢走。':tour.active?'拖动环视，方向键或触屏控制可随时接管。点击播放回到路线。到图书馆可点「进入图书馆」，参观后按 Q 或点「离开」。':'从校门骑过涌泉池，下车穿过主三连廊，再沿南洋路骑到图书馆。自动漫游约 2 分 20 秒，按方向键可随时接管。'}</p>
   <div class="tChoices">${finished?`<button data-a="again">${icon(Bike,18)}再骑一次</button><button data-a="souvenir">${icon(Download,18)}保存纪念卡</button>`:tour.active?`<button data-a="leaveTour">结束路线</button><button data-a="auto">${icon(tour.auto&&!tour.hold?Pause:Play,18)}${tour.auto&&!tour.hold?'暂停漫游':'继续自动漫游'}</button>`:`<button data-a="manual">${icon(Bike,18)}自己骑</button><button data-a="again">${icon(Play,18)}自动漫游</button>`}</div>
   ${!finished&&stamp?'<button class="tSaved" data-a="showCard">已集齐七站 · 查看纪念卡</button>':''}`
 }
 function postcard(){
   // A second camera looks across the water. No scene changes, network or photo uploads.
   picture=game.lens.render({x:-21.3,z:-231,tx:0,tz:-30,ty:23},2048)
   captured=true
 }
 function saveCard(){
   const src=$('.tHero img,.lightHero img')
   if(!src?.naturalWidth||!captured){show('纪念卡正在冲印');return}
   const c=document.createElement('canvas'),w=c.width=2048,h=c.height=1620,g=c.getContext('2d')
   g.fillStyle='#fffbed';g.fillRect(0,0,w,h)
   g.drawImage(src,0,65,w,1260,42,42,w-84,1210)
   g.fillStyle='#103e35';g.font='900 100px "PingFang SC",sans-serif';g.fillText(cinema?'光落嘉庚':'小绿漫游嘉庚',83,1401)
   g.font='600 39px "PingFang SC",sans-serif';g.fillText(cinema?'中门出发    /    十六站漫游    /    栖霞湖    ·    留影 '+photoCount()+' 站':'主校门    /    嘉庚广场    /    主楼群    /    主三连廊    /    南洋路    /    图书馆    /    栖霞湖',85,1508)
   g.fillStyle='#657b70';g.font='500 25px Arial,sans-serif';g.fillText('JIAGENG    •    CAMPUS RIDE CLUB     /     '+(cinema?'16 OF 16':'07 OF 07')+'      /      '+(cinema?Math.round(filmTrail.length):total)+' M                                       © OpenStreetMap contributors',85,1577)
   g.translate(1800,1390);g.rotate(-.14);g.lineWidth=6;g.strokeStyle=g.fillStyle='#ca5b39'
   for(const r of [111,124]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
   g.textAlign='center';g.font='900 48px "PingFang SC",sans-serif';g.fillText('栖霞湖',0,7)
   g.font='700 23px Arial';g.fillText(cinema?'16   /   16':'07   /   07',0,-47);g.fillText('LAKESIDE',0,55)
   const a=document.createElement('a');a.download=cinema?'光落嘉庚_十六站纪念卡.jpg':'小绿漫游嘉庚_骑到湖边去.jpg';a.href=c.toDataURL('image/jpeg',.96);a.click()
 }
 function lightMenu(finished){
   const {names}=filmTrail,done=tour.unlocked,active=tour.active
   const continued=tour.last>=0&&tour.last<done?tour.last:done-1
   const grid=names.map((name,i)=>{
     const unlocked=i<done,snapped=tour.photos&(1<<i)
     const current=active&&i===tour.passed-1
     return `<button class="${current?'here':''} ${snapped?'printed':''}" ${unlocked?'data-a="jump'+i+'"':'disabled'} title="${unlocked?'从'+name+'出发':'到站解锁'}"><i>${snapped?icon(Camera,13):number(i+1)}</i>${name}</button>`
   }).join('')
   const pause=(tour.auto||tour.shot)&&!tour.hold&&!game.room
   const distance=(filmTrail.length/1000).toFixed(2)
   const caption=finished?'抵达栖霞湖':'中门 → 栖霞湖'
   const status=finished?'十六站已集齐':active?'行至 '+names[tour.passed-1]:paceLabel()
   const soundText=()=>music()?'配乐已开':'开启配乐'
   return `<div class="lightMenu">
     <div class="lightHero"><img src="${picture}" alt="${finished?'黄昏的栖霞湖':'嘉庚学院中门 · 游戏取景'}"><div>
       <small>${caption}　 /　${distance} km</small><h2>光落嘉庚</h2>
     </div>${tap('close',X,'关闭路线')}
     <button data-a="score" aria-pressed="${music()}">${icon(Music2,15)}<span>${soundText()}</span></button></div>
     <div class="lightDetails">
       <div class="lightTally"><b>${status}</b>${finished?'':`<button data-a="pace" aria-label="切换自动漫游倍速" title="切换自动漫游倍速，镜头按原速播放">${icon(ChevronsRight,14)}<em>${tour.pace}×</em></button>`}${finished?'':'<button class="readRoute" data-a="tourMap">路线图 ↗</button>'}<span>到站 ${done}/16　留影 ${photoCount()}/16</span></div>
       <div class="lightGrid">${grid}</div>
       <p class="tInfo">${finished?'可保存纪念卡，或点选站名重游，补拍未收集的风景。':active?'点已到的站名可从那里重新出发。方向键随时接管，点播放回到路线。':'自动漫游会在每站切入实机镜头。自己骑可跟随橙色箭头，到站点「看景」留影。'}</p>
       <div class="tChoices">${finished?`<button data-a="lightAuto">重新出发</button><button data-a="souvenir">${icon(Download,17)}保存纪念卡</button>`:active?`<button data-a="leaveTour">结束路线</button><button data-a="auto">${icon(pause?Pause:Play,16)}${pause?'暂停':'继续'}${tour.shot?'镜头':'漫游'}</button>`:`<button data-a="lightManual">${icon(Bike,18)}自己骑</button><button data-a="lightAuto">${icon(Play,17)}自动漫游</button>`}</div>
       ${done&&!active&&!finished&&continued<15?`<button class="tSaved" data-a="jump${continued}">从第 ${number(continued+1)} 站「${names[continued]}」继续 ${icon(ChevronRight,15)}</button>`:''}
       ${done===16&&!active&&!finished?'<button class="tSaved" data-a="showCard">查看十六站纪念卡</button>':''}
     </div></div>`
 }
 function printScene(){
   const shot=tour.shot
   if(!shot||game.onFrame)return
   const paused=tour.hold
   tour.hold=true
   game.onFrame=(canvas,pose)=>{
     if(tour.shot!==shot||!pose)return
     tour.hold=paused
     const i=shot.index,name=filmTrail.names[i]
     const c=document.createElement('canvas'),w=c.width=canvas.width,h=canvas.height
     const unit=Math.max(Math.round(Math.min(w,h)*.045),16)
     c.height=h+unit*3
     const g=c.getContext('2d')
     g.fillStyle='#fffbed';g.fillRect(0,0,w,c.height)
     g.drawImage(canvas,0,0)
     g.fillStyle='#113f35';g.font='700 '+unit+'px serif';g.fillText(name,unit*.73,h+unit*1.87)
     g.textAlign='right';g.font='600 '+unit*.53+'px sans-serif';g.fillText('光落嘉庚   /   '+number(i+1)+'   '+labels[i],w-unit*.8,h+unit*1.42)
     g.fillStyle='#67827a';g.font=unit*.32+'px Arial';g.fillText('© OpenStreetMap contributors',w-unit*.8,h+unit*2.07)
     const a=document.createElement('a')
     a.href=c.toDataURL('image/jpeg',.96);a.download='光落嘉庚_'+number(i+1)+'_'+name+'.jpg';a.click()
     game.remember?.(canvas,i);tour.photos|=1<<i;tour.save();chime();show(icon(Camera,16)+' '+name+' · 已留影',1250)
   }
 }
 function enter(auto,light=false,index=0){
    close();resetInput();seen=0;last='';cinema=light
    game.prepareLibrary()
    tour.start(auto,light?'cinema':'classic',index)
    game.resetCam();if(__DEV__)$('#marked').textContent='';refresh()
    if(!tour.shot)show(auto?'拖动环视，方向键接管':'跟随地面的橙色箭头骑行',1700)
    update()
 }
 function handle(a){
   if(a==='journey'||a==='light'){
     if(film.active){show('录像中，按 O 停止后可选路线');return true}
     cinema=tour.active?tour.cinema:a==='light'
     captured=false
     game.prepareLibrary()
     const key=cinema+'-'+(tour.cinema&&tour.active&&!tour.lightOverride?'film'+tour.preset:game.sky.phase)
     if(!covers.has(key))covers.set(key,game.lens.render(cinema?{x:-.4,z:298,tx:0,tz:259,ty:9.5}:{x:-12,z:147,tx:0,tz:65,ty:21},960))
     picture=covers.get(key)
     open('journey')
   }else if(a==='again'||a==='manual')enter(a==='again')
   else if(a==='lightAuto'||a==='lightManual')enter(a==='lightAuto',true)
   else if(/^jump[0-9]+$/.test(a)){
     const i=Number(a.slice(4))
     if(i<tour.unlocked)enter(true,true,i)
   }else if(a==='pace'){
     tour.pace=tour.pace===2?1:tour.pace+.5
     $('[data-a=pace] em').textContent=tour.pace+'×'
     if(!tour.active)$('.lightTally b').textContent=paceLabel()
     show('自动漫游 '+tour.pace+' 倍速 · 镜头保持原速',1250)
   }else if(a==='score'){
     toggleSound()
     const b=$('[data-a=score]');b.setAttribute('aria-pressed',music());b.querySelector('span').textContent=music()?'配乐已开':'开启配乐'
   }else if(a==='watch'){tour.view();update()}
   else if(a==='skip'){tour.skip();update()}
   else if(a==='print')printScene()
   else if(a==='showCard'){close();postcard();open('arrival')}
   else if(a==='leaveTour'){close();tour.end();pStop();show('已切换为自由漫游');update()}
   else if(a==='auto'){
     const indoors=!!game.room
     close();if(indoors)game.leave()
     if(!tour.auto&&!tour.shot)tour.resume()
     else tour.hold=indoors?false:!tour.hold
     update()
   }else if(a==='souvenir')saveCard()
   else return false
   return true
 }
 function pStop(){s.speed=s.steer=0;s.boost=false}
 function update(){
   if(tour.done&&!tour.awarded&&film.active)film.stop()
   if(tour.done&&!tour.awarded&&!modal()&&!film.active&&!game.surveying){
     tour.awarded=true;cinema=tour.cinema
     if(cinema)weather(2)
     else{stamp=true;try{localStorage.setItem('ride-lake','1')}catch{}}
     postcard();open('arrival')
   }
   document.body.classList.toggle('onRoute',tour.active)
   document.body.classList.toggle('inReel',!!tour.shot)
   watch.hidden=true
   if(!tour.active)return
   const {gates,names,frameAt,length,library}=tour.route,k=tour.passed
   if(tour.shot){
     const i=tour.shot.index,key=i+'-'+tour.hold
     if(key!==shotKey){
       shotKey=key
       $('#reelTitle small').textContent=number(i+1)+' / 16　'+labels[i]
       $('#reelTitle strong').textContent=names[i]
       const b=$('#reelPause');b.innerHTML=icon(tour.hold?Play:Pause,18)
       b.setAttribute('aria-label',tour.hold?'继续镜头':'暂停镜头')
     }
     const {t,start,end}=tour.shot
     reelUI.style.setProperty('--taken',100*(t-start)/(end-start)+'%')
     if(seen&&k>seen)chime()
     seen=k;return
   }
   const walk=s.walking,atDoor=tour.waiting>0||game.room?.id==='library'
   const next=frameAt(gates[k])
   const meters=Math.round(tour.auto?gates[k]-tour.d:Math.hypot(next.x-s.x,next.z-s.z))
   if(seen!==k){
     if(seen&&k>seen){
       chime()
       if(!game.room&&!modal()&&!film.active)show(icon(Check,16)+' '+names[k-1]+'　'+k+' / '+names.length,1850)
     }
     seen=k
   }
   if(tour.cinema&&!tour.auto&&!game.room&&!film.active){
     const a=frameAt(gates[k-1])
     if(Math.hypot(a.x-s.x,a.z-s.z)<24){
       watch.hidden=false
       if(watch.dataset.at!==String(k)){
         watch.dataset.at=k;watch.innerHTML=icon(Aperture,16)+' 看景 · '+names[k-1]
       }
     }
   }
   const help=tour.cinema?(k===3?'进拱门可下车步行':'跟随橙色箭头'):hints[k]
   const mode=game.room?'馆内自由参观':tour.waiting>0?'可进馆 · '+Math.ceil(tour.waiting)+' 秒后继续':tour.auto?(tour.hold?'已暂停':'自动'+(walk?'步行':'骑行')+(tour.cinema&&tour.pace>1?' '+tour.pace+'×':'')):tour.off>18?'点播放回到路线':help
   const title=atDoor?'图书馆':names[k]
   const id=[tour.kind,mode,k,meters,tour.hold,walk].join()
   if(last!==id){
     last=id
     $('#tBody b').innerHTML=icon(walk?Footprints:Bike,20)
     $('#tBody strong').textContent=number(atDoor?library+1:k+1)+' / '+number(names.length)+'　'+title
     $('#tBody span').textContent=mode+(atDoor?'':' · '+meters+' m')
     const paused=!tour.auto||tour.hold||game.room
     toggle.innerHTML=icon(paused?Play:Pause,17)
     toggle.title=game.room?'回到室外路线':paused?'继续自动漫游':'暂停漫游';toggle.setAttribute('aria-label',toggle.title)
   }
   status.style.setProperty('--percent',clamp(tour.d/length)*100+'%')
 }
 return {menu,handle,update,enter}
}
