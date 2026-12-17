import * as T from 'three'

// Real-time version of tools/cinema/post.js. Draw to the canvas first so the
// lake still receives its planar reflection and the scene keeps native MSAA.
// The only extra storage is one RGBA8 copy, sampled in a single screen pass.
export function filmLook(renderer){
 const size=new T.Vector2(),viewport=new T.Vector4()
 const u={frame:{value:null},span:{value:new T.Vector2()},gain:{value:1},bloom:{value:0},time:{value:0}}
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const mat=new T.ShaderMaterial({
   uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:`varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    varying vec2 at;
    uniform sampler2D frame;
    uniform vec2 span;
    uniform float gain,bloom,time;
    vec3 bright(vec2 offset){
      // Four bilinear taps approximate lens diffusion on the resolved image.
      vec3 c=texture2D(frame,at+offset).rgb;
      c*=c;
      return c*smoothstep(.50,1.04,dot(c,vec3(.25,.60,.15)));
    }
    void main(){
      vec3 raw=sRGBTransferEOTF(texture2D(frame,at)).rgb;
      vec2 a=span*vec2(.87,.5),b=span*vec2(-.5,.87);
      vec3 halo=.25*(bright(a)+bright(-a)+bright(b)+bright(-b));
      float v=dot(at-.5,at-.5);
      vec3 c=(raw+halo*bloom)*gain*(1.025-.59*v);
      c=pow(c,vec3(1.075));
      vec3 high=max(c-.54,vec3(0.));
      c=min(c,vec3(.54))+.48*high/(high+.48);
      float l=dot(c,vec3(.23,.67,.10));
      c=mix(vec3(l),c,1.066)+vec3(.003,.007,.012)*(1.-smoothstep(.01,.19,l));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*30.)*.253,vec2(.06711056,.00583715))));
      gl_FragColor.rgb+=(noise-.5)*.008;
    }`
 })
 const plate=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 plate.frustumCulled=false
 screen.add(plate)
 function render(scene,camera,{mode,t}){
   renderer.render(scene,camera)
   if(renderer.getRenderTarget()||renderer.getScissorTest()||renderer.xr.isPresenting||renderer.outputColorSpace!==T.SRGBColorSpace)return
   const {x:w,y:h}=renderer.getDrawingBufferSize(size)
   renderer.getCurrentViewport(viewport)
   if(!w||!h||viewport.x||viewport.y||Math.abs(viewport.z-w)>1||Math.abs(viewport.w-h)>1)return
   let frame=u.frame.value
   if(!frame||frame.image.width!==w||frame.image.height!==h){
     frame?.dispose()
     frame=u.frame.value=new T.FramebufferTexture(w,h)
     frame.minFilter=frame.magFilter=T.LinearFilter
   }
   renderer.copyFramebufferToTexture(frame)
   const radius=(mode===5?5:3.5)*Math.min(2,h/1080)
   u.span.value.set(radius/w,radius/h)
   u.time.value=t
   u.gain.value=mode<0?.97:mode===5?1.11:1.02
   u.bloom.value=mode>=4?.15:.08
   // Leave scene depth intact and count the extra draw in the game's stats.
   const clear=renderer.autoClear,reset=renderer.info.autoReset
   try{
     renderer.autoClear=renderer.info.autoReset=false
     renderer.render(screen,ortho)
   }finally{
     renderer.autoClear=clear
     renderer.info.autoReset=reset
   }
 }
 render.dispose=()=>{
   u.frame.value?.dispose()
   u.frame.value=null
   mat.dispose()
   plate.geometry.dispose()
 }
 return render
}
