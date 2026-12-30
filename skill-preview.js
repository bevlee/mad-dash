const timingHelp={
 'After movement':'When you land at the end of any move, even if an item or another player moved you. Passing over a tile doesn’t count.',
 'At the end of your turn':'After your move and any tile effects finish, before the next turn begins.',
 'Instead of rolling':'Choose a move before you roll. If you choose a move, you skip the die roll.',
 'Each turn':'The bonus starts at zero and grows by 1 after each of your turns. Extra moves and rerolls don’t increase it.',
 'After rolling':'Once you know the number on the die, before you move.',
 'On any turn':'Roll a 4 and move 4 tiles. Land on +3 and move 6 more. Slowed is never doubled. Gravity still moves you 1 tile. Snakes and ladders take you to their usual destinations.'
}
if(groupMovesRemoved)timingHelp['On any turn']=timingHelp['On any turn'].replace(' Gravity still moves you 1 tile.','')
function skillTiming(id){
 if(!hasAbility(id))return ''
 switch(id){
  case 0: case 4: case 10: case 12:return 'At the end of your turn'
  case 2:return 'Instead of rolling'
  case 5:return 'After movement'
  case 6:return 'On any turn'
  case 14:return 'Each turn'
  default:return 'After rolling'
 }
}
function timingKeyword(id){
 if(!hasAbility(id))return ''
 const label=skillTiming(id)
 return `<button type="button" class="skillWhen" aria-label="${label}" aria-controls="effectHelp" aria-expanded="false" data-help="${timingHelp[label]}">${label}</button>`
}
function skillSummary(id){
 return (hasAbility(id)?skillTiming(id)+' · ':'')+racers[id][2]
}
// Each vignette shows a single legal example, independent of race state.
function skillPreview(id){
 const example=(label,before,after)=>`<div class=sampleMath><small>${label}</small><div>${before}<i>→</i><b>${after}</b></div></div>`
 const die=(n,total,label='Roll')=>example(label,rollingDie(n,id===14?4:6),movementNumber(total))
 // Show only the first interaction. Each tile has two reserved portrait positions.
 const lane=(label,layout)=>{
  const token=(who,from,to,marker='')=>`<div class="miniToken ${from===to?'':'travelling'}" style="--from:${from}%;--to:${to}%">${from===to?'':`<i class="miniTrail ${to<from?'leftward':''}"></i>`}${face({id:who})}${marker}</div>`
  const leap=layout==='leap',sting=layout==='sting'
  const actor=leap?token(id,36,75):sting?token(id,25,64):token(id,14,14)
  const other=leap?token(1,14,14):sting?token(1,86,86,'<i class=miniSting>'+slowedHalo()+'</i>'):token(1,75,36)
  return `<div class=miniLane><small>${label}</small><div class="miniRoad ${layout}"><div></div><div></div>${other}${actor}</div></div>`
 }
 let scene
 if(!hasAbility(id))scene=die(3,3)
 else switch(id){
  case 0: scene=lane('Push back','push');break
  case 1: scene=die(3,4);break
  case 2: scene=example('Pick a move',dieFace(3),movementNumber(3));break
  case 3: scene=example('Flip',rollingDie(2),dieFace(5));break
  case 4: scene=lane('Pull closer','pull');break
  case 5: scene=lane('Leap 1 tile','leap');break
  case 6: scene=example('Tile bonus',movementNumber(3),movementNumber(6));break
  case 7: scene=die(4,6,'Even');break
  case 8: scene=die(3,5,'Alone');break
  case 9: scene=die(2,5,'Low roll');break
  case 10: scene=lane('Push back','push');break
  case 11: scene=die(3,5,'3 tiles behind');break
  case 12: scene=lane('Slowed −3','sting');break
  case 13: scene=die(6,10,'First roll · +4');break
  case 14: scene=die(2,4,'Turn 3 · +2');break
  case 15: scene=die(5,8,'High roll');break
  case 16: scene=die(3,5,'Odd');break
 }
 return `<div class="skillScene" aria-hidden=true>${scene}</div>`
}
