// Outdoor meeting points on the playable roads, in world metres. +x north, +z east.
// These are views of the residence groups, not door, room or real navigation coordinates.
// Fengting already has a permanent ID in the original sixteen-stop trail.
export const districts=[
 {name:'南安园区',short:'南安',area:'南区',x:-703.3,z:42.5,yaw:-1.68,detail:'南区校道 · 南安园门厅'},
 {name:'南光园区',short:'南光',area:'南区',x:-455.8,z:140.6,yaw:Math.PI*5/6,detail:'南门直进 · 田径场右转上坡'},
 {name:'芙蓉园区',short:'芙蓉',area:'北区',x:981.6,z:-175.35,yaw:.14,detail:'凌云路西侧 · 沿道的宿舍楼'},
 {name:'若谷园区',short:'若谷',area:'北区',x:955,z:-323.7,yaw:.04,detail:'翠湖西侧 · 山脚下的园区'},
 {name:'映雪园区',short:'映雪',area:'北区',x:1009.5,z:-81.1,yaw:-.22,detail:'北区生活街巷 · 与囊萤相邻'},
 {name:'囊萤园区',short:'囊萤',area:'北区',x:1000,z:7.8,yaw:.29,detail:'至善大道旁 · 北区宿舍'},
 {name:'笃行园区',short:'笃行',area:'北区',x:1095,z:-79.2,yaw:-.35,detail:'北区生活街巷 · 靠近凌云'},
 {name:'博学园区',short:'博学',area:'北区',x:1084,z:7.9,yaw:.15,detail:'至善大道西侧 · 与笃行相邻'},
 {name:'勤业园区',short:'勤业',area:'北区',x:1041,z:7.85,yaw:2.66,detail:'至善大道东侧 · 勤业宿舍'},
 {name:'凌云园区',short:'凌云',area:'北区',x:1069.2,z:-174.5,yaw:1.14,detail:'凌云路转弯处 · 高层公寓'},
 {name:'群贤园区',short:'群贤',area:'南区',x:-919,z:-157,yaw:-1.43,detail:'南区校道 · 远望群贤公寓',visualOnly:true}
]

// Descriptive game pins. Do not assign uncertain official bridge names.
export const localPins=[
 {name:'南门',area:'南区',x:-503.83,z:242,yaw:0,detail:'直行进南光路 · 田径场在左'},
 {name:'主五侧桥头',short:'主五侧桥',area:'中区',x:186.4,z:-55.1,yaw:.524,detail:'主楼群五号楼 · 斜跨湖面'},
 {name:'南侨路桥头',short:'南侨路桥',area:'中区',x:390,z:2.36,yaw:.018,detail:'至善大道十字路口 · 球场旁'}
]
