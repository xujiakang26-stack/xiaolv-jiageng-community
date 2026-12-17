import {moments} from './momentScenes.js'
import {memoryReel} from './memoryReel.js'
import {Vector3} from 'three'
import {Waves,Landmark,Leaf,GraduationCap,Fish,Sunset,Volleyball,Compass,Music2,MountainSnow,Flag,Utensils,BookOpen,Building,Columns3,Atom,ChartNoAxesCombined,Feather,FlaskConical,Drama,House,Medal,Timer,Download,Check,Camera} from 'lucide'
import {stops} from './sim.js'
import {framing} from './studio.js'
import {thumb,download} from './save.js'
import pictures from '../art/places.json'
const icons=[Waves,Landmark,Leaf,GraduationCap,Fish,Sunset,Volleyball,Compass,Music2,MountainSnow,Flag,Utensils,BookOpen,Building,Columns3,Atom,ChartNoAxesCombined,Feather,FlaskConical,Drama,House,Medal,Timer]
const lines=[
 '隔着一池水，听见那边有人叫名字。','从这两座门亭之间，第一次望见红屋顶。',
 '赶课的路，今天可以慢慢骑。','窗边那一排，还留着午后的光。',
 '起风时，一整栋楼在湖里轻轻晃。','把车停一会儿，等太阳再低一点。',
 '再跑半圈，就到了晚饭时间。','在路口等一等，想想下一站去哪里。',
 '舞台安静下来，水面还亮着。','这段路的尽头，风又吹了过来。',
 '天快黑了，再走一圈吧。','下课了。今天想吃什么？','这一页，留给窗外渐暗的天。',
 '抬头看，燕尾把天空分成两半。','沿着长廊慢慢走，光一格一格地落下来。',
 '湖对岸的一排窗，接住了天光。','走过转角，风把课表翻了个面。',
 '走下这几级台阶，正好遇见傍晚。','一排排窗格里，各有各的忙碌。',
 '把排练结束后的晚风也带回去。','回去的路上，顺便聊聊明天。','把最后一球留到散场前。',
 '站在弯道上，听脚步一点点靠近。']
