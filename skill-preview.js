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
 if(featureEnabled('live-ability-previews')){
  const demo=abilityExample(id)
  if(demo)return `<div class="skillScene abilityDemo" style="--spin:${stepDuration({kind:'spin'})}ms" aria-hidden=true>${demo}</div>`
 }
 const example=(label,before,after)=>`<div class=sampleMath><small>${label}</small><div>${before}<i>→</i><b>${after}</b></div></div>`
 const die=(n,total,label='Roll')=>example(label,rollingDie(n,id===14?4:6),movementNumber(total))
 // Show only the first interaction. Each tile has two reserved portrait positions.
 const lane=(label,layout)=>{
  const token=(who,from,to,marker='')=>`<div class="miniToken ${from===to?'':'travelling'}" style="--from:${from}%;--to:${to}%">${from===to?'':`<i class="miniTrail ${to<from?'leftward':''}"></i>`}${face({id:who})}${marker}</div>`
  const leap=layout==='leap',sting=layout==='sting'
  const actor=layout==='knockback'?token(id,86,86):leap?token(id,36,75):sting?token(id,25,64):token(id,14,14)
  const other=layout==='knockback'?token(1,64,25):leap?token(1,14,14):sting?token(1,86,86,'<i class=miniSting>'+slowedHalo()+'</i>'):token(1,75,36)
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
  case 12: scene=simpleSlow?lane('Push back 2','knockback'):lane('Slowed −3','sting');break
  case 13: scene=die(6,10,'First roll · +4');break
  case 14: scene=die(2,4,'Turn 3 · +2');break
  case 15: scene=die(5,8,'High roll');break
  case 16: scene=die(3,5,'Odd');break
 }
 return `<div class="skillScene" aria-hidden=true>${scene}</div>`
}

// Use a private example turn so the preview follows the same bonus rules as a race.
function rollExample(id,n,label){
 const sides=rollSides({character:id})
 const example=new Race([id,5],()=>(n-.5)/sides)
 example.players[1].x=3
 if(id===14)example.current.turnMoves=2
 const total=example.roll()
 return `<small>${label}</small><div class="demoRoll${total>=10?' wideTotal':''}">${rollingDie(n,sides)}<div class=demoResult>
  ${rollBadge(signedMove(example.current.rollSkill))}<i class=rollArrow>→</i>${movementNumber(total)}</div></div>`
}
function movementExample(id){
 const leap=id===5,steps=leap?1:2
 // Elephant pushes a target from two spaces ahead onto its own tile. Sting starts on a shared tile.
 const actorTile=id===12?2:0
 const portrait=(who,tile,moving)=>`<div class="demoPiece ${moving?'mover':'caster'}" style="grid-column:${tile+1}">${face({id:who})}</div>`
 return `<small>${leap?'Leap 1 tile':'Push back 2'}</small>
  <div class=demoTrack data-steps="${steps}">
   <i class=demoDirection>${leap?'→':'←'}</i>
   ${Array.from({length:steps+1},(_,i)=>`<div class=demoSpace style="grid-column:${i+1}"></div>`).join('')}
   ${portrait(leap?1:id,actorTile,false)}${portrait(leap?id:1,leap?1:0,true)}
  </div>`
}
function abilityExample(id){
 if(id===5||id===10||id===12&&simpleSlow)return movementExample(id)
 if(id===2)return `<small>Pick a move</small><div class=demoPick>${[1,2,3,4].map(dieFace).join('')}</div>`
 if(id===3)return `<small>Keep or flip</small><div class=demoFlip>${rollingDie(2)}<div class=demoResult>or ${dieFace(5)}</div></div>`
 const rolls={
  1:[3,'Roll'],7:[4,'Even roll'],8:[3,'Alone'],9:[2,'Low roll'],11:[3,'3 tiles behind'],
  13:[6,'First roll'],14:[2,'Turn 3'],15:[5,'High roll'],16:[3,'Odd roll']
 }
 return rolls[id]?rollExample(id,...rolls[id]):''
}
function animateAbility(ability){
 const track=ability.querySelector('.demoTrack')
 if(!track)return
 const mover=track.querySelector('.mover svg')
 for(const animation of track.getAnimations({subtree:true}))animation.cancel()
 if(reducedMotion())return
 const steps=Number(track.dataset.steps)
 const spaces=track.querySelectorAll('.demoSpace')
 const stride=spaces[1].getBoundingClientRect().left-spaces[0].getBoundingClientRect().left
 const beat=stepDuration({kind:'hop',end:false})
 const duration=beat*(steps-1)+hopDuration
 const frames=[],dx=steps===1?-stride:stride,delay=450
 for(let i=0;i<steps;i++){
  const destination=spaces[steps===1?1:steps-1-i]
  destination.animate([{outline:'0px solid transparent'},{outline:'2px solid #ffe662',offset:.8},{outline:'1px solid #ffe662'}],
   {delay:delay+i*beat,duration:hopDuration})
  for(const frame of hopFrames(dx,0,13,1,.45)){
   frames.push({offset:(i*beat+frame.offset*hopDuration)/duration,
    transform:`translateX(${dx*(steps-1-i)}px) ${frame.transform}`})
  }
 }
 mover.animate(frames,{duration,delay,fill:'backwards'})
}
