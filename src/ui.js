import {pocket} from './pocket.js'
import {Backpack} from 'lucide'
import {guideHTML,attachGuide} from './guide.js'
import {places,meters,planner} from './itinerary.js'
import {driveMarkup,driveOptions,bindDriveKeys} from './driveKeys.js'
import {journal,moments} from './journal.js'
import {saved,persist,backup,restore} from './save.js'
import {range,daylight,controls,times as photoOpts} from './photo.js'
import {mainMenu} from './home.js'
import {tourUI} from './trailUI.js'
import {atlas} from './atlas.js'
import {MapPinned,Video,Footprints,DoorOpen,BookOpen,Square,Grid3x3,Eye,EyeOff,Download,LibraryBig,Presentation,Image,Play,Camera,MapPin,Sun,Sunset,MoonStar,Shirt,Music2,VolumeX,Map as MapIcon,Stamp,Settings2,X,Bike,Bell,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,View,ChevronRight,RotateCcw,LocateFixed,Check,Navigation,CircleHelp,Maximize} from 'lucide'
import {studio,formats,framing} from './studio.js'
import {stops,nearby} from './sim.js'
import {clamp,campus} from './geometry.js'
import {map,floorMap} from './map.js'
import {sound} from './sound.js'
const $=s=>document.querySelector(s)
const icon=(sh,w=23)=>'<svg viewBox="0 0 24 24" height="'+w+'" width="'+w+'" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+sh.map(([k,attrs])=>'<'+k+' '+Object.entries(attrs).map(([a,b])=>a+'="'+b+'"').join(' ')+'/>').join('')+'</svg>'
const btn=(action,i,label,key='',extra='')=>`<button class="round ${extra}" data-a="${action}" aria-label="${label}" data-tip="${label}${key?'  '+key:''}">${icon(i)}</button>`
const keycap=k=>'<kbd>'+k+'</kbd>'