const filmIds=[1,0,13,14,12,15,16,17,18,19,20,21,22,5,8,4]
const colors=['#a64f38','#206855','#426587','#865638']
const date=t=>t?new Date(t).toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}):'已到访'
export {moments}
function inFrame(game,m,ratio){
 if(game.room||game.sky.phase!==m.phase||game.tour.active&&game.tour.cinema&&!game.tour.lightOverride)return false
 const {x,z}=game.sim.state
 if(Math.hypot(x-m.at[0],z-m.at[1])>(m.radius??(m.sun?19:30)))return false
 if(m.front){
   const [cx,cz,s,c]=m.front
   if((x-cx)*s+(z-cz)*c<2||(game.camera.position.x-cx)*s+(game.camera.position.z-cz)*c<2)return false
 }
 const [,,w,h]=framing(innerWidth,innerHeight,ratio)
 const cam=game.camera,pt=new Vector3()
 cam.updateMatrixWorld()
 function inside(max){
   pt.project(cam)
   return pt.z>0&&pt.z<1&&Math.abs(pt.x)*innerWidth/w<max&&Math.abs(pt.y)*innerHeight/h<max
 }
 if(m.sun){
   if(game.sky.weather!==0)return false
   pt.copy(game.scene.userData.atmosphere.sunDir.value).multiplyScalar(1000).add(cam.position)
   return inside(.67)
 }
 let top=-Infinity,bottom=Infinity,left=Infinity,right=-Infinity
 for(const xyz of m.pts){
   pt.fromArray(xyz)
   if(!inside(.95))return false
   top=Math.max(top,pt.y);bottom=Math.min(bottom,pt.y)
   left=Math.min(left,pt.x);right=Math.max(right,pt.x)
 }
 const span=(top-bottom)*innerHeight/h
 return m.front ? span>.055&&(right-left)*innerWidth/w>.15 : span>.085
}
export function journal(game,prefs,book,save,icon){
 const picture=i=>prefs.images[i]||pictures[i]
 const count=()=>Object.keys(prefs.moments).length
 function stamp(i){
   if(book.has(i))return
   prefs.times[i]=Date.now();book.add(i);save()
 }
 function remember(canvas,ratio,shot=null,mission=null){
   let i=-1,d=65
   if(shot!=null)i=filmIds[shot]
   else if(game.room)i=game.room.index
   else{
     const state=game.sim.state
     stops.forEach((p,n)=>{
       const dist=Math.hypot(state.x-p.x,state.z-p.z)
       if(dist<d&&book.has(n)){i=n;d=dist}
     })
   }
   const id=shot==null?moments.findIndex(m=>inFrame(game,m,ratio)):-1
   let msg='',image
   if(id>=0){
     const m=moments[id],first=!prefs.moments[id]
     if(first)prefs.moments[id]=Date.now()
     prefs.reel[id]=image=thumb(canvas)
     // A residence can be a photo subject without being a new stamp.
     i=m.spot<stops.length?m.spot:-1
     msg=(first?'捕捉到':'已更新')+'「'+m.name+'」'
   }else if(mission){
     const tip=game.sky.phase!==mission.phase?'点提示切换到'+mission.hint.split(' · ')[0]:
       mission.sun&&game.sky.weather!==0?'切到晴朗，再找太阳':'试试拉远镜头，让主体完整入画'
     msg='照片已生成 · '+tip
   }
   if(i>=0){
     stamp(i);prefs.images[i]=image||thumb(canvas)
   }
   if(i>=0||id>=0)save()
   return msg
 }
 function render(active){
   const tabs=`<div class="tabs"><button class="${!active?'active':''}" data-a="stamps">沿路印章　${book.size} / ${stops.length}</button><button class="${active?'active':''}" data-a="moments">特别瞬间　${count()} / ${moments.length}</button></div>`
   if(active){
     const prints=Object.keys(prefs.reel).length
     const row=(m,i)=>{
       const done=prefs.moments[i],pic=prefs.reel[i]
       const badge=pic?`<img src="${pic}" alt="" width="62" height="46" style="object-fit:cover;border:3px solid white;box-shadow:0 2px 4px #40290828;transform:rotate(-3deg);flex:none">`:`<i>${icon(done?Check:Camera,18)}</i>`
       return `<button data-moment="${i}">${badge}<div><strong>${m.name}</strong><p>${pic?m.line:m.hint}</p>${done?'<p>'+date(done)+' · 首次拍摄</p>':''}</div><span>${pic?'重拍':done?'补拍':'去取景'} ›</span></button>`
     }
     const group=(title,ids)=>`<h3>${title}</h3><section class="assignments">${ids.map(i=>row(moments[i],i)).join('')}</section>`
     return tabs+`<p class="promptCopy">选一处取景，点画面里的提示调光。重拍会更新相片，保留首次日期。</p>`
       +(prints?`<button class="primary wide" data-a="reelAlbum">${icon(Download,17)} 保存特别瞬间 · ${prints} 张</button>`:'')
       +group('回宿舍的路',[5,6,7])+group('从清晨到夜晚',[0,3,1,2,4])
   }
   return tabs+`<div class="sheets">${stops.map((p,i)=>{
     const done=book.has(i),src=picture(i)
     return `<button data-point="${i}" class="${done?'visited':''}" style="--seal:${colors[i%4]}"><div>${src?`<img src="${src}" alt="">`:''}<i>${icon(icons[i],20)}</i>${prefs.images[i]?'<small>我的照片</small>':''}</div><b>${p.name}</b><span>${done?date(prefs.times[i]):'在地图上找我'}</span></button>`
   }).join('')}</div><footer><p>点击地点查看寄语与地图<br>${book.size===stops.length?'你已经走遍了这本纪念册。':'到访自动盖章，拍照可替换图页。'}</p><button class="primary" data-a="album">${icon(Download,17)} 保存纪念册</button></footer>`
 }
 async function album(){
   const c=document.createElement('canvas'),w=c.width=1576,h=c.height=2980,g=c.getContext('2d')
   g.fillStyle='#fbf7e9';g.fillRect(0,0,w,h)
   g.fillStyle='#17483c';g.font='bold 84px serif';g.fillText('小绿漫游嘉庚',72,148)
   g.font='32px sans-serif';g.fillText('厦门大学嘉庚学院　 /　 我的校园记忆',76,212)
   g.textAlign='right';g.fillText('沿路印章　'+book.size+' / '+stops.length+'　 ·　特别瞬间　'+count()+' / '+moments.length,1500,208)
   g.textAlign='left'
   for(let i=0;i<stops.length;i++){
      const x=76+(i%3)*484,y=284+Math.floor(i/3)*323
      g.save()
      const src=picture(i)
      if(src){const im=new Image();im.src=src
        try{await im.decode();if(!book.has(i))g.globalAlpha=.23
        const crop=im.width*210/448;g.drawImage(im,0,(im.height-crop)/2,im.width,crop,x,y,448,210)}catch{}
      }
      g.restore()
      g.font='bold 30px serif';g.fillStyle='#184736';g.fillText(stops[i].name,x,y+251)
      g.font='23px sans-serif';g.fillStyle='#6b776a';g.fillText(lines[i],x,y+288,448)
      if(book.has(i)){
        g.save();g.translate(x+386,y+196);g.rotate(-.14);g.strokeStyle=g.fillStyle=colors[i%4];g.lineWidth=4
        g.beginPath();g.arc(0,0,51,0,Math.PI*2);g.fill();g.fillStyle=g.strokeStyle='#fff8e9';g.lineWidth=2;g.beginPath();g.arc(0,0,46,0,Math.PI*2);g.stroke()
        g.textAlign='center';g.font='bold 31px serif';g.fillText(String(i+1).padStart(2,'0'),0,0)
        g.font='15px sans-serif';g.fillText(date(prefs.times[i]).slice(-5),0,25);g.restore()
      }
   }
   g.font='bold 33px serif';g.fillStyle='#c65941';g.fillText('你还记得这里吗？',1100,2665)
   g.font='22px sans-serif';g.fillStyle='#315546';g.fillText('JIAGENG    /    '+date(Date.now())+'　　  非官方校园创作   ·   © OpenStreetMap contributors    www.openstreetmap.org/copyright',77,2930)
   download('嘉庚校园记忆_'+Date.now()+'.jpg',c.toDataURL('image/jpeg',.95))
 }
 return {stamp,remember,render,album,reelAlbum:()=>memoryReel(prefs),lines,filmIds,picture}
}
