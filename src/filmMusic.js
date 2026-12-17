// 《岛风入学堂》 from tools/cinema/score.py. Eight beats per phrase at 120 BPM.
// [bass, arpeggio pitches, [beat offset, melody pitch, duration in seconds][], intensity]
const score=[
  // Entrance and plaza
  [36,[48,55,60,64,67],[[0.4,67,0.91],[2,72,1.12],[4,76,1.74],[7,74,0.75]],0.22],
  [35,[47,55,59,62,67],[[0,74,1.32],[2.5,71,0.94],[4,69,1.03],[6,67,0.93],[7,64,0.61]],0.29],
  [33,[45,52,57,60,67],[[0,69,1.3],[2.5,72,0.94],[4,76,1.22],[6.5,79,0.88]],0.48],
  // Gallery and library
  [29,[41,48,55,57,64],[[0,77,1.39],[2.5,76,0.94],[4,72,1.71]],0.62],
  [40,[48,55,60,64,67],[[0,67,1.34],[3,72,0.97],[5,74,0.81],[6.5,76,0.66]],0.38],
  [31,[43,50,57,60,65],[[0,74,1.58],[3,72,0.74],[4.5,71,0.76],[6,67,0.66],[7,69,0.61]],0.43],
  // Faculties and activity centre
  [29,[41,48,55,57,64],[[0,72,1.49],[2.5,69,0.8],[4,72,1.2],[6,76,1.08]],0.52],
  [40,[47,52,55,59,62],[[0,74,1.42],[3,71,0.65],[4,67,1.31],[6.5,71,0.78]],0.59],
  [33,[45,52,57,60,67],[[0,72,1.26],[2.5,76,0.82],[4,79,1.2],[6,81,0.78],[7,79,0.62]],0.73],
  [31,[43,50,55,59,62],[[0,74,1.38],[2.5,71,0.83],[4,74,1.13],[6,79,1.17]],0.87],
  // Athletics and bridge
  [29,[41,48,55,57,64],[[0,81,1.36],[2.5,79,0.98],[4,76,0.92],[6,72,0.79],[7,74,0.74]],1.0],
  [40,[48,55,60,64,67],[[0,76,1.24],[2,79,1.01],[4,84,1.7],[7,79,0.63]],0.93],
  [38,[45,50,53,60,64],[[0,77,1.35],[2.5,76,0.82],[4,74,0.87],[5.5,72,1.11]],0.64],
  // Stage and lake
  [31,[43,50,55,60,62],[[0,74,1.35],[2.5,72,0.85],[4,71,1.07],[6,67,1.1]],0.54],
  [36,[43,48,55,62,64],[[0,72,3.66],[1.5,79,2.41]],0.55],
]

// Schedule complete phrases on the audio clock. At a stop the same section
// repeats in a lighter arrangement, so the next landmark can change the music
// at a phrase boundary without a tempo jump.
export function filmMusic(ctx){
 const wave=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials))
 const keys=wave([0,1,.42,.21,.12,.08,.039])
 const strings=wave([0,1,.26,.23,.16,.09,.058,.034])
 const wood=wave([0,1,.18,0,.14])
 const hz=n=>440*2**((n-69)/12)
 const ranges=[[0,3],[3,6],[6,10],[10,13],[13,15]]
 let previous=-1,phrase=0,answer=false
 return (bus,start,passed)=>{
   const section=passed<4?0:passed<6?1:passed<12?2:passed<15?3:4
   const [from,to]=ranges[section]
   if(previous!==section){phrase=from;answer=false}
   else if(++phrase>=to){phrase=from;answer=!answer}
   previous=section
   const [bass,notes,theme,weight]=score[phrase]
   const level=weight*(answer ? .77 : 1)
   function note(wave,pitch,at,dur,volume,pan=0){
     const osc=ctx.createOscillator(),amp=ctx.createGain()
     const t=start+at,env=amp.gain
     if(wave)osc.setPeriodicWave(wave)
     osc.frequency.setValueAtTime(hz(pitch),t)
     env.setValueAtTime(.0001,t)
     if(wave===strings){
       env.linearRampToValueAtTime(volume,t+.83)
       env.linearRampToValueAtTime(volume*.81,t+dur-.51)
       env.exponentialRampToValueAtTime(.0001,t+dur+.55)
       osc.detune.setValueAtTime(-3,t);osc.detune.linearRampToValueAtTime(3,t+dur)
     }else{
       // The low pulse softens as its pitch bends down.
       if(!wave)osc.frequency.exponentialRampToValueAtTime(54,t+.094)
       env.linearRampToValueAtTime(volume,t+.009)
       env.exponentialRampToValueAtTime(volume*.41,t+dur*.25)
       env.exponentialRampToValueAtTime(.0001,t+dur)
     }
     osc.connect(amp)
     if(pan&&ctx.createStereoPanner){
       const p=ctx.createStereoPanner()
       p.pan.value=pan; amp.connect(p); p.connect(bus)
     }else amp.connect(bus)
     osc.start(t);osc.stop(t+dur+(wave===strings ? .59 : .04))
   }
   const pad=phrase===14?[36,48,55,64,67]:[bass,...notes.slice(1,phrase===0?2:5)]
   if(phrase===5)pad[4]=62
   pad.forEach((p,k)=>note(strings,p,.04*k,4,[.13,.087,.087,.065,.065][k]*level,[0,.28,-.18,-.48,.48][k]))
   if([0,2,3,6,8,10,11,14].includes(phrase))note(keys,bass,.09,3.76,.23)
   const arpeggio=phrase===14?[0,1,2,3,4]:[0,1,2,3,4,3,2,1]
   arpeggio.forEach((j,k)=>{
     if(phrase===5&&k>5)return
     if(k%2&&k>1&&(answer||[0,1,4,13].includes(phrase)))return
     const beat=phrase===14?k*.079:k
     if(theme.some(([at,n])=>Math.abs(at-beat)<.28&&n===notes[j]))return
     note(keys,notes[j],beat*.5+.048,Math.min(2.55,4.42-beat*.5),k ? .17 : .28,-.18)
   })
   for(const [at,n,d] of theme){
     const velocity=(.32+.085*level)*(d<.75 ? .81 : 1)*(phrase===14&&at>0 ? .52 : 1)
     note(keys,n,at*.5+.054,d+.49,velocity,.13)
   }
   const rhythmic=section===2||section===3
   if(rhythmic||phrase===2||phrase===3){
     for(let i=0;i<8;i++){
       if((answer||!rhythmic||phrase===6||phrase===12)&&i%2===0)continue
       note(wood,notes[[2,3,1,2,4,3,2,1][i]]+12,i*.5+.25,.76,.093*level,i%2?-.44:.44)
     }
     if(rhythmic&&!answer){
       for(const [at,v] of [[0,1],[3,.64],[4.5,.72],[7,.5]]){
         if(at>4&&(phrase===6||phrase===12))break
         note(null,43,at*.5+.035,.44,.34*level*v)
       }
     }
   }
 }
}

