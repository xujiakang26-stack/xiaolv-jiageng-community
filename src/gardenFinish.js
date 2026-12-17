// Hand-drawn architectural finishes. All are regions of the 1024² name atlas.
import {rng} from './geometry.js'
export function gardenAtlas(g,sites){
 const rnd=rng(73)
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const brick=(x,y,w,h,bw,bh,color,joint)=>{
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   rect(joint,x,y,w,h)
   for(let j=0;j<h/bh;j++)for(let i=-1;i<w/bw;i++){
     const u=x+i*bw+j%2*bw/2,v=y+j*bh
     rect(color,u,v,bw-1,bh-1)
     rect('rgba(40,26,20,'+rnd()*.12+')',u,v,bw-1,bh-1)
   }
   g.restore()
 }
 // Small ceramic tiles, cool stone bricks and red brick reveals.
 brick(512,512,512,128,22,8,'#e2c492','#c6ab82')
 brick(512,640,512,128,40,17,'#a7b7b9','#738487')
 brick(384,768,640,128,28,9,'#bf7351','#854c3c')
 brick(384,896,640,128,18,8,'#dad1ae','#b7a88b')
 // Reflected sky, the broken green edge of the canopy and shaded interior lobby.
 const gradient=g.createLinearGradient(0,512,0,768)
 for(const [v,c] of [[0,'#344139'],[.34,'#9fb8aa'],[.48,'#6b857e'],[.7,'#334948'],[1,'#283735']])gradient.addColorStop(v,c)
 rect(gradient,0,512,512,256)
 for(let i=0;i<600;i++){
   const x=rnd()*512,y=567+Math.sin(x*.034)*11+rnd()*55+33*Math.cos(x*.012)
   g.fillStyle=['#203b33a0','#96a7637e','#305343ba','#435e3f84'][i%4]
   g.beginPath();g.ellipse(x,y,rnd()*8+1,rnd()*5+1,rnd()*2,0,6.29);g.fill()
 }
 for(let i=0;i<8;i++){
   rect(i%3?'#27150a33':'#eff7ec15',i*64,512,64,256)
   rect('#bbcbc937',i*64+1,513,3,252)
   rect('#16231942',i*64+58,512,6,256)
 }
 // Qinye stone. Typeset the classical text independently, omitting seals and signature.
 rect('#deb78b',0,768,384,256)
 for(let i=0;i<5500;i++){
   const r=i<72?12:1.7
   rect(i%2?'#46301b35':'#fff1cd50',rnd()*378,768+rnd()*249,r*rnd()+1,r*rnd()+1)
 }
 g.font='bold 36px "Kaiti SC","STKaiti",serif';g.textAlign='center';g.textBaseline='middle'
 ;['及时当勉励','岁月不待人'].forEach((line,i)=>[...line].forEach((char,j)=>{
    const x=201-i*46,y=826+j*36
    g.fillStyle='#ebc898';g.fillText(char,x+1,y+1)
    g.fillStyle='#791313';g.fillText(char,x,y)
 }))
 g.font='bold 65px "Songti SC","Noto Serif CJK SC",serif'
 sites.forEach(([name,,,,kind],i)=>{
   const u=i%3*340,v=Math.floor(i/3)*128
   const pane=name==='南安',arch=kind==='arches',post=kind==='name'
   rect(post?'#21463c':arch?'#99a9aa':pane?'#374c40':'#d9bc8b',u,v,340,128)
   const label=[...name,'园'].join(' ')
   g.fillStyle=post||pane||arch?'#201f16':'#fff4db';g.fillText(label,u+171,v+66)
   g.fillStyle=post||pane||arch?'#f8dba0':'#5e3c20';g.fillText(label,u+170,v+63)
 })
}
export function trimPanel(surface,P){
 return (x0,y0,x1,y1,v,u,t,w,h)=>{
   const l=(u+2)/1024,r=(u+w-2)/1024,top=1-(t+2)/1024,bottom=1-(t+h-2)/1024
   surface.quad(P(x0,y0,v),P(x1,y0,v),P(x1,y1,v),P(x0,y1,v),[[l,bottom],[r,bottom],[r,top],[l,top]])
 }
}
// A convex, uneven granite boulder on the existing Qinye signage footprint.
export function qinyeStone(surf,P){
 const rim=[[-1.63,.18],[-1.31,-.16],[1.22,-.14],[1.71,.51],[1.52,1.42],[.59,1.78],[-.8,2.04],[-1.42,1.67],[-1.71,.86]]
 const face=([u,y])=>P(u*.87,y*.91+.055,.37-.032*u-.045*y)
 const back=([u,y])=>P(u*.92,y*.9,-.35)
 const outer=([u,y])=>P(u,y,0)
 const uv=([u,y])=>[(192+u*94)/1024,(28+100*y)/1024]
 const dot=[.031,.113]
 rim.forEach((p,i)=>{
   const q=rim[(i+1)%rim.length]
   const k=surf.tri([face([0,.93]),face(p),face(q)],[uv([0,.93]),uv(p),uv(q)])
   surf.indices.push(k,k+1,k+2)
   surf.quad(face(p),outer(p),outer(q),face(q),[uv(p),uv(p),uv(q),uv(q)])
   surf.quad(outer(p),back(p),back(q),outer(q),[uv(p),uv(p),uv(q),uv(q)])
   const l=surf.tri([back([0,.93]),back(q),back(p)],[dot,dot,dot])
   surf.indices.push(l,l+1,l+2)
 })
}
