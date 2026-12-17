import * as T from 'three'
import {batch,makeCanvas,contains,rng} from './geometry.js'

// The college's teaching facilities guide describes 95 places at curved tables.
// Dimensions, seating groups, finishes and the lesson are an interpretation.
export function createClassroom(){
 const scene=new T.Scene(),{box,stick,ball,done}=batch(scene)
 const blocks=[],random=rng(208),lightPanel=new T.MeshBasicMaterial()
 const solid=(x,z,w,d,angle=0)=>blocks.push({x,z,w,d,angle})
 const veneer=0xd3a270,navy=0x294751,al=0x8b9994
 scene.background=new T.Color(0xc4ecff)
 const sun=new T.DirectionalLight(0xffebc8,2.72)
 sun.position.set(-16,7,5);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:10,bottom:-10,far:44})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(1536);sun.shadow.bias=-.00015;sun.shadow.normalBias=.018
 scene.add(sun,new T.HemisphereLight(0xfffbec,0xeacfaf,1.85))
 const floor=makeCanvas(512,512,g=>{
   g.fillStyle='#c8c0ad';g.fillRect(0,0,512,512)
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     g.fillStyle=i%2===j%2?'#ebe4d7':'#e8dfce';g.fillRect(i*128,j*128,127,127)
   }
   for(let i=0;i<10000;i++){
     g.fillStyle=random()>.42?'#fff7':'#887f6433';g.fillRect(random()*512,random()*512,1.6,1.6)
   }
 })
 floor.repeat.set(6,5)
 const tile=new T.Mesh(new T.PlaneGeometry(17,15.4),new T.MeshLambertMaterial({map:floor}))
 tile.rotation.x=-Math.PI/2;tile.receiveShadow=true;scene.add(tile)
 box(0,4.68,0,17,.14,15.4,0xf4ebd7)
 for(const dir of [-1,1]){
   box(0,2.33,dir*7.65,17,4.66,.18,0xfff6e3)
   box(0,.53,dir*7.53,17,1.05,.12,veneer)
   box(dir*8.4,.48,0,.2,.96,15.3,0xd5b386)
   box(dir*8.4,4.15,0,.2,1.01,15.3,0xffeed5)
 }
 box(8.4,2.32,0,.18,3.15,15.35,0xfff2d9)
 box(-8.16,.98,0,.56,.08,15.2,0xf7f0de)
 for(let j=-4;j<=4;j++){
   const z=1.86*j
   box(-8.29,2.35,z,.16,2.77,.087,navy)
   box(-8.3,3.18,z,.15,.058,1.87,navy)
   if(j%2===0){
     box(-8.18,2.31,z,.44,2.8,.4,0xefdfc7)
     for(let i=0;i<6;i++)box(-7.94+.09*Math.sin(i*3),2.46,z-.29+i*.11,.14,3.73,.118,i%2?0x537e78:0x7dada0)
   }
 }
 box(-27,-.9,0,37,1.6,74,0x88aa77)
 for(let j=0;j<65;j++){
    const z=random()*41-20,x=-12-random()*8,y=random()*3
    stick(x,.8,z,.14,4,.14,0x66603f)
    ball(x,y+1,z,1.8,1.6,2,[0xa2c851,0x67a44d,0xc2d469][j%3],0,undefined,false)
 }
 for(const x of [-6,-2,2,6])for(const z of [-5,-1.7,1.7,5]){
    box(x,4.48,z,2.85,.14,.55,0xbdbeb2)
    box(x,4.39,z,2.75,.03,.49,0xffffee,0,lightPanel,false)
 }
 // Inner aisle and clear side aisles. Each desk tangent follows the lecture arc.
 for(let row=0;row<5;row++)for(let j=0;j<19;j++){
   const x=(j-9)*.631+(j<9?-1.11:.73),z=-1.62+1.39*row-.038*x*x
   const a=Math.atan(.076*x),c=Math.cos(a),s=Math.sin(a)
   const part=(h,f,w,t,d,col,shift=0)=>box(x+s*f+c*shift,h,z+c*f-s*shift,w,t,d,col,a)
   part(.793,0,.633/c,.061,.47,veneer)
   part(.55,-.197,.63/c,.44,.038,0xb8845f)
   for(const gap of [-.21,.21]){
     part(.39,0,.036,.78,.048,al,gap);part(.235,.46,.026,.47,.14,navy,gap)
     part(.027,.35,.053,.054,.99,navy,gap)
   }
   part(.445,.51,.495,.082,.41,0x2f6870)
   part(.68,.699,.493,.425,.068,navy);part(.686,.734,.43,.28,.037,0x537f80)
   part(.81,.756,.129,.04,.014,al)
   if(random()<.19){
     part(.84,.015,.325,.025,.224,0xfffbe9)
     part(.86,.015,.327,.013,.239,random()>.5?0x59889e:0xd4764c)
   }
   solid(x+s*.223,z+c*.223,.64/c,1.015,a)
 }
 for(const x of [-6,6]){
   box(x,2.32,-7.41,4.06,2.45,.17,0x795c43)
   box(x,2.32,-7.29,3.92,2.33,.09,0x24514b)
   box(x,1.14,-7.22,3.98,.08,.2,al)
   box(x,4,-7.23,.48,.79,.4,navy)
 }
 box(0,2.52,-7.38,7.82,3.71,.13,navy)
 const texture=makeCanvas(1536,720,()=>{})
 const screen=new T.Mesh(new T.PlaneGeometry(7.62,3.56),new T.MeshBasicMaterial({map:texture}))
 screen.position.set(0,2.52,-7.29);scene.add(screen)
 let page=0
 const lessons=[['骑一圈嘉庚','起点  /  嘉庚广场','南洋路   →   公一   →   图书馆'],['去看傍晚的湖','取景  /  栖霞湖畔','按 L 切换光线，按 P 留一张明信片'],['下一站，北区','骑行  /  月亮桥','换成第一人称，看湖面在车篮下闪过']]
 function project(){
   const g=texture.image.getContext('2d')
   g.fillStyle='#193f3c';g.fillRect(0,0,1536,720)
   g.fillStyle='#bbe76c';g.beginPath();g.arc(1370,584,375,0,Math.PI*2);g.fill()
   g.fillStyle='#ffb476';g.beginPath();g.arc(1250,255,157,0,Math.PI*2);g.fill()
   g.fillStyle='#5ba694';g.beginPath();g.moveTo(711,720);g.quadraticCurveTo(1150,195,1536,563);g.lineTo(1536,720);g.fill()
   g.fillStyle='#eff5c6';g.font='bold 39px sans-serif';g.fillText('公一  208    /    CAMPUS RIDE                                     0'+(page+1)+'    —    03',100,102)
   g.font='bold 132px sans-serif';g.fillStyle='#fffce7';g.fillText(lessons[page][0],98,336)
   g.font='bold 46px sans-serif';g.fillText(lessons[page][1],108,472)
   g.font='38px sans-serif';g.fillStyle='#dcefc9';g.fillText(lessons[page][2],108,581)
   texture.needsUpdate=true
 }
 project()
 box(-2.35,.52,-5.42,1.61,1.04,.84,veneer);box(-2.35,1.04,-5.42,1.76,.09,.96,navy)
 box(-2.35,1.26,-5.31,.8,.43,.055,navy);solid(-2.35,-5.42,1.7,.91)
 for(const x of [-6,6]){
   box(x,1.31,7.46,2.04,2.62,.11,0x846648)
   for(const d of [-.5,.5]){
     box(x+d,1.26,7.37,.96,2.52,.083,veneer)
     box(x+d,1.71,7.315,.62,.83,.042,0x8eb6bc)
     box(x+d*.27,1.04,7.31,.069,.4,.086,al)
   }
   box(x,2.84,7.44,.68,.25,.14,0x38815d)
 }
 done()
 return {
   scene,spawn:{x:0,z:4.22,yaw:0},
   blocked(x,z,cam=false){
     return x< -7.79||x>8.15||Math.abs(z)>7.13||(!cam&&blocks.some(b=>contains(b,x,z,.175)))
   },
   points:[{x:0,z:-4.96,name:'切换投影',text:'',activate(){page=(page+1)%lessons.length;project();return '投影 · '+lessons[page][0]}},
     {x:0,z:.87,name:'弧形课桌',text:'公一 208 是一间案例教室。弧形课桌围绕讲台展开，校方资料记载这里有 95 个座位。沿中间的过道走到讲台，可以切换投影。'}],
   update(){}
 }
}
