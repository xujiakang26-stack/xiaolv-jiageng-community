import {Bike,Footprints,DoorOpen,VolumeX,Music2,Bell,View,Sun,Settings2,BookOpen,Route,Video,Shirt,Sunrise,Gauge,MapPin,LibraryBig,Presentation} from 'lucide'

// An empty slot on either side of the rider stays available for look gestures.
// This sheet reuses the same actions as keyboard and desktop controls.
export function pocket(icon,closeBtn,{game,book,playing}){
 const s=game.sim.state
 function action(id,glyph,label,extra=''){
   return `<button ${typeof id==='number'?'data-room="'+id+'"':'data-a="'+id+'"'} ${extra}>${icon(glyph,21)}<span>${label}</span></button>`
 }
 const route=game.tour.active
 const room=game.room
 const go=room?['exit',DoorOpen,'离开室内']:s.walking?['walk',Bike,'骑上小绿']:['walk',Footprints,'下车走走']
 const tools=[
   ['view',View,'切视角'],['closet',Shirt,'换装'],['video',Video,'录像'],['book',BookOpen,'校园记忆'],
   ...(!room?[['weather',Sun,'换光线']]:[]),
   ['sound',playing?Music2:VolumeX,playing?'关声音':'开声音'],['help',Settings2,'设置'],['map',MapPin,'地图']
 ]
 const choices=(!room&&!route)?`<div class="trips">${action('light',Sunrise,'光落嘉庚 <small>16 站</small>')}${action('journey',Route,'骑到湖边去 <small>7 站</small>')}</div>
 <div class="doorways">${action(12,LibraryBig,'图书馆')}${action(3,Presentation,'公一教室')}</div>`:
 route?`<div class="trips single">${action('journey',Route,'查看当前漫游 · 暂停与接管')}</div>`:''
 return `<header><div><h2>随行背包</h2><p>${room?.name||game.sim.location()} · ${(s.odo/1000).toFixed(2)} km · ${book.size} 枚印章</p></div>${closeBtn}</header>
 <div class="travelKeys">${action(...go)}${s.walking?'':action('cruise',Gauge,s.cruise?'取消巡航':'巡航')+action('bell',Bell,'车铃')}</div>
 <div class="pocketGrid">${tools.map(t=>action(...t)).join('')}</div>${choices}
 ${__DEV__?action('atlas',MapPin,'外拍机位'):''}
 <p class="pocketHint">${s.walking?'轻推摇杆慢走，推到底跑步 · 右手环视':'油门上滑加速 · 刹停再按倒车 · 双击骑手按铃'}</p>`
}
