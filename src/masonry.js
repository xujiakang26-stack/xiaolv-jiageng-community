// Metric finishes for the Jiageng buildings. All maps are generated locally.
// The long edges of each face determine projection, even on a rotated wing.
import * as T from 'three'
import {makeCanvas, rng} from './geometry.js'

function finishMap(seed,draw,grit){
 const rand=rng(seed)
 const tex=makeCanvas(512,512,(g,w,h)=>{
   draw(g,rand)
   const image=g.getImageData(0,0,w,h)
   const bytes=image.data
   for(let i=0;i<bytes.length;i+=4){
     const s=(rand()-.5)*grit
     bytes[i]+=s;bytes[i+1]+=s;bytes[i+2]+=s
   }
   g.putImageData(image,0,0)
 })
 tex.anisotropy=8
 return tex
}
function masonry(red){
 return finishMap(red?113:762,(g,r)=>{
   g.fillStyle=red?'#ffdbc6':'#978d84';g.fillRect(0,0,512,512)
   const w=red?64:128,h=red?20.48:64,p=red?1.9:1.4
   for(let j=0;j<(red?25:8);j++)for(let i=-1;i<512/w;i++){
     const x=i*w+(j%2)*w/2,y=j*h
     const t=Math.floor(227+r()*28)
     g.fillStyle=red?'rgb('+t+','+(t-8)+','+(t-11)+')':'rgb('+t+','+t+','+(t+2)+')'
     g.fillRect(x,y,w-p,h-p)
     g.fillStyle='#fff9e999';g.fillRect(x,y,w-p,1.6);g.fillRect(x,y,1,h-p)
     g.fillStyle='#51494533';g.fillRect(x,y+h-2.6,w-p,1.5)
   }
   if(!red)for(let i=0;i<13000;i++){
     g.fillStyle=i%2?'#87736755':'#fff8'
     g.fillRect(512*r(),512*r(),1.45,1.38)
   }
 },red?21:19)
}
function tiles(){
 return finishMap(126,(g,r)=>{
   g.fillStyle='#ddb19d';g.fillRect(0,0,512,512)
   for(let i=0;i<16;i++){
     const x=i*32
     const grad=g.createLinearGradient(x,0,x+32,0)
     for(const [p,c] of [[0,'#68564b'],[.07,'#9f867e'],[.18,'#fff'],[.28,'#fee7d3'],[.4,'#ab8775'],[.48,'#ecd0c4'],[.84,'#fff2ea'],[1,'#a88b7b']])grad.addColorStop(p,c)
     g.fillStyle=grad;g.fillRect(x,0,32,512)
     for(let j=0;j<16;j++){
       const y=j*32
       g.fillStyle='rgba(91,58,54,'+(.05*r())+')';g.fillRect(x,y,32,32)
       g.fillStyle='#59443999';g.fillRect(x,y,32,2)
       g.fillStyle='#ffffdc89';g.fillRect(x,y+2,32,1.6)
     }
   }
 },13)
}
function reflection(){
 return finishMap(811,(g,r)=>{
   const grad=g.createLinearGradient(0,0,0,512)
   grad.addColorStop(0,'#5685b6');grad.addColorStop(.31,'#98b4c8')
   grad.addColorStop(.51,'#d5e2de');grad.addColorStop(.54,'#63766b')
   grad.addColorStop(.625,'#b2a388');grad.addColorStop(1,'#777e85')
   g.fillStyle=grad;g.fillRect(0,0,512,512)
   // Skyline in the glazing. Repeated with a phase offset between wings.
   for(let i=0;i<8;i++){
     const x=64*i,top=160+75*r()
     g.fillStyle=i%2?'#6d7d78':'#9faca6';g.fillRect(x,top,61,278-top)
     g.fillStyle='#884b39';g.fillRect(x,top-3,61,5)
     for(let j=0;j<6;j++)for(let k=top+10;k<270;k+=14){
       g.fillStyle=r()>.2?'#3b535a':'#777e67';g.fillRect(x+j*10+1,k,7,9)
     }
   }
   for(let i=0;i<16;i++){
     const x=r()*512,y=170+r()*80
     g.fillStyle='#374d47';g.fillRect(x,y,3,300-y)
     for(let j=0;j<145;j++){
       const a=r()*Math.PI*2,rad=r()*38
       g.fillStyle=['#1e4036de','#3e5142dc','#769161c0','#506455da'][j%4]
       for(const side of [0,-512,512]){
         g.beginPath();g.arc(x+Math.sin(a)*rad+side,y+Math.cos(a)*rad*.77,1+r()*6,0,Math.PI*2);g.fill()
       }
     }
   }
   g.fillStyle='#f9ffff35'
   for(let i=0;i<9;i++)g.fillRect((i+.5)*512/9,296,35,1)
 },4)
}
export function campusMaterial(){
 const base=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 if(typeof document==='undefined')return base
 const finishes={granite:masonry(false),brick:masonry(true),pantiles:tiles(),glazing:reflection()}
 base.onBeforeCompile=shader=>{
   for(const name in finishes)shader.uniforms[name]={value:finishes[name]}
   shader.vertexShader='attribute vec3 finish; varying vec3 faceInfo, site;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n faceInfo=finish; site=position;')
   shader.fragmentShader='varying vec3 faceInfo,site; uniform sampler2D granite,brick,pantiles,glazing;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    if(faceInfo.z>.5){
      vec2 p=faceInfo.xy;
      if(faceInfo.z<1.5){
        diffuseColor.rgb*=texture2D(granite,p/3.2).rgb*1.08;
        diffuseColor.rgb*=.79+.21*smoothstep(0.,.9,p.y);
      } else if(faceInfo.z<2.5){
        diffuseColor.rgb*=texture2D(brick,p/2.08).rgb*1.09;
      } else if(faceInfo.z<3.5){
        diffuseColor.rgb*=texture2D(pantiles,p/4.4).rgb*vec3(1.36,1.44,1.57);
      } else if(faceInfo.z<4.5){
        vec3 sight=normalize(vViewPosition),n=normalize(vNormal);
        vec3 ray=inverseTransformDirection(reflect(-sight,n),viewMatrix);
        float rotation=atan(ray.z,ray.x)*.159155;
        vec2 uv=vec2(rotation*3.+.007*(site.x+site.z),
          clamp(.506+ray.y*.61+.0029*site.y,.013,.982));
        vec3 sky=texture2D(glazing,uv).rgb;
        float oblique=pow(max(0.,1.-abs(dot(n,sight))),2.);
        diffuseColor.rgb=mix(diffuseColor.rgb*.62,sky*vec3(.72,.87,.95),.38+.47*oblique);
      } else if(faceInfo.z<5.5){
        diffuseColor.rgb*=mix(vec3(1.),texture2D(granite,p/4.1).rgb*1.10,.38);
        diffuseColor.rgb*=.88+.12*smoothstep(0.,.42,mod(p.y-.82,3.84));
      } else if(faceInfo.z<6.5){
        diffuseColor.rgb*=texture2D(granite,p/4.6).rgb*1.12;
      } else {
        // Split-face granite. A finer aggregate scale on the fluted drums
        // avoids meter-high brick courses wrapping around a cylinder.
        vec3 grain=texture2D(granite,p/1.56).rgb;
        diffuseColor.rgb*=.73+grain*.304;
      }
    }
    // Architectural occlusion remains visible outside the moving shadow camera.
    float x=abs(site.x), y=site.y, z=site.z;
    float shade=1.;
    if(x<36.2 && z>55. && z<70.){
      if(y<10.56 && x<20.84){
        shade*=mix(.51,1.,smoothstep(65.27,67.9,z));
        shade*=1.-.32*smoothstep(8.43,10.62,y);
      }
      if(x<26.5 && y>31. && y<36.){
        shade*=1.-.53*smoothstep(31.3,36.,y);
      }
      if(x<20. && y>42.5 && y<46.)shade*=1.-.28*smoothstep(42.5,46.,y);
      if(y>11.4 && y<35.4 && x>6. && x<12.85){
        float q=mod(y-7.96,4.07);
        shade*=.76+.24*smoothstep(0.,.66,4.07-q);
      }
      if(x<5.8 && y>11.3 && y<42.)shade*=.63+.37*smoothstep(61.4,63.85,z);
    }
    if(z>248. && z<270. && x<27.){
      float eave=smoothstep(8.7,12.2,y)*(1.-smoothstep(12.1,13.1,y));
      float sill=smoothstep(2.3,3.9,y)*(1.-smoothstep(4.1,4.46,y));
      shade*=1.-.31*eave-.21*sill;
    }
    if(y<9. && ((x>36. && x<67. && abs(z-62.)<3.)||(x>109. && x<141. && abs(z-65.)<3.))){
      float side=abs(z-(x<67.?62.:65.));
      if(y<4.62){
        shade*=.64+.36*smoothstep(1.5,2.93,side);
        shade*=1.-.31*smoothstep(3.36,4.6,y);
        float pitch=x<67.?5.:5.125;
        float bay=abs(mod(x-(x<67.?23.:100.)+pitch*.5,pitch)-pitch*.5);
        shade*=.73+.27*smoothstep(.73,1.51,bay+abs(side-2.38));
      }else{
        shade*=1.-.24*smoothstep(7.3,8.91,y);
        shade*=.83+.17*smoothstep(0.,.67,abs(y-4.8));
      }
    }
    if(y>20.4 && z< -25.5 && z> -31.5 && x<32.){
      shade*=1.-.35*smoothstep(20.4,24.06,y)*(1.-smoothstep(24.1,24.71,y));
    }
    if(y<.9)shade*=.78+.22*smoothstep(0.,.9,y);
    diffuseColor.rgb*=vec3(shade,shade,mix(shade,1.,.09));
   `)
 }
 return base
}

// A repeated four-bay strip mapped to secondary buildings. Different blinds,
// deep returns, metal mullions, fixed transoms and softened window reflections.
export function facadeMap(){
 const tex=makeCanvas(1024,256,(g)=>{
   for(let i=0;i<4;i++){
     g.save();g.translate(256*i,0)
     const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
     fill('#e9dece',0,0,256,256)
     for(let n=0;n<12;n++){
       fill('#796f521a',0,n*22,256,1.24)
       fill('#86796112',(n%2)*60+32,n*22,1,22)
     }
     fill('#b8ac9c',0,0,256,17)
     fill('#fffff8',0,9,256,10)
     const shade=g.createLinearGradient(0,21,0,64)
     shade.addColorStop(0,'#4c403b50');shade.addColorStop(1,'#5e4f3810')
     fill(shade,0,19,256,45)
     fill('#fffff9',31,51,193,167);fill('#816d60',34,54,187,160)
     const glass=g.createLinearGradient(0,54,0,211)
     glass.addColorStop(0,'#172c3a');glass.addColorStop(.15,'#567282')
     glass.addColorStop(.69,'#809b9e');glass.addColorStop(.78,'#546f71');glass.addColorStop(1,'#2d4f5a')
     fill(glass,41,61,172,145)
     for(let k=0;k<3;k++){
       if((k*3+i)%4===2){
         fill('#c7c6b3bc',42+k*57,61,55,76)
         for(let j=0;j<12;j++)fill('#34413549',42+k*57,65+j*6,55,1.5)
       }
       fill('#d1dcde',41+k*57,61,4.6,146);fill('#364e55',46+k*57,61,2,146)
     }
     fill('#e0eaec',41,99,172,4.4);fill('#394e5e',41,103,172,3)
     fill('#ecdccb',27,209,201,8);fill('#b4a598',26,217,205,5)
     fill('#554b4336',30,222,201,5)
     g.restore()
   }
 })
 tex.repeat.set(.25,1);tex.anisotropy=8
 return tex
}
// Reused on both elevations of secondary campus buildings.
export function entranceMap(){
 return makeCanvas(512,384,(g)=>{
   const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
   const vertical=(x,y,w,h,colors)=>{
     const grad=g.createLinearGradient(0,y,0,y+h)
     colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col))
     fill(grad,x,y,w,h)
   }
   fill('#273946',0,0,512,384)
   vertical(9,7,494,69,['#23414c','#759ca5'])
   vertical(9,86,494,288,['#274e58','#4b7479','#708c89','#38565b','#2f4a50'])
   for(let i=0;i<4;i++){
     fill('#e5efebbb',9+124*i,7,4,366)
     fill('#303936',13+124*i,7,2,366)
     fill('#1c454970',15+124*i,166,115,6)
     if(i%3===0)fill('#29394752',13+124*i,86,116,296)
     fill('#aac6ca',13+124*i,256,116,9)
     fill('#769596',13+124*i,347,116,30)
   }
   fill('#b2cbd0',3,76,506,8)
   for(let x of [240,271]){
      fill('#102b36',x,202,8,83)
      fill('#e2dfcf',x,201,5,83)
      fill('#899e9a',x,199,8,8)
      fill('#899e9a',x,279,8,8)
   }
   fill('#425552',3,373,506,9)
 })
}

export function secondaryRoof(){
 const map=tiles()
 return new T.MeshLambertMaterial({side:T.DoubleSide,map,color:new T.Color(1.34,1.44,1.52)})
}
