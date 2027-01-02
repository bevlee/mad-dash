const wildHints={
 7:'Pass to bump and slide',9:'Kick on 1–2 or when pushed',20:'Honey gives you +2',
 1:'Both run 2 when joined',8:'Mud and Honey launch you 3',10:'Push past and gain 1 per push',
 13:'Surf 1 when players hit Mud or Honey',21:'Bounce forward instead of back',
 16:'Jump 2 if someone lands 1 behind',17:'Every pass costs 1 tile',18:'Fly 1 on every pass',19:'Plain tile · use a random item'
}
const timingHelp={
 'On a plain tile':'Automatically use a random usable item from the room’s selection. With items off, draw from all supported items. Honey blocks the trigger. Your pouch opens at most once per chain.',
 'When startled':'Another player must land exactly 1 tile behind you. Passing through doesn’t count. Jump after their move and ability finish.',
 'When joined':'Another player must land on your tile. Both run after the current ability ends.',
 'On a splash':'After another player lands on Mud or Honey, move 1 tile. Both together count once.',
 'When moving back':'Reverse backward tiles, snakes, Backstep and enemy shoves. Slowed still reduces your roll.',
 'When passing':'Pass from behind during your turn. Each player counts once. Bonus movement cannot start another Stampede.',
 'At turn start':'One random tile gets Honey before you roll. Only marked drops flip a coin. Piglet always jumps 3. Honey items keep their normal rules for other players.',
 'On a pass':'Pass someone during your regular move or its tile effects. Only the first player counts. Starting level doesn’t count.',
 'On low rolls or pushes':'Kick after moving on a 1 or 2. When another player pushes you back, kick them after their ability finishes. Blocked pushes don’t count.',
 'When passed':'Another player must move from behind you to ahead of you. Ties and ladders don’t count.',
 'After movement':'When you land at the end of any move, even if an item or another player moved you. Passing over a tile doesn’t count.',
 'At the end of your turn':'After your move and any tile effects finish, before the next turn begins.',
 'Instead of rolling':'Choose a move before you roll. If you choose a move, you skip the die roll.',
 'Each turn':'The bonus starts at zero and grows by 1 after each of your turns. Extra moves and rerolls don’t increase it.',
 'After rolling':'Once you know the number on the die, before you move.',
 'On any turn':'Roll a 4 and move 4 tiles. Land on +3 and move 6 more. Slowed is never doubled. Gravity still moves you 1 tile. Snakes and ladders take you to their usual destinations.'
}
if(groupMovesRemoved)timingHelp['On any turn']=timingHelp['On any turn'].replace(' Gravity still moves you 1 tile.','')
const abilityTiming={
 0:'At the end of your turn',2:'Instead of rolling',4:'At the end of your turn',
 5:'After movement',6:'On any turn',10:'At the end of your turn',12:'At the end of your turn',14:'Each turn'
}
if(wildRacers)Object.assign(abilityTiming,{
 7:'On a pass',9:'On low rolls or pushes',20:'At turn start',
 1:'When joined',8:'After movement',10:'When passing',13:'On a splash',21:'When moving back',
 16:'When startled',17:'When passed',18:'When passed',19:'On a plain tile'
})
if(beginnerCopy){
 timingHelp['Each turn']='If you roll a 3 every turn, you move 3 tiles, then 4, then 5.'
 timingHelp['Instead of rolling']='Pick a distance to land on a specific tile, or roll for a chance to move 5 or 6.'
 timingHelp['After movement']='This also works when an item or another player moves you.'
}
if(beginnerCopy&&wildRacers){
 Object.assign(wildHints,{
  1:'Both move forward 2 tiles',7:'Push the first player back 1, then slide 2',
  8:'Jump 3 tiles on Mud or Honey',9:'Kick a player back 3 tiles',
  10:'Gain 1 tile per player pushed',13:'Surf 1 tile when others hit Mud or Honey',
  16:'Jump 2 if someone lands 1 behind you',17:'They move 1 fewer tile',
  18:'Fly forward 1 tile',20:'Land on Honey to fly 2 tiles',21:'Bounce forward the same distance'
 })
 Object.assign(timingHelp,{
  'When startled':'If you’re on tile 6 and someone lands on tile 5, jump to tile 8.',
  'When joined':'The other player lands on your tile first. Then you both move.',
  'On a splash':'If another player lands on Mud and Honey together, you still surf just 1 tile.',
  'When moving back':'For example, a −3 tile sends you forward 3 tiles.',
  'When passing':'Pass two players and push each forward 1 tile. You then move 2 extra tiles.',
  'On a pass':'You must start behind someone and move ahead of them. Only the first player you pass gets pushed.',
  'On low rolls or pushes':'On a 1 or 2, move first, then kick. If someone pushes you back, kick them after their move ends.',
  'When passed':'Another player must move from behind you to ahead of you. Landing alongside you doesn’t count.'
 })
 wildHints[19]='Regular tile · use a random item'
 abilityTiming[19]='On a regular tile'
 timingHelp['On a regular tile']='Look for a number with no special effect or Honey. Your pouch uses one item per move, even if the item moves you again. It works without gift tiles.'
 timingHelp['At turn start']='Look for the Bee label on your Honey. When another player lands there, the game picks one of two equally likely outcomes. You fly 2 tiles or that player gets Slowed.'
 timingHelp['On any turn']='For example, landing on +3 moves you forward 6 tiles. Your die roll stays the same.'
}
function skillTiming(id){
 return hasAbility(id)?abilityTiming[id]??'After rolling':''
}
function timingKeyword(id){
 const label=skillTiming(id)
 if(!label)return ''
 return `<button type="button" class="skillWhen" aria-label="${label}" aria-controls="effectHelp" aria-expanded="false" data-help="${timingHelp[label]}">${label}</button>`
}
function skillSummary(id){
 return (hasAbility(id)?skillTiming(id)+' · ':'')+racers[id][2]
}
// One example roll per character. Classic and animated previews share the engine result.
const exampleRolls={
 1:[3,'Roll'],7:[4,'Even roll','Even'],8:[3,'Alone'],9:[2,'Low roll'],11:[3,'3 tiles behind'],
 13:[6,'First roll','First roll · +4'],14:[2,'Turn 3','Turn 3 · +2'],15:[5,'High roll'],16:[3,'Odd roll','Odd']
}
// Each vignette shows a single legal example, independent of race state.
function skillPreview(id){
 if(wildRacers&&wildHints[id]){
  const [label,before,after]={
   7:['Bump & slide', '−1', '+2'],9:['Kick back',face({id:10}),'−3'],1:['Both run',face({id:1}),'+2'],8:['Mud or Honey',itemIcon('Honey'),'+3'],
   10:['Pass 2 players','2','+2'],13:['Player splashes',itemIcon('Honey'),'+1'],21:['Bounce','−3','+3'],
   20:['Land on Honey',itemIcon('Honey'),'+2'],
   16:['1 tile behind',face({id:1}),'+2'],17:['Pass attempt','4','3'],18:['Passed',face({id}),'+1'],19:[beginnerCopy?'Regular tile':'Plain tile',itemIcon('Boost'),'?']
  }[id]
  return `<div class="skillScene" aria-hidden=true><div class=sampleMath><small>${label}</small><div>${before}<i>→</i><b>${after}</b></div></div></div>`
 }
 const live=featureEnabled('live-ability-previews')
 const roll=exampleRolls[id]
 if(roll)return rollExample(id,live,...roll)
 if(live){
  const demo=abilityExample(id)
  if(demo)return demoScene(demo)
 }
 const example=(label,before,after)=>`<div class=sampleMath><small>${label}</small><div>${before}<i>→</i><b>${after}</b></div></div>`
 // Show only the first interaction. Each tile has two reserved portrait positions.
 const lane=(label,layout)=>{
  const token=(who,from,to,marker='')=>`<div class="miniToken ${from===to?'':'travelling'}" style="--from:${from}%;--to:${to}%">${from===to?'':`<i class="miniTrail ${to<from?'leftward':''}"></i>`}${face({id:who})}${marker}</div>`
  const [actor,player]={
   knockback:[[86,86],[64,25]],leap:[[36,75],[14,14]],sting:[[25,64],[86,86]]
  }[layout]??[[14,14],[75,36]]
  const marker=layout==='sting'?'<i class=miniSting>'+slowedHalo()+'</i>':''
  return `<div class=miniLane><small>${label}</small><div class="miniRoad ${layout}"><div></div><div></div>${token(1,...player,marker)}${token(id,...actor)}</div></div>`
 }
 let scene
 if(!hasAbility(id))scene=example('Roll',rollingDie(3),movementNumber(3))
 else switch(id){
  case 0: case 10: scene=lane('Push back','push');break
  case 2: scene=example('Pick a move',dieFace(3),movementNumber(3));break
  case 3: scene=example('Flip',rollingDie(2),dieFace(5));break
  case 4: scene=lane('Pull closer','pull');break
  case 5: scene=lane('Leap 1 tile','leap');break
  case 6: scene=example('Tile bonus',movementNumber(3),movementNumber(6));break
  case 12: scene=simpleSlow?lane('Push back 2','knockback'):lane('Slowed −3','sting');break
 }
 return `<div class="skillScene" aria-hidden=true>${scene}</div>`
}