// 《树影里的课间》, original free-ride variation. Eight 4/4 bars per
// answer, sparse replies on alternating cycles and a wider rubato at night.
export function freeMusic(ctx){
 const chord=[[38,50,57,61,66],[33,45,52,59,64],[35,47,54,62,66],[31,43,50,59,62],
   [38,50,57,62,66],[30,42,49,57,61],[31,43,50,59,62],[33,45,52,57,64]]
 const theme=[[74,0,73,69,66,0,69,0],[71,0,69,64,0,66,0,0],
   [66,69,71,0,74,0,73,0],[71,69,0,66,64,0,62,0],
   [0,66,69,74,0,78,0,0],[76,0,73,0,69,66,0,0],
   [67,71,74,0,76,0,71,0],[69,0,0,64,0,0,0,0]]
 const keys=ctx.createPeriodicWave(new Float32Array(6),Float32Array.from([0,1,.32,.105,.046,.018]))
 const flute=ctx.createPeriodicWave(new Float32Array(5),Float32Array.from([0,1,.14,.02,.038]))
 let bar=0
 return (bus,start,night,inside)=>{
   const b=bar%8,cycle=Math.floor(bar/8),a=chord[b],melody=theme[b]
   const beat=.329+.056*night+.022*inside,gain=1-.19*night-.23*inside
   function note(pitch,at,dur,level,type,pan){
     const o=ctx.createOscillator(),g=ctx.createGain(),t=start+at*beat
     if(type)o.setPeriodicWave(type)
     o.frequency.value=440*2**((pitch-69)/12)
     const volume=level*gain,amp=g.gain
     amp.setValueAtTime(.0001,t)
     amp.linearRampToValueAtTime(volume,t+(type===flute?.11:.011))
     amp.exponentialRampToValueAtTime(volume*.4,t+dur*.37)
     amp.exponentialRampToValueAtTime(.0001,t+dur)
     o.connect(g)
     if(pan&&ctx.createStereoPanner){
       const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus)
     }else g.connect(bus)
     o.start(t);o.stop(t+dur+.031)
   }
   note(a[0],.02,3.4,.119,null,0)
   const pattern=cycle%2?[1,0,2,4,0,3,0,2]:[1,3,2,4,1,3,2,0]
   for(let j=0;j<8;j++){
     if(pattern[j]&&!(night>.68&&j%2))note(a[pattern[j]],j+.035*(j%2),1.75,j?.138:.222,keys,-.23)
     if(melody[j]&&(cycle%3!==1||j===0||j===4)){
       const wood=(cycle+b)%4===1||night>.67
       note(melody[j],j+.097,wood?1.56:1.73,wood?.106:.182,wood?flute:keys,.21)
     }
   }
   bar++
   return beat*8
 }
}
