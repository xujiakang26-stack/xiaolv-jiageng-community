import {ArrowLeft,ArrowRight,BookOpen,Camera,Settings2,Music2,VolumeX,Sunrise,Bike,RotateCw} from 'lucide'
import {pose} from '../tools/cinema/sequence.js'
const scenes=[['中门','晨光',.01,2.92],['主楼群','晴日',8.6,11.72],['月亮桥','日落',48.2,51.05],['栖霞湖','暮色',56.12,59.89]]
export function mainMenu(game,icon,logo,audible){
 const el=document.createElement('main')
 el.id='home';el.hidden=true
 document.body.insertBefore(el,document.querySelector('#panel'))
 let index=0,from=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function pick(i){
   index=(i+scenes.length)%scenes.length;from=game.time
   const [name,light]=scenes[index]
   el.querySelector('.location').textContent=name+' · '+light
   el.querySelector('.scenes small').textContent='0'+(index+1)+' / 04'
 }
 function render(t,tall){
   const [, ,begin,end]=scenes[index]
   const u=reduced.matches?.36:.5-.47*Math.cos((t-from)*.156+.47)
   const p=pose(begin+(end-begin)*u,tall)
   p.home=true
   return p
 }
 function show(){
   game.homePose=render
   game.paused=true
   el.hidden=false
   document.body.classList.add('atHome')
   el.innerHTML=`<div class="identity">${logo}<span>厦门大学嘉庚学院<small>JIAGENG　 /　CAMPUS RIDE</small></span></div>
   <aside><button data-a="sound" aria-label="音乐与环境声">${icon(audible()?Music2:VolumeX)}</button><button data-a="help" aria-label="游戏设置">${icon(Settings2)}</button></aside>
   <div class="titleBlock">
     <div class="season"><i></i>　骑上小绿，再逛一次我们的大学。</div>
     <h1><span>小绿</span><span>漫游嘉庚</span><em>贰<br>〇</em></h1>
     <nav>
      <button class="startBtn" data-a="start">${icon(Bike,25)} 开始骑行 <span class="turnHint">${icon(RotateCw,15)} 横屏优先</span>${icon(ArrowRight,22)}</button>
      <button class="sunBtn" data-a="light">${icon(Sunrise,22)} 光落嘉庚 <span>16 站漫游</span></button>
      <div class="links"><button data-a="book">${icon(BookOpen,19)}校园记忆</button><i></i><button data-a="photo">${icon(Camera,19)}摄影模式</button></div>
     </nav>
   </div>
   <div class="scenes">
    <button data-a="prevVista" aria-label="上一处风景">${icon(ArrowLeft,19)}</button><div><small></small><b class="location"></b></div>
    <button data-a="nextVista" aria-label="下一处风景">${icon(ArrowRight,19)}</button>
   </div>
   <div class="imprint">非官方校园创作　·　<a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© OpenStreetMap contributors</a></div>`
   pick(index)
 }
 function hide(){
   if(el.hidden)return
   el.hidden=true;el.replaceChildren()
   game.paused=false;game.homePose=null;document.body.classList.remove('atHome')
   game.resetCam()
 }
 return {show,hide,get active(){return !el.hidden},next:d=>pick(index+d)}
}