// Use a private example turn so the preview follows the same bonus rules as a race.
function rollExample(id,live,n,label,classic=label){
 const sides=rollSides({character:id})
 const example=new Race([id,5],()=>(n-.5)/sides)
 example.players[1].x=3
 if(id===14)example.current.turnMoves=2
 const total=example.roll()
 if(!live)return `<div class="skillScene" aria-hidden=true><div class=sampleMath><small>${classic}</small><div>${rollingDie(n,sides)}<i>→</i><b>${movementNumber(total)}</b></div></div></div>`
 return demoScene(`<small>${label}</small><div class="demoRoll${total>=10?' wideTotal':''}">${rollingDie(n,sides)}<div class=demoResult>
  ${rollBadge(signedMove(example.current.rollSkill))}<i class=rollArrow>→</i>${movementNumber(total)}</div></div>`)
}
function demoScene(demo){
 return `<div class="skillScene abilityDemo" style="--spin:${stepDuration({kind:'spin'})}ms" aria-hidden=true>${demo}</div>`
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
 return ''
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
 const delay=450
 const {frames,duration}=hopAnimation({kind:'preview',dx:steps===1?-stride:stride,steps,beat})
 for(let i=0;i<steps;i++){
  const destination=spaces[steps===1?1:steps-1-i]
  destination.animate([{outline:'0px solid transparent'},{outline:'2px solid #ffe662',offset:.8},{outline:'1px solid #ffe662'}],
   {delay:delay+i*beat,duration:hopDuration})
 }
 mover.animate(frames,{duration,delay,fill:'backwards'})
}