const weathers=[Sun,Sunset,MoonStar,Sunset,Sun,MoonStar]
const profiles=['初见白','薄荷绿','落日橘']
const logo=`<svg width="62" height="58" viewBox="0 0 66 58" fill="none" aria-hidden="true">
<g stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="39" r="11" fill="#faffdd" stroke="#163c30" stroke-width="4"/><circle cx="50" cy="39" r="11" fill="#faffdd" stroke="#163c30" stroke-width="4"/>
<path d="M16 39l10-16 8 15 9-15H26M16 39h18M50 39 40 15h-5" stroke="#129c60" stroke-width="4"/>
<path d="M18 21h10M42 14h6" stroke="#163c30" stroke-width="4"/>
<path d="M28 16C11 18 10 6 10 6s15-2 18 10Z" fill="#74d34c" stroke="#145a39" stroke-width="2.6"/>
<path d="M28 16S25 5 38 3c1 8-3 12-10 13Z" fill="#b8ed54" stroke="#145a39" stroke-width="2.6"/>
</g></svg>`
const intro=`<div id="brand">${logo}<div><strong><em>小绿</em>漫游嘉庚</strong><small>CAMPUS RIDE CLUB</small></div></div>`
export function interfaceUI(game){
 const touch=matchMedia('(pointer:coarse)'),tall=matchMedia('(orientation:portrait)')
 const hud=$('#hud'), panel=$('#panel'),notice=$('#notices'),view=$('#ride')
 const {sim}=game,s=sim.state,audio=sound()
 let ratioIdx=0,watermark=true,grid=false,filmMode=false,point=null
 let album=null
 const prefs=saved()
 game.sky.set(prefs.phase);game.sky.setWeather(prefs.weather);game.sky.auto=prefs.cycle
 game.tour.pace=prefs.pace
 audio.setLevels?.(prefs.levels)
 let seek=false,mission=null,adjusting=false,pure=false,destination=-1,saveWarning=false
 let gender=prefs.gender==='girl'?'girl':'boy',outfit=[1,2].includes(prefs.outfit)?prefs.outfit:0
 let book=new Set((Array.isArray(prefs.stamps)?prefs.stamps:[]).filter(i=>stops[i]))
 let light=prefs.phase,playing=false,modal='',noticeTimeout,selected=0,road='',lastMap=-10,lastStamp=-10

 function save(){
   Object.assign(prefs,{gender,outfit,stamps:[...book],phase:game.sky.phase,cycle:game.sky.auto,weather:game.sky.weather,pace:game.tour.pace})
   if(!persist(prefs)&&!saveWarning){saveWarning=true;show('浏览器未能储存进度，请到设置导出备份。',4200)}
 }
 const show=(txt,sec=1750)=>{
    notice.innerHTML=txt;notice.classList.add('show');clearTimeout(noticeTimeout)
    noticeTimeout=setTimeout(()=>notice.classList.remove('show'),sec)
 }
 const memories=journal(game,prefs,book,save,icon)
 game.remember=(canvas,i)=>memories.remember(canvas,0,i)
 game.tour.last=prefs.last
 game.checkpoint=i=>{game.tour.last=prefs.last=i;memories.stamp(memories.filmIds[i]);save()}
 const home=mainMenu(game,icon,logo,()=>playing)
 const film=studio(game,audio,show,()=>{game.hidePerson=false;close();open('replay')})
 hud.innerHTML=`<section id="northwest">${intro}<button id="place" data-a="map" title="打开校园地图">${icon(MapPin,17)}<b>嘉庚广场</b>${icon(ChevronRight,14)}</button></section>
 ${__DEV__?`<button id="surveyBtn" data-a="atlas" aria-label="外拍机位 T">${icon(MapPinned,17)} 外拍机位 ${keycap('T')}</button>`:''}
 <button id="bearing" data-a="clearPin" aria-label="取消方向指引" hidden></button>
 ${__DEV__?'<button id="marked" data-a="unmark"></button>':''}
 <section id="tools">
 ${btn('closet',Shirt,'更换骑手','C')}${btn('weather',Sun,'切换光线','L')}${btn('sound',VolumeX,'音乐与环境声','B')}${btn('photo',Camera,'拍照与录像','P','photoButton')}${btn('video',Video,'开始录像','O','videoButton')}${btn('pocket',Backpack,'随行背包','','packBtn')}${btn('help',Settings2,'设置与玩法','H')}
 </section>
 <section id="minimap">
 <button id="mapBtn" data-a="map" aria-label="校园地图 M"><canvas width="396" height="396"></canvas><span>${icon(MapIcon,16)} 地图 ${keycap('M')}</span><b id="miniName"></b></button>
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></section>
 <section id="speedbox"><div id="speed">
 <svg viewBox="0 0 180 106"><path d="M13 95a77 77 0 0 1 154 0" stroke="#ffffff35"/><path id="arc" pathLength="100" d="M13 95a77 77 0 0 1 154 0" stroke="#cff36c" stroke-dasharray="0 100" />
 ${Array.from({length:19},(_,i)=>'<path transform="rotate('+(i*10-90)+' 90 95)" d="M90 29v'+(i%3===0?'8':'4')+'" stroke="#ffffe8" stroke-width="2.3"/>').join('')}</svg>
 <div class="read"><strong id="kmh">0</strong><small>km/h</small></div>
 <div class="odo">${icon(Bike,19)} <b id="odo">0.00</b> km</div></div>
 <button data-a="book" id="badges">${icon(Stamp,18)} 校园记忆 <b>0 / ${stops.length}</b></button></section>
 <section id="keys"><span>${keycap('WASD')}<b>或</b>${keycap('↑←↓→')}</span><span>${keycap('Shift')}<b id="boostText">加速</b></span><span>${keycap('空格')}<b>刹车</b></span><span>${keycap('V')}<b>视角</b></span><button data-a="help" aria-label="查看全部操作">${icon(CircleHelp,18)}</button></section>
 <section id="explore">
   <button id="walk" data-a="walk"></button>
   <button id="library" data-room="12">${icon(LibraryBig,17)}图书馆</button>
   <button id="classroom" data-room="3">${icon(Presentation,17)}公一</button>
   <button id="exit" data-a="exit">${icon(DoorOpen,18)}离开${keycap('Q')}</button>
 </section>
 <button id="interact" data-a="interact"></button>
 <button id="stopFilm" data-a="video" aria-label="停止录像">${icon(Square,14)}<b id="timer">00:00</b> 停止</button>
 <div id="wind"></div>
 ${driveMarkup(icon)}`
 const driveKeys=bindDriveKeys($('#mobile'),game,prefs)
 const tour=game.tour
 const mini=$('#mapBtn canvas'),speed=$('#kmh'),odo=$('#odo'),arc=$('#arc'),place=$('#place b')
 const badge=$('#badges b'),prompt=$('#interact'),walkButton=$('#walk')
 let walkState='',context=''
 function refresh(){
    const room=game.room
    const id=room?.id||String(s.walking)
    if(id!==walkState){
      if(walkState)driveKeys.clear()
      walkState=id
      document.body.classList.toggle('indoors',!!room)
      document.body.classList.toggle('walking',s.walking)
      walkButton.innerHTML=icon(s.walking?Bike:Footprints,17)+(s.walking?'骑车':'下车')+keycap('Q')
      $('#boostText').textContent=s.walking?'跑步':'加速'
      $('.odo svg').outerHTML=icon(s.walking?Footprints:Bike,19)
    }
    if(!s.walking)driveKeys.label()
    const door=!room&&nearby(s),obj=game.point()
    const label=door?'进入'+(door.index===12?'图书馆':'公一 208'):obj&&obj.d<(obj.activate?2.4:2.35)?obj.name:''
    if(label!==context){
      context=label
      prompt.classList.toggle('visible',!!label)
      prompt.innerHTML=icon(door?DoorOpen:BookOpen,19)+label+keycap('E')
    }
 }
 function enterRoom(i){
    if(tour.active&&i!==12)tour.end()
    // A map visit during a tour should return to the same spot and direction.
    const parked=tour.active&&!game.room?{x:s.x,z:s.z,yaw:s.yaw,walking:s.walking}:null
    close()
    if(tour.shot)tour.skip()
    game.enter(i)
    if(parked)game.parked=parked
    collect();refresh()
    show(icon(Footprints,18)+' '+game.room.name+' · 走近绿点可互动',2200)
 }
 function leaveRoom(){
    if(!game.room)return
    close();game.leave();refresh();show('已返回楼外')
 }
 game.rider.setStyle(gender,outfit)
 function collect(){
    if(home.active)return
    for(let i=0;i<stops.length;i++){
      const p=stops[i]
      if((game.room?game.room.index===i:Math.hypot(s.x-p.x,s.z-p.z)<(p.rad||23))&&!book.has(i)){
       memories.stamp(i)
       if(game.time>.4&&!game.photo&&!tour.active&&!tour.done){
         if(playing)audio.stamp()
         show(icon(Stamp)+' '+(book.size===stops.length?'集齐全部校园印章！':p.name+' · 打卡成功'),2400)
       }
      }
    }
    badge.textContent=book.size+' / '+stops.length
 }
 function resetInput(){driveKeys.clear();game.tool=false;drag=null;pinch=null;tapStart=null;lastTap=0}
 const routing=planner(sim)
 let releaseGuide=null,mapMode=0
 function close(){
    if(!modal)return
    releaseGuide?.();releaseGuide=null;mapMode=0
    panel.replaceChildren();panel.className='';modal=''
    if(game.photo){game.cameraKit.dispose();pure=false;adjusting=false;mission=null}
    game.closet=game.photo=game.hidePerson=false;game.paused=home.active
    document.body.classList.remove('inPanel','inPhoto','inCloset')
    if(tour.done&&tour.awarded)tour.done=false
    resetInput()

    view.focus({preventScroll:true})
 }
 function open(name){
    if(modal===name){close();return}
    close();resetInput();modal=name
    game.paused=true;document.body.classList.add('inPanel');notice.classList.remove('show')
    game.closet=name==='closet';game.photo=name==='photo'
    if(game.closet)document.body.classList.add('inCloset')
    if(game.photo){
      document.body.classList.add('inPhoto');game.cameraKit.warm()
      if(tour.active&&tour.cinema&&!tour.lightOverride){game.sky.set([3,0,4,4,1,2,2][tour.preset]??0);tour.lightOverride=true}
      light=game.sky.phase
    }
    panel.className='open '+name
    drawPanel()
 }
 function drawPanel(){
   const closeBtn=btn('close',X,'关闭','Esc')
   const header=(ic,title,sub)=>`<header><i>${icon(ic,25)}</i><div><h2>${title}</h2><p>${sub}</p></div>${closeBtn}</header>`
   let body=''
   if(modal==='journey'||modal==='arrival')body=ride.menu(modal==='arrival')
   else if(modal==='pocket')body=pocket(icon,closeBtn,{game,book,playing})
   else if(modal==='map'){
     body=header(MapIcon,'校园地图','蓝点是你的位置 · 拖动或缩放查看校道')+guideHTML(icon)
   }else if(modal==='book'){
     body=header(Stamp,'校园记忆','厦门大学嘉庚学院　/　旅行手册')+memories.render(seek)
   }else if(modal==='closet'){
     body=header(Shirt,'我的骑手','下一站，你想骑去哪？')+`
     <h3>选择角色</h3><div class="choice">${['boy','girl'].map((id,i)=>`<button data-gender="${id}" class="${gender===id?'active':''}">${i?'女生':'男生'}${gender===id?icon(Check,15):''}</button>`).join('')}</div>
     <h3>上衣配色</h3><div class="choice">${profiles.map((v,i)=>`<button data-look="${i}" class="${i===outfit?'active':''}"><i class="swatch c${i}"></i>${v}</button>`).join('')}</div>
     <button data-a="close" class="primary wide">${s.walking?'出发':'骑车去'} ${icon(ArrowRight,19)}</button>`
   }else if(modal==='help'){
     body=header(Settings2,'设置与玩法','厦门大学嘉庚学院 · 非官方校园创作')+`
     ${driveOptions(!!prefs.mirrorDrive,touch.matches?'<button class="fullBtn" data-a="full">'+icon(Maximize,16)+fullLabel()+'</button>':'')}
     <div class="prefHead"><strong>游戏声音</strong><button class="pill" data-a="master">${playing?'已开启':'已静音'}</button></div>
     ${['配乐','环境','音效'].map((v,i)=>range('mix'+i,v,prefs.levels[i],0,100,1,'%')).join('')}
     <h3>光线与天气</h3>${daylight(game)}
     <h3>画质</h3><div class="choice">${['流畅','标准 · 自适应','高清'].map((v,i)=>`<button data-quality="${i}" class="${game.quality===i?'active':''}">${v}</button>`).join('')}</div>
     <div class="saves"><button data-a="backup">导出存档</button><button data-a="restore">合并存档</button>
     <input type="file" id="importSave" accept=".json,application/json" hidden><button data-a="osm">地图数据</button></div>
     <details id="community"><summary>社区共建与使用许可</summary>
       <p>个人非官方作品。免费玩、学着改、做非商业二创，都不用申请。分享改版请标明出处和改动。商用或架设公开游戏站点需另获授权。</p>
       <p>想一起补校园？记下位置、朝向和你看到的差别。请勿在反馈中留下个人信息。</p>
       <details><summary>查看完整条款与署名</summary><pre></pre></details>
     </details>
     <details><summary>键盘与鼠标操作</summary>
     <div class="shortcuts">${[['WASD / ↑↓←→','移动'],['Shift','按住加速 / 奔跑'],['Q','下车、骑车或离开'],['E','进入建筑或互动'],['N','光落嘉庚 · 十六站'],['G','七站漫游'],...(__DEV__?[["T","外拍机位与参考图"]]:[]),['O','录像 / 停止'],['空格','刹车'],['V','切换视角'],['鼠标拖动','环视四周'],['滚轮','拉近或拉远'],['J','按车铃'],['P','拍照'],['F','定速巡航'],['M','地图传送'],['R','回到最近校道'],['C','更换骑手'],['L','切换光线']].map(([k,v])=>'<span>'+keycap(k)+v+'</span>').join('')}</div>
     </details>
     <div class="quick">${[['view',View,'视角'],['reset',RotateCcw,game.room?'回到入口':'回到路面'],...(__DEV__?[["report",LocateFixed,"保存纠错图"]]:[]),...(touch.matches?[]:[['full',Maximize,fullLabel()]])].map(([id,ic,title])=>`<button data-a="${id}">${icon(ic,18)}${title}</button>`).join('')}</div>
     ${film.last?`<button class="primary" data-a="replay">${icon(Play,16)} 回看上一段录像</button>`:''}
     ${!home.active?`<button class="primary wide" data-a="home">返回首页</button>`:""}<p class="credit">非官方校园创作 · 进度仅存本机<br>备份包含本机相册缩略图。合并会保留已有印章与照片，采用导入的设置并重新加载。<br>录像最长 3 分钟，只录游戏画面和游戏声音。<br>校园与路线为游戏示意，不用于实地导航。游戏不读取设备位置，存档只在当前浏览器保存。<br><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL</a>　<a href="https://edf.xmu.edu.cn/info/1033/11831.htm" target="_blank" rel="noopener noreferrer">小绿实拍参考 ↗</a></p>`
   }else if(modal==='point'){
     body=header(BookOpen,point.name,game.room.name)+`<p class="story">${point.text}</p><button data-a="close" class="primary wide">继续探索 ${icon(Footprints,18)}</button>`
   }else if(modal==='replay'){
     body=header(Video,'我的录像','本次打开游戏期间可回看最近一段，别忘了保存')+`<video playsinline controls src="${film.last.url}"></video><footer>${film.last.size} MB · ${film.last.name.split('.').pop().toUpperCase()}<a class="primary" download="${film.last.name}" href="${film.last.url}">${icon(Download,19)} 保存视频</a></footer>`
   }else if(modal==='photo'){
     panel.innerHTML=`<div class="frame ${grid?'grid':''}"></div>
       ${adjusting?controls(game,mission):''}<div id="photoTools">${btn('close',X,'退出拍摄')}<b>${sim.location()}</b>${!game.room?btn('weather',weathers[light],'切换光线'):''}${btn('adjust',Settings2,'焦距、光线与色彩','',adjusting?'on':'')}${btn('photoView',View,'切换视角')}${btn('grid',Grid3x3,'九宫格','',grid?'on':'')}<button data-a="format" aria-label="调整画幅">${formats[ratioIdx][0]}</button></div>
       <div class="shutter ${filmMode?'filmMode':''}">
       <div class="tabrow"><button data-a="still" class="${filmMode?'':'selected'}">照片</button><button data-a="movie" class="${filmMode?'selected':''}">视频</button></div>
       <div class="studioRow">${btn('model',game.hidePerson?EyeOff:Eye,game.hidePerson?'显示人物':'隐藏人物')}
       <button class="trigger" data-a="${filmMode?'video':'capture'}" aria-label="${filmMode?'录制视频':'拍摄并保存'}">${icon(filmMode?Video:Camera,27)}</button>
       ${filmMode?btn('sound',playing?Music2:VolumeX,'背景音乐'):btn('card',Image,'明信片题字','',watermark?'on':'')}</div>
       <span>${filmMode?'录制时可移动 · 最长 3 分钟':(watermark?'校园明信片':'纯净照片')+' · 拖动环视'}</span></div>`
       panel.classList.toggle('noUi',pure)
       if(mission&&!adjusting)panel.insertAdjacentHTML('beforeend','<button class="brief" data-a="adjust">'+mission.hint+'</button>')
       updateFrame();return
   }
   panel.innerHTML='<article role="dialog" aria-modal="true">'+body+'</article>'
   const notices=panel.querySelector('#community pre')
   if(notices)notices.textContent=document.getElementById('gameNotices').content.textContent
   if(modal==='map'){
     releaseGuide?.()
     releaseGuide=attachGuide(panel.querySelector('article'),{game,book,icon,planner:routing,initial:selected,select:i=>selected=i,mode:mapMode})
   }
   panel.querySelector('[data-a=close]')?.focus({preventScroll:true})
 }
 function updateFrame(){
    if(!game.photo)return
    const [x,y,w,h]=framing(innerWidth,innerHeight,formats[ratioIdx][1])
    Object.assign($('.frame').style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'})
 }
 window.addEventListener('resize',updateFrame)
 function takeShot(testCapture){
   const debug=__DEV__&&testCapture
   const out=game.renderShot((__DEV__&&debug)?0:formats[ratioIdx][1])
   const {width:w,height:h}=out
   const award=(__DEV__&&debug)?'':memories.remember(out,formats[ratioIdx][1],null,mission)
   const ctx=out.getContext('2d')
   if(debug||watermark){
   const fs=Math.max(12,Math.min(w/32,h/23)),pad=.042*Math.min(w,h)
   let grad=ctx.createLinearGradient(0,h-fs*5,0,h);grad.addColorStop(0,'#0c262000');grad.addColorStop(1,'#0a2a24bc')
   ctx.fillStyle=grad;ctx.fillRect(0,h-fs*5,w,fs*5)
   ctx.fillStyle='#fffdec';ctx.font='900 '+fs+'px sans-serif';ctx.fillText(sim.location(),pad,h-pad-fs*.88)
   let info=(__DEV__&&debug)?'x '+s.x.toFixed(2)+'  z '+s.z.toFixed(2)+'  yaw '+s.yaw.toFixed(3)+'  orbit '+game.orbit.toFixed(2)+'  pitch '+game.tilt.toFixed(2)+'  view '+game.mode:'小绿漫游嘉庚   /   '+(game.room?'室内漫步':photoOpts[light])+'    '+(s.odo/1000).toFixed(2)+' km'
   ctx.font='bold '+fs*.47+'px sans-serif';ctx.fillText(info,pad,h-pad,w-pad*2)
   }
   const a=document.createElement('a')
   const clean=(__DEV__&&debug)?'纠错_'+s.x.toFixed(1)+'_'+s.z.toFixed(1):watermark?'明信片':'照片'
   a.download='小绿漫游嘉庚_'+sim.location()+'_'+clean+'_'+Date.now()+'.jpg'
   a.href=out.toDataURL('image/jpeg',.95);a.click()
   if(award){if(playing&&award.startsWith('捕捉到'))audio.stamp();show(icon(Camera,18)+award,3000);return}
   show(icon(Camera,18)+((__DEV__&&debug)?'已生成带坐标的纠错图':watermark?'已生成校园明信片':'已保存纯净照片'))
 }
 function openAtlas(id){
   if(!__DEV__)return
   if(film.active){show('请先停止录像');return}
   close();resetInput()
   game.paused=game.surveying=true
   album??=atlas({
     here:()=>({x:s.x,z:s.z,room:s.room}),
     render:(p,w)=>game.lens.render(p,w),
     close:()=>{game.paused=game.surveying=false;resetInput();view.focus({preventScroll:true})},
     pin:p=>{
       tour.end()
       if(p.room)game.enter(p.room==='library'?12:3)
       else game.travel({x:p.x,z:p.z,yaw:Math.atan2(p.tx-p.x,p.z-p.tz)})
       game.walk(true)
       s.x=p.x;s.z=p.z;s.yaw=Math.atan2(p.tx-p.x,p.z-p.tz)
       game.resetCam();game.lens.setPin(p);refresh()
       show(p.id+' · 橙色光圈是站位，箭头指向镜头中心',2500)
     }
   })
   album.open(id)
 }
 function weather(n){
   light=n;game.sky.set(light);save()
   document.querySelectorAll('[data-a=weather]').forEach(b=>b.innerHTML=icon(weathers[light]))
 }
 // Only ask for fullscreen from a real button click. No asynchronous
 // orientation outcome can block entry or relaunch a dismissed screen.
 let locked=false
 async function wideScreen(optional=false){
   try{
     if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
     if(touch.matches&&document.fullscreenElement&&screen.orientation?.lock){
       await screen.orientation.lock('landscape')
       locked=true
     }
   }catch{
     if(!optional)show(touch.matches?'请关闭竖屏锁定，横握手机':'当前浏览器不支持全屏')
   }
 }
 document.addEventListener('fullscreenchange',()=>{
   if(!document.fullscreenElement&&locked){
     locked=false
     try{screen.orientation?.unlock?.()}catch{}
   }
   const full=panel.querySelector('[data-a=full]')
   if(full)full.lastChild.textContent=fullLabel()
 })
 function fullLabel(){return document.fullscreenElement?'退出全屏':touch.matches?'全屏横玩':'全屏'}
 function action(a){
   if(a==='home'){
     if(film.active)return
     close();tour.end();resetInput();destination=-1;$('#bearing').hidden=true
     if(game.room)game.leave()
     home.show();return
   }
   if(home.active){
     if(a==='prevVista'||a==='nextVista'){home.next(a==='nextVista'?1:-1);return}
     if(['start','photo','go','reset','closet','view','again','manual','lightAuto','lightManual','navigate','replay','showCard'].includes(a)||a.startsWith('jump')){
       home.hide()
       if(a==='start'){
          close();destination=-1;game.travel(stops[1]);refresh();collect()
          if(touch.matches){
            const tip=prefs.mirrorDrive?'左手转向 · 右手油门上滑加速':'右手转向 · 左手油门上滑加速'
            show(tall.matches?'试试横握手机 · 油门上滑加速':tip,3200)
            if(tall.matches&&screen.orientation?.lock&&document.fullscreenEnabled&&innerWidth<680)wideScreen(true)
          }else show('按 W 或 ↑ 出发，拖动画面环视',3600)
          return
       }
     }
   }
   if(a==='album'){memories.album().catch(()=>show('导出失败，请重试'));return}
   if(a==='reelAlbum'){memories.reelAlbum().catch(()=>show('导出失败，请重试'));return}
   if(a==='stamps'||a==='moments'){seek=a==='moments';drawPanel();return}
   if(a==='backup'){save();backup(prefs,game);return}
   if(a==='restore'){$('#importSave').click();return}
   if(a==='osm'){
     const a=document.createElement('a');a.download='campus-ODbL.json'
     const url=URL.createObjectURL(new Blob([JSON.stringify({...campus,source:'© OpenStreetMap contributors',attribution:'https://www.openstreetmap.org/copyright',license:'ODbL 1.0',licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/'})],{type:'application/json'}))
     a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);return
   }
   if(a==='master'){action('sound');drawPanel();return}
   if(a==='cycle'){game.sky.auto=!game.sky.auto;save();drawPanel();return}
   if(a==='tourMap'||a==='lakeMap'){
      close();mapMode=a==='tourMap'?2:3;open('map');return
   }
   if(a==='navigate'){
      tour.end();if(game.room)game.leave();destination=selected;close()
      game.guidance=routing.track(s,destination,game.time)
      show(game.guidance?.route?'沿橙色箭头走 · 偏离后自动重算':'附近没有接入校道 · 显示直线方向',2300);return
   }
   if(a==='clearPin'){destination=-1;$('#bearing').hidden=true;return}
   if(['adjust','clean','zero'].includes(a)){
     if(a==='zero'){game.cameraKit.reset();game.resetCam()}
     if(a==='clean'){pure=!pure;adjusting=false;if(pure)show('轻触画面恢复取景工具')}
     if(a==='adjust')adjusting=!adjusting
     drawPanel();return
   }
   if(ride.handle(a)){if(a==='pace')save();if(tour.active)destination=-1;return}
   if(tour.shot&&['photo','view','interact',...(__DEV__?['atlas']:[]),'closet','weather'].includes(a))tour.skip()
   if(a==='go'||a==='reset'&&!game.room)tour.end()
   if(['walk','cruise'].includes(a)&&!game.room)tour.takeOver()
   if(__DEV__&&a==='atlas'){openAtlas(game.lens.pin?.id);return}
   if(__DEV__&&a==='unmark'){game.lens.setPin(null);$('#marked').textContent='';return}
   if(a==='video'){
     if(film.active){film.stop();return}
     film.setRatio(game.photo?formats[ratioIdx][1]:0)
     if(film.start()){
       const hidden=game.hidePerson
       close();game.hidePerson=hidden
       show('录制中 · 按 O 或点击停止',1450)
     }
     return
   }
   if(film.active&&['pocket','photo','help','map','closet','book','replay',...(__DEV__?['report']:[])].includes(a)){show('请先停止录像');return}
   if(['still','movie','grid','format','card','model'].includes(a)){
     if(a==='grid')grid=!grid
     if(a==='model')game.hidePerson=!game.hidePerson
     if(a==='card')watermark=!watermark
     if(a==='format')ratioIdx=(ratioIdx+1)%formats.length
     if(a==='still'||a==='movie')filmMode=a==='movie'
     drawPanel();return
   }
   if(a==='exit'||(a==='walk'&&game.room)){leaveRoom();return}
   if(a==='walk'){
     game.walk(!s.walking);refresh()
     show(icon(s.walking?Footprints:Bike,18)+(s.walking?(touch.matches?' 轻推慢走，推到底跑步 · 右手环视':' 已下车 · 随时可以骑车'):' 继续骑行'))
     return
   }
   if(a==='interact'){
     const entry=nearby(s)
     if(!game.room&&entry)enterRoom(entry.index)
     else if(game.room){
       point=game.point()
       if(point?.d<2.4){
         if(point.activate)show(point.activate())
         else if(!film.active)open('point')
       }else show('靠近展区或书架再互动')
     }else show('在图书馆或公一门口按 E 进入')
     return
   }
   if(['pocket','closet','book','help','map','photo','replay'].includes(a)){
     if(a==='photo')filmMode=false
     if(a==='map'){
       let d=game.room?-1:Infinity
       if(game.room)selected=game.room.index
       places.forEach((p,i)=>{let v=Math.hypot(p.x-s.x,p.z-s.z);if(v<d){d=v;selected=i}})
       if(destination>=0)selected=destination
     }
     open(a);return
   }
   if(a==='close'){close();return}
   if(a==='go'){destination=-1;game.travel(places[selected]);close();refresh();let prev=book.size;collect();if(book.size===prev)show(icon(MapPin,18)+' 已抵达 '+places[selected].name);return}
   if(a==='capture'||__DEV__&&a==='report'){takeShot(__DEV__&&a==='report');return}
   if(a==='weather'){
     if(game.room){show('在户外可以切换光线');return}
     if(tour.active&&tour.cinema){
       if(tour.lightOverride&&light>=2){
         tour.lightOverride=false;weather(0);show('已恢复沿途光影');return
       }
       weather(tour.lightOverride?light+1:0);tour.lightOverride=true
     }else weather([4,2,5,0,1,3][game.sky.phase])
     if(adjusting)drawPanel();show(icon(weathers[light],18)+(game.room?'室内漫步':photoOpts[light]));return
   }
   if(a==='bell'){if(s.walking)return;const hello=game.life.greet?.();if(!playing){show(hello?'有同学向你挥手':matchMedia('(pointer:coarse)').matches?'已静音 · 在右上角背包开启声音':'已静音 · 按 B 开启声音',1300);return}audio.bell();show(icon(Bell,17)+' 叮铃！',630);return}
   if(a==='sound'){
     playing=audio.toggle();prefs.audio=playing;save()
     document.querySelectorAll('[data-a=sound]').forEach(b=>b.innerHTML=icon(playing?Music2:VolumeX))
     $('[data-a=sound]').classList.toggle('on',playing)
     show(playing?'声音已开启':'声音已关闭');return
   }
   if(a==='full'){
     if(document.fullscreenElement)document.exitFullscreen().catch(()=>show('请使用系统手势退出全屏'))
     else {close();wideScreen()}
     return
   }
   if(a==='reset'){game.recover();close();show(game.room?'已回到入口':'已回到附近路面');return}
   if(a==='cruise'&&!s.walking){s.cruise=!s.cruise;return}
   if(a==='view'||a==='photoView'){
     if(modal==='help')close()
     game.mode=(game.mode+1)%3;if(!sim.stick.free)game.orbit=0;game.tilt=0;game.zoom=1
     show(['跟随视角','第一人称','高位视角'][game.mode]);return
   }
 }
 document.addEventListener('click',e=>{
   if(e.target===panel&&modal!=='photo'){close();return}
   const b=e.target.closest('button')
   if(!b)return
   const d=b.dataset
   if(playing&&d.a!=='sound')audio.tap?.()
   if(d.a){if(modal==='pocket'&&d.a!=='close')close();action(d.a);return}
   if(d.moment!=null){
     const m=moments[+d.moment],[x,z,yaw]=m.at
     home.hide();tour.end();destination=-1;close()
     if(sim.outdoorBlocked(x,z))game.travel(places[m.spot]);else game.travel({x,z,yaw})
     game.cameraKit.reset();game.sky.auto=false;game.sky.setWeather(0)
     filmMode=false;ratioIdx=0;open('photo');mission=m;game.hidePerson=true;game.tilt=m.tilt??(m.spot===13?.33:.11)
     game.cameraKit.focal=(innerWidth<innerHeight?m.vertical:m.focal)??(m.spot===13?20:23)
     collect();drawPanel()
     return
   }
   if(d.time!=null||d.cloud!=null){
      if(tour.active&&tour.cinema)tour.lightOverride=true
      if(d.time!=null){game.sky.auto=false;weather(+d.time)}
      else game.sky.setWeather(+d.cloud)
      save();drawPanel();return
   }
   if(d.grade!=null){game.cameraKit.grade=+d.grade;drawPanel();return}
   if(d.room!=null){home.hide();enterRoom(+d.room);return}
   if(d.point!=null){selected=+d.point;open('map');return}
   if(d.stop!=null)selected=+d.stop
   else if(d.mirror!=null){prefs.mirrorDrive=d.mirror==='1';driveKeys.layout();save()}
   else if(d.quality!=null)game.resizeQuality(+d.quality)
   else if(d.gender||d.look!=null){
     if(d.gender)gender=d.gender
     if(d.look!=null)outfit=+d.look
     game.rider.setStyle(gender,outfit);save()
   }else return
   drawPanel()
 })
 view.addEventListener('click',()=>{if(pure)action('clean')})
 panel.addEventListener('input',e=>{
   const input=e.target,k=input.dataset.slider
   if(!k)return
   const v=input.valueAsNumber
   input.nextElementSibling.textContent=input.value+(k.startsWith('mix')?'%':({rise:' m',ev:' EV',focus:' m',focal:' mm'}[k]||''))
   if(k.startsWith('mix')){
     prefs.levels[Number(k.slice(3))]=v;audio.setLevels?.(prefs.levels)
     if(!playing){action('sound');$('[data-a=master]').textContent=playing?'已开启':'已静音'}
   }else game.cameraKit[k]=v
 })
 panel.addEventListener('change',async e=>{
   if(e.target.id==='importSave'){
      if(!e.target.files?.length)return
      try{await restore(e.target.files[0]);location.reload()}catch(err){show(err.name==='QuotaExceededError'?'存储空间不足，原存档已保留':'无法合并，请选择本游戏导出的有效存档',2600);e.target.value=''}
   }else if(e.target.dataset.slider?.startsWith('mix'))save()
 })
 const moves=['ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','Space','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
 const bindings={KeyN:'light',KeyG:'journey',...(__DEV__?{KeyT:'atlas'}:{}),KeyQ:'walk',KeyO:'video',KeyE:'interact',KeyM:'map',KeyP:'photo',KeyL:'weather',KeyB:'sound',KeyV:'view',KeyR:'reset',KeyJ:'bell',KeyC:'closet',KeyH:'help',KeyF:'cruise',KeyK:'book'}
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Escape'&&pure){action('clean');return}
   if(e.code==='Escape'){if(modal)close();else if(tour.shot)action('skip');else if(!home.active&&!film.active)open('help');return}
   if(modal){
     if((e.code==='Enter'||e.code==='KeyO')&&game.photo){e.preventDefault();if(!e.repeat)action(filmMode||e.code==='KeyO'?'video':'capture');return}
     if(e.code==='KeyL'&&game.photo)action('weather')
     if(e.code==='KeyV'&&game.photo)action('photoView')
     if(bindings[e.code]===modal&&!e.repeat)close()
     return
   }
   if(home.active){
     if(e.target.closest('button')&&['Space','Enter'].includes(e.code))return
     if(e.repeat)return
     const a={Enter:'start',KeyW:'start',ArrowUp:'start',ArrowLeft:'prevVista',ArrowRight:'nextVista',KeyN:'light',KeyB:'sound',KeyP:'photo',KeyH:'help',KeyK:'book'}[e.code]
     if(a){e.preventDefault();action(a)}return
   }
   if(tour.shot&&(e.code==='Enter'||e.code==='Space')){
     e.preventDefault();if(!e.repeat)action(e.code==='Enter'?'print':'auto')
     return
   }
   if(moves.includes(e.code)){e.preventDefault();if(!game.room)tour.takeOver();driveKeys.key(e.code,true);return}
   if(!e.repeat&&bindings[e.code]){e.preventDefault();action(bindings[e.code])}
 })
 window.addEventListener('keyup',e=>driveKeys.key(e.code,false))
 let drag=null,pinch=null,tapStart=null,lastTap=0
 // A second touch cancels the shortcut, as does an orbit or pinch gesture.
 view.addEventListener('pointerup',e=>{
   if(!tapStart||tapStart.id!==e.pointerId||game.photo||s.walking||tour.shot||modal||game.mode===1)return
   const t=performance.now(),a=tapStart;tapStart=null
   if(t-a.t>255||Math.hypot(e.clientX-a.x,e.clientY-a.y)>9)return
   if(lastTap&&t-lastTap<340){lastTap=0;action('bell')}else lastTap=t
 })
 view.addEventListener('pointerdown',e=>{
   if(game.paused&&!game.photo||tour.shot)return
   const x=e.clientX,y=e.clientY
   tapStart=!drag&&e.pointerType==='touch'&&Math.abs(x-innerWidth/2)<Math.min(96,innerWidth*.2)&&y>innerHeight*.4&&y<innerHeight*.94?{id:e.pointerId,x,y,t:performance.now()}:null
   if(!tapStart)lastTap=0
   view.setPointerCapture(e.pointerId)
   if(drag&&drag[2]!==e.pointerId){
     pinch={x:e.clientX,y:e.clientY,id:e.pointerId,zoom:game.zoom,start:Math.max(2,Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY))}
   }else drag=[e.clientX,e.clientY,e.pointerId]
   game.tool=true
 })
 view.addEventListener('pointermove',e=>{
   if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>9)tapStart=null
   if(drag&&pinch){
     if(e.pointerId===pinch.id){pinch.x=e.clientX;pinch.y=e.clientY}
     if(e.pointerId===drag[2])drag=[e.clientX,e.clientY,e.pointerId]
     let gap=Math.max(3,Math.hypot(drag[0]-pinch.x,drag[1]-pinch.y))
     game.zoom=clamp(pinch.zoom*pinch.start/gap,.53,game.photo?5:2.9);return
   }
   if(drag&&e.pointerId===drag[2]){
     game.orbit-=.007*(e.clientX-drag[0])
     game.orbit=Math.atan2(Math.sin(game.orbit),Math.cos(game.orbit))
     game.tilt=clamp(game.tilt+(e.clientY-drag[1])*.005,-1.15,.52)
     drag=[e.clientX,e.clientY,e.pointerId]
   }
 })
 view.addEventListener('lostpointercapture',()=>{drag=null;pinch=null;game.tool=false})
 view.addEventListener('contextmenu',e=>e.preventDefault())
 view.addEventListener('wheel',e=>{e.preventDefault();game.zoom=clamp(game.zoom*Math.exp(e.deltaY*.001),.53,game.photo?5:2.9)},{passive:false})
 const rest=()=>{resetInput();s.cruise=false}
 window.addEventListener('blur',rest)
 tall.addEventListener('change',rest)
 window.addEventListener('pagehide',rest)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()})
 function tick(dt,t){
   if(t-lastMap>.09||!!tour.shot!==document.body.classList.contains('inReel')){
     game.guidance=routing.track(s,(tour.active||game.room)?-1:destination,t)
     const heading=sim.stick.free?(game.followYaw??s.yaw)+game.orbit:s.yaw
     if(!tour.shot&&!modal&&!home.active){
       if(game.room)floorMap(mini,game.room,s,heading)
       else map(mini,s,book,destination,true,tour,game.guidance,heading)
     }
     lastMap=t;refresh();ride.update();audio.ambience(game,t)
     document.body.classList.toggle('boosting',s.boost&&!s.walking&&s.speed>1)
     const direction=$('#bearing')
     direction.hidden=destination<0||tour.active||!!game.room||film.active
     if(!direction.hidden){
       const target=places[destination],g=game.guidance,[x,z]=g.next,dx=x-s.x,dz=z-s.z,dist=Math.hypot(target.x-s.x,target.z-s.z)
       if(dist<12&&(!g.route||g.remaining<25)){direction.hidden=true;destination=-1;game.guidance=null;show('抵达 '+target.name)}
       else direction.innerHTML='<i style="transform:rotate('+(Math.atan2(dx,-dz)-heading)+'rad)">'+icon(ArrowUp,19)+'</i><strong>'+target.name+'<small>'+(g.route?'沿路 ':'直线 ')+meters(g.remaining)+'</small></strong> ×'
     }
     if(light!==game.sky.phase){light=game.sky.phase;$('#tools [data-a=weather]').innerHTML=icon(weathers[light])}
     const pin=__DEV__&&game.lens.pin
     if(__DEV__&&pin&&(pin.room||null)!==s.room){game.lens.setPin(null);$('#marked').textContent=''}
     else if(__DEV__&&pin)$('#marked').textContent=pin.id+' · '+Math.round(Math.hypot(s.x-pin.x,s.z-pin.z))+' m  ×'
     const kmh=Math.round(Math.abs(s.speed)*3.6)
     speed.textContent=kmh
     speed.classList.toggle('fast',kmh>=1000)
     arc.setAttribute('stroke-dasharray',(s.walking?Math.min(kmh*4.65,100):100*kmh/(kmh+34))+' 100')
     odo.textContent=((s.walking?s.steps:s.odo)/1000).toFixed(2)
     const next=sim.location()
     if(road!==next)$('#miniName').textContent=place.textContent=road=next
     hud.classList.toggle('moving',kmh>0)
     if(s.cruise!==document.body.classList.contains('cruising')){
       document.body.classList.toggle('cruising',s.cruise);$('#cruise').setAttribute('aria-pressed',String(s.cruise))
     }
   }
   if(t-lastStamp>.25&&!game.surveying){collect();lastStamp=t}
 }
 const ride=tourUI(game,{icon,open,close,show,film,chime:()=>{if(playing)audio.stamp()},resetInput,refresh,modal:()=>modal,music:()=>playing,toggleSound:()=>action('sound'),weather})
 const unlockAudio=()=>{if(prefs.audio&&!playing){playing=audio.toggle();if(playing)document.querySelectorAll('[data-a=sound]').forEach(b=>b.innerHTML=icon(Music2))}}
 window.addEventListener('pointerdown',unlockAudio,{once:true})
 window.addEventListener('keydown',unlockAudio,{once:true})
 const params=new URLSearchParams(location.search)
 const shot=__DEV__?params.get('survey'):null
 if(shot===null&&!params.has('route')&&location.hash!=='#light'&&!document.body.hasAttribute('data-light')&&(!__DEV__||!params.has('qa')||params.has('home')))home.show()
 else collect()
 if(shot===null&&(params.has('route')||location.hash==='#light'||document.body.hasAttribute('data-light')&&!params.has('qa')))requestAnimationFrame(()=>{
   const how=params.get('route')??'light'
   if(how==='light-auto'||how==='light-manual')ride.enter(how==='light-auto',true)
   else if(how==='light')action('light')
   else if(how==='auto'||how==='manual')ride.enter(how==='auto')
   else action('journey')
 })
 if(__DEV__&&shot!==null)requestAnimationFrame(()=>openAtlas(shot))
 return {tick,action,close,book,afterRender:film.tick}
}
