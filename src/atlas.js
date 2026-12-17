import hero from '../data/hero-shots.json'
import rooms from '../data/indoor-shots.json'
import campus from '../data/campus-shots.json'
import {pose,indoorFront,sortPoints,compass} from './geoShots.js'
import {chart,focus} from './atlasMap.js'
import {clamp} from './geometry.js'
import {Camera,ChevronLeft,ChevronRight,LocateFixed,MapPinned,Crosshair,Plus,Minus,Download,BookOpen,Check,RotateCcw,X,Maximize2,Menu,Search,Navigation} from 'lucide'

export const points=[...hero,...rooms,...campus].map(pose)
const refs=Object.fromEntries(points.map(p=>[p.id,p]))
// Keep the first lap short. Enter a room only after the shots outside its entrance.
export const route=['A01','A05','A09','A12','A10','A16','A17','A21','A26','I15','I17','I22','A35','A38','I01','I07','I09','I11','I14','A46','A50'].map(k=>refs[k]).filter(Boolean)
const svg=(ic,n=18)=>`<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic.map(([tag,d])=>'<'+tag+' '+Object.entries(d).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`
const button=(key,ic,title,extra='')=>`<button type="button" title="${title}" aria-label="${title}" data-at="${key}">${ic?svg(ic):''}${extra}</button>`
function save(filename,href){
 const a=document.createElement('a');a.download=filename;a.href=href;a.click()
}
function load(){
 try{return JSON.parse(localStorage.getItem('jg-survey-v1')||'{}')||{}}catch{return {}}
}
export function atlas(config={}){
 const host=document.createElement('div');host.id='atlas'
 document.body.append(host);host.hidden=true
 const $=s=>host.querySelector(s)
 let stats=load(),selected=refs[localStorageSafe()]||route[0],pool=route,scope='first',filter='',gps=null,state,coords=[],pointer,objectUrl
 let statusTimer,ready=false
 function localStorageSafe(){try{return localStorage.getItem('jg-camera-v1')}catch{return null}}
 const zones=[...new Set([...points].sort(sortPoints).map(p=>p.zone))]
 host.innerHTML=`
 <div class="aHeader"><div class="aTitle">${svg(Camera,24)}<div>嘉庚取景册<small>FIELD NOTES  /  01</small></div></div>
  <div class="aProgress"><strong></strong><div><i></i></div></div>
  <div class="aActions">${button('guide',BookOpen,'外拍说明','<span>拍摄方法</span>')}${button('export',Download,'导出记录','<span>导出记录</span>')}${config.close?button('close',X,'回到游戏'):''}</div>
 </div>
 <div class="aFilter">${button('catalog',Menu,'机位清单','清单')}
 <select aria-label="选择外拍区域"><option value="first">首拍 · ${route.length} 个</option><option value="all">全部 · ${points.length} 个</option>${config.here?'<option value="player">游戏角色附近</option>':''}<option value="near" disabled hidden>实地附近</option><option value="todo">还没拍</option><option value="redo">需要补拍</option><option value="done">已经拍好</option>${zones.map(z=>`<option value="${z}">${z} · ${points.filter(a=>a.zone===z).length}</option>`).join('')}</select>
 <label>${svg(Search,15)}<input type="search" placeholder="搜主一、A09…" aria-label="搜索楼名或机位"></label>
 <b></b></div>
 <div class="aMain">
 <div class="aMap"><canvas aria-label="取景地图，橙色箭头是站位，空心圆是镜头中心"></canvas>
 <div class="aMapBtns">${button('in',Plus,'放大')}${button('out',Minus,'缩小')}${button('focus',Crosshair,'回到选中机位')}${button('overview',MapPinned,'查看片区全图')}</div>
 <div class="aMapNote"></div>
 <small class="aCredit">© OpenStreetMap contributors · ODbL</small>
 <div class="aLoc">${button('gps',LocateFixed,'尝试定位','定位')}<button hidden data-at="near" type="button">附近机位</button><span></span></div>
 </div>
 <div class="aCard">
   <div class="aSubject"><code></code><h2></h2><em></em></div>
   <div class="aPhoto"><img alt="三维模型模拟取景"><button type="button" data-at="zoom" aria-label="放大参考图">${svg(Maximize2,16)}</button><span>模拟取景　4:3</span><i></i></div>
   <div class="aRead"></div><div class="aText"></div>
   <div class="aPair">${button('photo',Download,'保存参考图','参考图')}${config.pin?button('pin',MapPinned,'在游戏标记','标记机位'):''}${button('compare',Camera,'用实拍图对照','对照实拍')}</div>
   <div class="aMemo"><input type="text" maxlength="280" placeholder="现场备注，如向左挪了 3 米、楼牌名称" aria-label="现场备注"><small></small></div>
   <div class="aNav">${button('prev',ChevronLeft,'上一处')}${button('redo',RotateCcw,'需要补拍','补拍')}${button('done',Check,'已拍好','拍好了')}${button('next',ChevronRight,'下一处')}</div>
 </div></div>
 <div class="aToast" role="status"></div><div class="aSheet" hidden></div><input class="aFile" type="file" accept="image/*" hidden>`
 const cv=$('.aMap canvas'),layer=$('.aSheet'),select=$('select'),search=$('.aFilter input')
 function toast(msg){
    const n=$('.aToast');n.textContent=msg;n.classList.add('live');clearTimeout(statusTimer);statusTimer=setTimeout(()=>n.classList.remove('live'),3300)
 }
 function write(){
    try{localStorage.setItem('jg-survey-v1',JSON.stringify(stats))}
    catch{toast('当前浏览器不能保存进度，请在离开前导出记录')}
 }
 function getList(){
    if(filter){
     const term=filter.replace(/主楼群?([12345])(?:号楼)?/g,(_,i)=>'主'+'一二三四五'[i-1]).replace(/主教小楼|主教学楼/,'主楼群')
     if(term==='主楼群')return points.filter(p=>p.zone===term)
     return points.filter(p=>(p.id+p.name+p.zone+p.stand).toLowerCase().includes(term))
   }
    if(scope==='first')return route
    if(scope==='all')return points
    if(scope==='player'||scope==='near'){
      const ref=scope==='player'?config.here():gps
      if(!ref)return []
      const dist=p=>Math.hypot(p.x-ref.x,p.z-ref.z)
      return points.filter(p=>(p.room||null)===(ref.room||null)).sort((a,b)=>dist(a)-dist(b)).slice(0,15)
    }
    if(scope==='todo')return points.filter(p=>stats[p.id]?.flag!=='done')
    if(scope==='redo'||scope==='done')return points.filter(p=>stats[p.id]?.flag===scope)
    return points.filter(p=>p.zone===scope)
 }
 function refresh(){
    const n=points.filter(a=>stats[a.id]?.flag==='done').length
    $('.aProgress strong').textContent='已拍 '+n+' / '+points.length
    $('.aProgress i').style.width=n*100/points.length+'%'
    const rec=stats[selected.id]?.flag
    $('[data-at=done]').classList.toggle('active',rec==='done')
    $('[data-at=redo]').classList.toggle('active',rec==='redo')
    $('[data-at=done]').innerHTML=svg(Check)+(rec==='done'?'已拍好':'拍好了')
    $('.aFilter b').textContent=(pool.indexOf(selected)+1)+' / '+pool.length
 }
 function paint(reset=false){
    if(host.hidden||!cv.clientWidth)return
    if(reset||!state)state=focus(selected,cv.clientWidth,cv.clientHeight)
    coords=chart(cv,selected,pool,stats,state,gps)
 }
 function update(p,reset=true){
    if(!p)return
    selected=p
   $('.aToast').classList.remove('live')
    try{localStorage.setItem('jg-camera-v1',p.id)}catch{}
    $('.aSubject code').textContent=p.id
    $('.aSubject h2').textContent=p.name
    $('.aSubject em').textContent=p.room?'室内':p.priority===1?'首拍':p.confidence||'待实测'
    $('.aMapNote').textContent=p.room?'图上方朝'+indoorFront(p.room)+' · 室内示意':'橙箭头站位  →  空心圆取景中心'
    $('.aCredit').hidden=!!p.room;$('.aLoc').hidden=!!p.room
    $('.aRead').innerHTML=`<span><small>${p.room?'相对方向':'真北顺时针'}</small>${p.dir} ${p.angle}°</span><span><small>镜头俯仰</small>${p.elevation}</span><span><small>水平距离</small>约 ${p.distance} m</span>`
    const note=p.room?'面向'+indoorFront(p.room)+'为 0°，顺时针计角。':'参考坐标 WGS84　'+p.lat.toFixed(6)+'，'+p.lon.toFixed(6)
    $('.aText').innerHTML=`<p><b>站位</b>${p.stand}</p><p><b>取景</b>${p.detail}</p><small>${note}</small><small>横拍 4:3 · 主摄 1× · 镜头高约 1.55 m · 以实地为准</small>`
    $('.aMemo input').value=stats[p.id]?.note||''
    $('.aPhoto img').src=config.render(p)
    $('.aCard').scrollTop=0;distance();refresh();paint(reset)
 }
 function choose(id){
   const p=refs[id]
   if(!p)return
   if(!pool.includes(p)){scope='all';select.value=scope;filter=search.value='';pool=points}
   update(p)
 }
 function move(n){
    if(!pool.length)return
    const i=pool.indexOf(selected)
    update(pool[(i+n+pool.length)%pool.length])
 }
 function showSheet(title,html,cls=''){
   layer.hidden=false
   layer.innerHTML=`<div class="aDialog ${cls}"><header><b>${title}</b>${button('back',X,'关闭面板')}</header>${html}</div>`
   layer.querySelector('header button').focus({preventScroll:true})
 }
 function dismiss(){
   layer.hidden=true;layer.replaceChildren()
   if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}
 }
 function actions(action){
   switch(action){
    case 'back':dismiss();break
    case 'close':close();break
    case 'prev':move(-1);break
    case 'next':move(1);break
    case 'done':case 'redo':{
      const a=stats[selected.id]??={}
      a.flag=a.flag===action?'':action;a.time=new Date().toISOString()
      write();refresh();paint()
      toast(selected.id+(a.flag==='done'?' 已拍好，按右箭头去下一处':a.flag==='redo'?' 已标为补拍':' 已恢复为待拍'))
      break
    }
    case 'pin':{const p=selected;close();config.pin(p);break}
    case 'zoom':showSheet(selected.id+' · '+selected.name,'<img alt="模拟参考图">','aBig');$('.aBig img').src=$('.aPhoto img').src;break
    case 'photo':save('嘉庚_'+selected.id+'_模型参考.jpg',config.render(selected,2400));break
    case 'compare':$('.aFile').click();break
    case 'catalog':{
      const list=getList()
      showSheet('机位清单 · '+list.length,list.length?list.map(p=>`<button data-choose="${p.id}" class="${selected===p?'chosen':''}"><code>${p.id}</code><span>${p.name}</span><small>${({done:'已拍',redo:'补拍'})[stats[p.id]?.flag]||p.zone}</small></button>`).join(''):'<p>当前没有匹配项。选择其他分组或清空搜索。</p>','aList')
      $('.chosen')?.scrollIntoView({block:'center'});break
    }
    case 'guide':showSheet('拍摄方法',`<h3>先拍 21 个点</h3><p>首轮沿着主校门、主楼群、公一、图书馆、主五与主四走。在参考图上向上滑动可看到对照实拍、参考图下载与备注。室内只在允许且不打扰他人时拍。点「定位」并授权后，可选「附近机位」。仅在本页使用位置，找点时以地标为准。打开分组可以看全部 ${points.length} 处。</p>
      <h3>看图找角度</h3><p>户外图上北下南，橙箭头是站位，圆圈是画面中心，扇形是约 69° 的水平视场。方位以真北顺时针计算。优先对齐墙角、屋脊、基座与路口。坐标和距离来自简化模型，切勿机械照搬。</p>
      <h3>一处怎样拍</h3><p>手机主摄 1×、横向 4:3、镜头高约 1.55 米。先对照取景图拍一张，再沿同侧人行道各移动几步补两张，主体相邻画面约七成重叠。近处再拍一张窗框、红砖或檐口，别用数字变焦。保留未压缩原图。</p>
      <h3>如何交回</h3><p>同一处用机位号建文件夹，如 A09，照片依次记为 01、02、03。备注实际位置偏移和楼牌，导出记录与照片一起保留。记录只在本浏览器，照片需自行保存，系统不会上传。</p>
      <p>只在公开且可停留处拍摄。避开车道、岸边、施工区以及可识别的人脸、车牌、宿舍窗内和电脑屏幕。遇到遮挡请换位并备注，可直接标为补拍。</p>`);break
    case 'export':{
      const data=points.map(({id,name,zone})=>({id,name,zone,flag:stats[id]?.flag||'todo',note:stats[id]?.note||'',updated:stats[id]?.time||null}))
      const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,records:data},null,2)],{type:'application/json'}))
      save('嘉庚外拍记录_'+Date.now()+'.json',url);setTimeout(()=>URL.revokeObjectURL(url),30000);break
    }
    case 'focus':paint(true);break
    case 'overview':overview();break
    case 'in':case 'out':zoom(action==='in'?1.5:1/1.5);break
    case 'gps':locate();break
    case 'near':select.value='near';select.onchange();break
   }
 }
 function overview(){
   const set=pool.filter(a=>a.room===selected.room)
   if(set.length<2){paint(true);return}
   let xs=set.map(a=>a.x),zs=set.map(a=>a.z),lx=Math.min(...xs),lz=Math.min(...zs),dx=Math.max(...xs)-lx,dz=Math.max(...zs)-lz
   state={x:lx+dx/2,z:lz+dz/2,k:.77*Math.min(cv.clientWidth/Math.max(2,selected.room?dx:dz),cv.clientHeight/Math.max(2,selected.room?dz:dx))}
   paint()
 }
 function distance(){
   if(!gps)return
   const dx=selected.x-gps.x,dz=selected.z-gps.z
   const dir=compass((Math.atan2(dz,dx)*180/Math.PI+360)%360)
   $('.aLoc span').textContent='机位在'+dir+'约 '+Math.round(Math.hypot(dx,dz))+' m · 定位 ±'+Math.round(gps.r)+' m'
 }
 function locate(){
   if(!navigator.geolocation){toast('当前浏览器不支持定位，请用站位图与地标对照');return}
   toast('正在定位，仅在当前页面使用')
   navigator.geolocation.getCurrentPosition(({coords:c})=>{
     const x=(c.latitude-24.369505)*110770,z=(c.longitude-118.042534)*101450
     if(Math.abs(x)>2300||Math.abs(z)>1500){toast('定位超出校区范围，请按地标找点');return}
     gps={x,z,r:c.accuracy};distance()
     const option=$('option[value=near]')
     option.disabled=option.hidden=$('[data-at=near]').hidden=false
     if(scope==='near'&&!filter){pool=getList();update(pool[0]);return}
     toast('可点「附近机位」按距离查看最近 15 处')
     if(!selected.room)paint()
   },()=>toast('无法获取定位。请按站位图与地标对照。'),{timeout:8000,enableHighAccuracy:true,maximumAge:15000})
 }
 function pan(u,v){
    if(selected.room){state.x-=u/state.k;state.z-=v/state.k}
    else{state.x+=v/state.k;state.z-=u/state.k}
 }
 function zoom(f,u=0,v=0){
   pan(-u,-v);state.k=clamp(state.k*f,selected.room?1.2:.086,selected.room?175:32);pan(u,v);paint()
 }
 cv.addEventListener('wheel',e=>{
   e.preventDefault();zoom(Math.exp(-e.deltaY*.002),e.offsetX-cv.clientWidth/2,e.offsetY-cv.clientHeight/2)
 },{passive:false})
 const fingers=new Map()
 const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1}
 cv.onpointerdown=e=>{
    cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])
    pointer={x:e.clientX,y:e.clientY,moved:fingers.size>1}
 }
 cv.onpointermove=e=>{
   if(!pointer||!fingers.has(e.pointerId))return
   const [x,y]=fingers.get(e.pointerId),old=fingers.size>1?gap():0
   fingers.set(e.pointerId,[e.clientX,e.clientY])
   if(old){zoom(gap()/old);return}
   if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>4)pointer.moved=true
   if(pointer.moved){pan(e.clientX-x,e.clientY-y);paint()}
 }
 cv.onpointercancel=()=>{fingers.clear();pointer=null}
 cv.onpointerup=e=>{
   fingers.delete(e.pointerId)
   if(pointer&&!pointer.moved){
     const closest=coords.map(a=>({...a,d:Math.hypot(a.u-e.offsetX,a.v-e.offsetY)})).sort((a,b)=>a.d-b.d)[0]
     if(closest?.d<22)choose(closest.id)
   }
   if(!fingers.size)pointer=null
 }
 host.addEventListener('click',e=>{
    e.stopPropagation()
    if(e.target===layer){dismiss();return}
    const b=e.target.closest('button');if(!b)return
    if(b.dataset.choose){dismiss();choose(b.dataset.choose)}
    if(b.dataset.at)actions(b.dataset.at)
 })
 $('.aMemo input').oninput=e=>{
   const a=stats[selected.id]??={}
   a.note=e.target.value;a.time=new Date().toISOString();write()
 }
 $('.aFile').onchange=e=>{
   const file=e.target.files[0];if(!file)return
   objectUrl=URL.createObjectURL(file);e.target.value=''
   showSheet(selected.id+' · 拖动对照实拍',`<div class="aCompare"><img alt="模拟参考"><img alt="实拍图"><i></i></div><input type="range" min="0" max="100" value="50" aria-label="实拍图占比"><p>左侧是本机实拍，右侧是模型。对照仅在当前页面显示，不上传或保存照片。请保留原图。</p>`,'aBig')
   $('.aCompare img').src=$('.aPhoto img').src
   $('.aCompare img:nth-child(2)').src=objectUrl
   $('.aBig input').oninput=e=>$('.aCompare').style.setProperty('--split',e.target.value+'%')
 }
 select.onchange=()=>{
   const old=scope;scope=select.value;filter=search.value=''
   const list=getList()
   if(!list.length){scope=select.value=old;pool=getList();if(!pool.includes(selected)){scope=select.value='all';pool=points}refresh();paint();toast('这个分组还没有照片');return}
   pool=list;update(scope!=='near'&&scope!=='player'&&pool.includes(selected)?selected:pool[0])
 }
 search.oninput=()=>{
   filter=search.value.trim().toLowerCase()
   const list=getList()
   if(!list.length){$('.aFilter b').textContent='无结果';toast('找不到对应机位，请换个楼名或编号');return}
   pool=list;update(filter?pool[0]:pool.includes(selected)?selected:pool[0])
 }
 window.addEventListener('keydown',e=>{
   if(host.hidden)return
   e.stopImmediatePropagation()
   if(e.code==='Escape'){if(!layer.hidden)dismiss();else close();return}
   if(!layer.hidden||e.target.matches('input,select,textarea'))return
   if(e.code==='KeyT'&&config.close){close();return}
   if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();move(e.code==='ArrowLeft'?-1:1)}
 },true)
 window.addEventListener('resize',()=>{if(!host.hidden)paint(true)})
 function close(){
   if(!config.close)return
   dismiss();host.hidden=true;fingers.clear();pointer=null;config.close()
 }
 function open(id){
   host.hidden=false
   if(scope==='player'&&!filter){pool=getList();selected=pool[0]}
   if(id&&refs[id])choose(id)
   else if(!ready)choose(selected.id)
   else update(selected)
   ready=true
 }
 return {open,close,get active(){return !host.hidden},choose}
}

