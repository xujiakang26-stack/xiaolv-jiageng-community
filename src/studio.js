// Capture only a rendered game frame and the game's audio mix. No device inputs.
export const formats=[['原幅',0],['9:16',9/16],['1:1',1],['16:9',16/9]]
export function framing(w,h,ratio){
 const a=ratio||w/h
 const width=2*Math.floor(Math.min(w,h*a)/2),height=2*Math.floor(Math.min(h,w/a)/2)
 return [(w-width)/2,(h-height)/2,width,height]
}
export function studio(game,audio,show,onFinish){
 const source=game.renderer.domElement
 let rec,frame,stream,tap,parts=[],last,started,timeout,finishing=false
 let ratio=0,lastCopy=-1
 const guide=document.createElement('div')
 guide.id='filmGuide';source.after(guide)
 function resizeGuide(){
   if(!frame)return
   const [x,y,w,h]=framing(innerWidth,innerHeight,frame.width/frame.height)
   Object.assign(guide.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
 window.addEventListener('resize',resizeGuide)
 function release(){
   clearTimeout(timeout)
   tap?.dispose();stream?.getTracks().forEach(t=>t.stop())
   tap=stream=rec=frame=null;parts=[];finishing=false
   document.body.classList.remove('recording');game.hidePerson=false
 }
 function frameCopy(){
   const [x,y,w,h]=framing(source.width,source.height,frame.width/frame.height)
   frame.getContext('2d',{alpha:false}).drawImage(source,x,y,w,h,0,0,frame.width,frame.height)
 }
 function finish(failed){
   if(!rec)return
   if(!failed&&parts.length){
     const mime=rec.mimeType||parts[0].type||'video/webm'
     const blob=new Blob(parts,{type:mime})
     if(last)URL.revokeObjectURL(last.url)
     last={url:URL.createObjectURL(blob),name:'小绿漫游嘉庚_'+Date.now()+(mime.includes('mp4')?'.mp4':'.webm'),size:(blob.size/1048576).toFixed(1)}
     release();onFinish()
   }else{release();show('这段录像未能保存，请换用新版 Chrome 重试')}
 }
 function stop(){
   if(!rec||finishing)return
   finishing=true
   if(rec.state!=='inactive')rec.stop()
 }
 function start(){
   if(rec)return false
   if(!window.MediaRecorder||!source.captureStream){
     show('此浏览器不支持游戏录制，请用新版 Chrome 或 Safari 打开',3300);return false
   }
   try{
     const mimeType=['video/webm;codecs=vp9,opus','video/mp4;codecs=avc1.42E028,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(s=>MediaRecorder.isTypeSupported(s))
     const [,,w,h]=framing(source.width,source.height,ratio)
     frame=document.createElement('canvas')
     const fit=Math.min(1,1920/Math.max(w,h),Math.sqrt(2073600/(w*h)))
     frame.width=Math.max(2,Math.round(w*fit*.5)*2);frame.height=Math.max(2,Math.round(h*fit*.5)*2)
     stream=frame.captureStream(30);tap=audio.capture()
     if(tap)stream=new MediaStream([...stream.getVideoTracks(),tap.track])
     rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:7400000,audioBitsPerSecond:128000})
     rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
     const current=rec
     rec.onstop=()=>{if(rec===current)finish(false)};rec.onerror=()=>{if(rec===current)finish(true)}
     lastCopy=-1;rec.start(1000);started=performance.now()
     resizeGuide();document.body.classList.add('recording')
     timeout=setTimeout(stop,180000)
     return true
   }catch(e){
     release();show('浏览器无法开始录制，请用新版 Chrome 打开',3000);return false
   }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {get active(){return !!rec},get last(){return last},start,stop,
   setRatio(r){ratio=r},
   tick(){
     if(!rec||finishing)return
     const elapsed=(performance.now()-started)/1000
     const sample=Math.floor(elapsed*30)
     if(lastCopy===sample)return
     lastCopy=sample
     frameCopy()
     const s=Math.floor(elapsed)
     const timer=document.querySelector('#timer'),t=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
     if(timer.textContent!==t)timer.textContent=t
   }}
}
