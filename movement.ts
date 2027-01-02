const hopDuration=670
type Hop =
 | {kind:'board', dx:number, dy:number, height:number, scale:number}
 | {kind:'preview', dx:number, steps:number, beat:number, dy?:number, height?:number}

// Each step starts one tile further from the final position.
function hopAnimation(hop:Hop){
 const {dx}=hop
 const {dy,height,scale,unit,steps,beat}=hop.kind==='board'
  ? {...hop,unit:1,steps:1,beat:0}
  : {dy:0,height:13,...hop,scale:1,unit:.45}
 const duration=beat*(steps-1)+hopDuration
 const frames:Keyframe[]=[]
 for(let i=0;i<steps;i++){
  function pose(t:number,lift:number,sx:number,sy:number){
   const x=dx*(steps-i-t),y=dy*(1-t)-lift
   frames.push({offset:(i*beat+t*hopDuration)/duration,transform:`translate(${x}px,${y}px) scale(${sx},${sy})`})
  }
  pose(0,0,scale,scale)
  pose(.1,-4*unit,scale*1.28,scale*.68)
  pose(.26,height*.74,1.04,1.38)
  pose(.46,height,1.32,1.32)
  pose(.58,height*.95,1.28,1.28)
  pose(.77,height*.32,.94,1.11)
  pose(.84,-4*unit,1.37,.68)
  pose(.93,4*unit,.94,1.11)
  pose(1,0,1,1)
 }
 return {frames,duration}
}
