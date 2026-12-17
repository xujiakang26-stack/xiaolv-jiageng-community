import * as T from 'three'
export const styles=['原色','暖调','青灰','黑白']
export const times=['晴日','日落','蓝调','清晨','午后','夜晚']
export const climate=['晴朗','多云','薄雾']
export const order=[3,0,4,1,2,5]
export function range(key,title,value,min,max,step=1,unit=''){
 return `<label class="slider">${title}<input type="range" data-slider="${key}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${title}"><output>${value}${unit}</output></label>`
}
export function daylight(game){
 const s=game.sky
 return `<div class="skyPicker">${order.map(i=>`<button data-time="${i}" class="${i===s.phase?'active':''}">${times[i]}</button>`).join('')}</div>
 <div class="skyPicker">${climate.map((v,i)=>`<button data-cloud="${i}" class="${i===s.weather?'active':''}">${v}</button>`).join('')}<button data-a="cycle" class="${s.auto?'active':''}">${s.auto?'时间流逝中':'固定时间'}</button></div>`
}
export function controls(game,mission){
 const p=game.cameraKit
 return `<section id="cameraKit">
   <div><strong>取景参数</strong><button data-a="zero">重置</button><button data-a="clean">净屏</button><button data-a="adjust">收起</button></div>
   ${mission?'<p>'+mission.hint+'</p>':''}
   ${game.room?'':daylight(game)}
   ${range('focal','焦距',p.focal,14,100,1,' mm')}
   ${range('rise','机位',p.rise,-1,game.room?1:5,.1,' m')}
   ${range('ev','曝光',p.ev,-1.5,1.5,.1,' EV')}
   ${range('blur','虚化',p.blur,0,10)}
   ${range('focus','对焦',p.focus,1,100,1,' m')}
   <div class="skyPicker">${styles.map((v,i)=>`<button data-grade="${i}" class="${i===p.grade?'active':''}">${v}</button>`).join('')}</div>
   </section>`
}
// Camera effects are opt-in. Outside this mode there is no depth prepass or extra framebuffer.
export function cameraKit(renderer){
 let target
 const v=new T.Vector2()
 const u={colorMap:{value:null},zMap:{value:null},size:{value:v},focus:{value:0},near:{value:0},far:{value:0},amount:{value:0},exposure:{value:1},grade:{value:0}}
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 tex;
 uniform sampler2D colorMap,zMap;
 uniform float focus,near,far,amount,exposure;
 uniform int grade;
 uniform vec2 size;
 float distanceAt(vec2 uv){
   float z=texture2D(zMap,uv).r;
   return near*far/(far-z*(far-near));
 }
 void main(){
   float d=distanceAt(tex);
   float r=amount*clamp(abs(1.-focus/d),0.,1.);
   vec3 c=texture2D(colorMap,tex).rgb;
   if(r>.25){
     float weight=1.;
     vec2 rot=vec2(1.,0.);
     for(int i=0;i<20;i++){
       rot=mat2(-.73737,.67549,-.67549,-.73737)*rot;
       vec2 pos=tex+rot*r*sqrt((float(i)+.5)/20.)/size;
       float sampleZ=distanceAt(pos);
       float w=smoothstep(.34,.96,sampleZ/min(d,focus));
       c+=texture2D(colorMap,pos).rgb*w;
       weight+=w;
     }
     c/=weight;
   }
   c*=exposure;
   float l=dot(c,vec3(.2126,.7152,.0722));
   if(grade==1)c=mix(c,vec3(l),.11)*vec3(1.1,.99,.84)+vec3(.015,.009,.006);
   if(grade==2)c=mix(c,vec3(l),.26)*vec3(.88,1.,1.06)+vec3(.005,.013,.018);
   if(grade==3)c=vec3(pow(l,1.09));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 let warmed=false
 const kit={warm(){
     if(warmed)return
     warmed=true
     renderer.compileAsync(screen,ortho).catch(()=>{warmed=false})
   },reset(){Object.assign(this,{focal:23,rise:0,ev:0,blur:0,focus:6,grade:0})},
  dispose(){if(target){target.dispose();target=null;u.colorMap.value=u.zMap.value=null}},
  render(scene,camera){
   if(!this.blur&&!this.grade&&!this.ev){renderer.render(scene,camera);return}
   renderer.getDrawingBufferSize(v)
   if(!target||target.width!==v.x||target.height!==v.y){
      this.dispose()
      target=new T.WebGLRenderTarget(v.x,v.y,{depthTexture:new T.DepthTexture(v.x,v.y,T.UnsignedIntType),colorSpace:T.SRGBColorSpace})
   }
   u.near.value=camera.near;u.far.value=camera.far;u.focus.value=this.focus;u.amount.value=this.blur*Math.min(v.x,v.y)/725;u.grade.value=this.grade;u.exposure.value=2**this.ev
   u.colorMap.value=target.texture;u.zMap.value=target.depthTexture
   scene.userData.photoPass=target
   try{renderer.setRenderTarget(target);renderer.render(scene,camera)}finally{scene.userData.photoPass=null;renderer.setRenderTarget(null)}
   renderer.render(screen,ortho)
  }}
 kit.reset();return kit
}
