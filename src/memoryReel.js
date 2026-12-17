import {download} from './save.js'
import {moments} from './momentScenes.js'

// Print only photographs the player actually made. Older saves without a
// challenge thumbnail keep their earned date and can add a print on a revisit.
export async function memoryReel(prefs){
 const ids=moments.map((m,i)=>i).filter(i=>prefs.reel[i])
 if(!ids.length)return
 const c=document.createElement('canvas'),w=c.width=936,h=c.height=300+Math.ceil(ids.length/2)*394,g=c.getContext('2d')
 function label(s,x,y,font,col,max=w-96){
   g.font=font;g.fillStyle=col;g.fillText(s,x,y,max)
 }
 const ink='#173f35',red='#ad4f38',olive='#647968'
 g.fillStyle='#f1ebde';g.fillRect(0,0,w,h)
 label('嘉庚  /  特别瞬间',48,86,'bold 51px serif',ink)
 label('小绿漫游嘉庚    ·    厦门大学嘉庚学院',50,139,'24px sans-serif',olive)
 g.textAlign='right'
 label(String(ids.length).padStart(2,'0')+' / '+String(moments.length).padStart(2,'0'),w-48,90,'bold 36px monospace',red)
 g.textAlign='left'
 for(const [n,i] of ids.entries()){
   const m=moments[i],x=46+n%2*432,y=184+Math.floor(n/2)*394
   g.save();g.translate(x,y);g.rotate((n%2?1:-1)*.011)
   g.fillStyle='#dcd3bd';g.fillRect(1,5,410,366)
   g.fillStyle='#fffdf6';g.fillRect(0,0,410,366)
   const im=new Image();im.src=prefs.reel[i]
   try{await im.decode();g.drawImage(im,16,16,378,248)}catch{label('照片无法显示',24,152,'21px sans-serif',olive)}
   label(String(i+1).padStart(2,'0'),18,305,'bold 24px monospace',red)
   label(m.name,66,305,'bold 26px serif',ink,310)
   label(m.line,17,342,'20px sans-serif',olive,370)
   g.restore()
 }
 label('非官方校园创作    ·    © OpenStreetMap contributors    www.openstreetmap.org/copyright',48,h-46,'18px sans-serif',olive)
 download('特别瞬间_'+Date.now()+'.jpg',c.toDataURL('image/jpeg',.94))
}
