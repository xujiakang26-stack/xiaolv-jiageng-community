import {height} from './geometry.js'
import {stops} from './sim.js'
import {districts} from './districts.js'

// Keep indices stable. Achievement IDs and the original 23 stamp IDs are distinct.
function forecourt(site,points){
 const [spot,x,z,a]=site,p=stops[spot]||districts[spot-stops.length]
 const s=Math.sin(a),c=Math.cos(a),base=height(x,z)
 return {spot,at:[p.x,p.z,Math.atan2(x-p.x,p.z-z)],radius:9,
   front:[x,z,s,c],
   pts:points.map(([u,y,v])=>[x+c*u+s*v,base+y,z-s*u+c*v])}
}
export const moments=[
 {name:'穿过主三',spot:14,phase:3,at:[-40.5,82,0],hint:'清晨 · 把廊柱与拱顶一起放入画面',pts:[[-40.5,3.5,62],[-40.5,6.3,62]],line:'一格阳光，一格树影。'},
 {name:'湖里也有一座楼',spot:4,phase:4,at:[.5,-69,.38],hint:'午后 · 留出水面，收进理工大楼和倒影',pts:[[67,19,-228],[67,-13,-228]],line:'风一吹，湖里就多了一排窗。'},
 {name:'月亮桥的日落',spot:5,phase:1,at:[654,-73,.33],hint:'日落 · 站在桥上，让太阳落在画幅中央',sun:true,line:'再站一会儿，等桥上的风。'},
 {name:'午后下课',spot:13,phase:4,at:[-11,118,.20],hint:'午后 · 让主楼的窗与红瓦同框',pts:[[0,14,64],[0,40,64]],line:'抬头看，今天的天很蓝。'},
 {name:'晚安，嘉庚',spot:8,phase:5,at:[-235,-541,Math.PI],hint:'夜晚 · 拍下水上音乐广场亮灯的弧顶',pts:[[-235,10,-496],[-247,3,-496],[-223,3,-496]],line:'曲终了，留一点光给湖面。'},
 {name:'南安门前',phase:3,hint:'清晨 · 在两棵树之间收进门牌和台阶',line:'门前的树又长高了一点。',
  ...forecourt([23,-719.4,44.2,1.46],[[-1.5,3.7,1.69],[1.5,3.7,1.69],[-2.5,.25,1.8],[2.5,.25,1.8]]),
  tilt:.04,focal:46,vertical:20},
 {name:'南光的三道拱',phase:0,hint:'晴日 · 镜头稍放宽，拍全三道拱',line:'穿过这道门，今天慢一点。',
  ...forecourt([24,-447.8,154.456,-Math.PI*5/6],[[-4.65,3.2,1.65],[4.65,3.2,1.65],[0,4.97,1.76],[0,.36,1.57]]),
  tilt:.06,focal:35,vertical:15},
 {name:'丰庭等你',phase:1,hint:'日落 · 放低镜头，对准路边的园名牌',line:'还是老地方，等你一起去吃饭。',
  ...forecourt([20,524,-275.3,.45],[[-1.55,1.40,.32],[1.55,1.40,.32],[0,.35,.32]]),
  tilt:-.015,focal:60,vertical:32}
]
