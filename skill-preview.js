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
if(dryTracks){
 timingHelp['On a regular tile']='Your pouch uses one item per move, even if the item moves you again. It works without gift tiles.'
 timingHelp['When moving back']='A −3 tile sends you forward 3 tiles.'
}
const clearKickAndSlide=wildRacers&&featureEnabled('clear-kick-and-slide')
if(clearKickAndSlide){
 abilityTiming[7]='Once per turn'
 timingHelp[abilityTiming[7]]='On your turn, start behind a player and move past them. Landing on their tile doesn’t count.'
 abilityTiming[9]='On rolling a 1 or 2'
 timingHelp[abilityTiming[9]]='Move first, then kick. If a player pushes you back, kick them after their ability ends. A blocked push doesn’t trigger a kick.'
}
const plainCatTrigger=wildRacers&&featureEnabled('plain-cat-trigger')
if(plainCatTrigger){
 abilityTiming[16]=''
 wildHints[16]='Jump 2 tiles if a player lands 1 tile behind you'
}
if(wildRacers&&featureEnabled('plain-dog-trigger')){
 abilityTiming[1]=''
 wildHints[1]='If someone lands on your tile, you both run 2 tiles'
}
const directAbilityCopy=featureEnabled('direct-ability-copy')&&wildRacers&&beginnerCopy
if(directAbilityCopy){
 // Keep the turn limit, end-of-turn timing and definition of passing.
 for(const id of [2,3,5,9,10,11,14,15,19,21])abilityTiming[id]=''
 Object.assign(wildHints,{
  7:'Bump the first player you pass back 1, then slide 2',
  9:'Roll 1 or 2 to kick a player back 3 tiles',
  10:'Gain 1 tile per player you push',
  19:'Regular tile · use a random item',
  21:'Bounce forward instead of moving back'
 })
 timingHelp['When passed']='A player must start behind you and move ahead of you. Landing beside you doesn’t count.'
}
function skillTiming(id){
 return hasAbility(id)?abilityTiming[id]??'After rolling':''
}
function timingKeyword(id,suffix=''){
 const label=skillTiming(id)
 if(!label)return ''
 return `<button type="button" class="skillWhen" aria-label="${label}" aria-controls="effectHelp" aria-expanded="false" data-help="${timingHelp[label]}">${label}</button>${suffix}`
}
function skillSummary(id){
 const timing=skillTiming(id)
 return (timing?timing+' · ':'')+racers[id][2]
}
// One example roll per character. Classic and animated previews share the engine result.
const exampleRolls={
 1:[3,'Roll'],7:[4,'Even roll','Even'],8:[3,'Alone'],9:[2,'Low roll'],11:[3,'3 tiles behind'],
 13:[6,'First roll','First roll · +4'],14:[2,'Turn 3','Turn 3 · +2'],15:[5,'High roll'],16:[3,'Odd roll','Odd']
}
// Positions are local to the preview. Pauses separate the landing from the reaction.
const scenePreviews=featureEnabled('ability-scenes')
const previewRoutes={
 1:{title:'Player joins',result:'Both run +2',count:4,actor:[1,1,1,2,3],other:[0,1,1,2,3],impact:1},
 7:{title:'Pass a player',result:'Bump & slide',count:5,actor:[0,1,2,2,2,3,4],other:[1,1,1,1,0,0,0],impact:3},
 8:{title:'Land on Mud',result:'Jump +3',count:5,actor:[0,1,1,2,3,4],impact:1,mark:1},
 9:{title:'Roll a 1',result:'Kick back 3',count:4,actor:[1,2,2,2,2,2],other:[3,3,3,2,1,0],impact:2,mark:0},
 10:{title:'Pass a player',result:'Push +1, run +1',count:4,actor:[0,1,2,2,2,3],other:[1,1,1,1,2,2],impact:2},
 16:{title:'1 tile behind',result:'Jump +2',count:5,actor:[2,2,2,3,4],other:[0,1,1,1,1],impact:1},
 17:{title:'Roll a 3',result:'Move 2 instead',count:4,actor:[1,1,1,1],other:[0,1,2,2],impact:1,mark:3},
 18:{title:'Player passes',result:'Fly +1',count:3,actor:[1,1,1,1,2],other:[0,1,2,2,2],impact:2},
 19:{title:'Random item',result:'Boost +3',count:5,actor:[0,1,1,1,1,2,3,4],impact:3,mark:1},
 21:{title:'Land on −2',result:'Bounce +2',count:4,actor:[0,1,1,2,3],impact:1,mark:1}
}
function routeExample(id){
 const route=previewRoutes[id]
 const piece=(who,path,top)=>`<div class="routePiece ${top?'upper':''}" style="grid-column:${path.at(-1)+1}">${face({id:who})}</div>`
 const mark=id===17?'−1':id===8?mudIcon:id===9?dieFace(1):id===21?'−2':id===19?
  `<i class=pouchGift>${giftIcon}<b>?</b></i>${itemIcon('Boost')}`:''
 return demoScene(`<small class=routeLabel><span>${route.title}</span><span>${route.result}</span></small>
  <div class=routeDemo data-scene="${id}" style="--cells:${route.count}">
   ${Array.from({length:route.count},(_,i)=>`<div class=routeCell style="grid-column:${i+1}">${i===route.mark?mark:''}</div>`).join('')}
   ${piece(id,route.actor,!!route.other)}${route.other?piece(15,route.other,false):''}
  </div>`)
}
function animateRoute(track){
 const route=previewRoutes[track.dataset.scene]
 const cells=track.querySelectorAll('.routeCell')
 const stride=cells[1].getBoundingClientRect().left-cells[0].getBoundingClientRect().left
 const beat=440,delay=350,impact=delay+route.impact*beat
 const duration=beat*(route.actor.length-1)
 const pieces=track.querySelectorAll('.routePiece')
 for(const [index,piece] of pieces.entries()){
  const path=index?route.other:route.actor
  const frames=[]
  for(let i=1;i<path.length;i++){
   const dx=(path[i-1]-path[i])*stride
   const end=(path[i]-path.at(-1))*stride
   const poses=dx?hopAnimation({kind:'preview',steps:1,dx,height:piece.classList.contains('upper')?3:8,beat}).frames:
    [{offset:0,transform:'none'},{offset:1,transform:'none'}]
   for(const pose of poses)frames.push({
    offset:(i-1+pose.offset)/(path.length-1),
    transform:'translateX('+end+'px)'+(dx?' '+pose.transform:'')
   })
  }
  piece.animate(frames,{duration,delay,fill:'backwards'})
 }
 const flash=cells[route.other?route.other[route.impact]:route.mark]
 flash.animate([{background:'#ffe16a',outline:'2px solid #f4ae29'},{background:'#fffdf4',outline:'0 solid transparent'}],{delay:impact-60,duration:540})
 const [before,after]=track.previousElementSibling.children
 before.animate([{opacity:1},{opacity:0}],{delay:impact-90,duration:90,fill:'backwards'})
 after.animate([{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'scale(1)'}],{delay:impact,duration:170,fill:'backwards'})
 const gift=track.querySelector('.pouchGift')
 if(gift){
  gift.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.15)',offset:.22},{opacity:1,transform:'scale(1)',offset:.85},{opacity:0,transform:'scale(.5)'}],{delay:delay+beat,duration:2*beat})
  track.querySelector('.itemIcon').animate([{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1)'}],{delay:impact,duration:180,fill:'backwards'})
 }
}

// Each vignette shows a single legal example, independent of race state.
function skillPreview(id){
 if(scenePreviews&&wildRacers&&previewRoutes[id])return routeExample(id)
 if(scenePreviews&&id===3){
  const dice=featureEnabled('flip-pair-dice')
  const faceValue=n=>dice?dieFace(n):n
  const pairs=[1,2,3].map(n=>`<b>${faceValue(n)}<i>↕</i>${faceValue(7-n)}</b>`).join('')
  return demoScene(`<small>Flip pairs</small><div class="flipPairs${dice?' dicePairs':''}">${pairs}</div>`)
 }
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
 // Elephant pushes a target from two spaces ahead onto its own tile. Sting ends with Scorpion on the tile it just entered.
 const actorTile=id===12?2:0
 const portrait=(who,tile,moving)=>`<div class="demoPiece ${moving?'mover':'caster'}" style="grid-column:${tile+1}">${face({id:who})}</div>`
 return `<small>${leap?'Leap 1 tile':'Push back 2'}</small>
  <div class=demoTrack data-steps="${steps}"${id===12&&featureEnabled('sting-arrival')?' data-sting':''}>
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
 const track=ability.querySelector('.demoTrack,.routeDemo')
 if(!track)return
 for(const animation of (track.dataset.scene?track.parentElement:track).getAnimations({subtree:true}))animation.cancel()
 if(reducedMotion())return
 if(track.dataset.scene)return animateRoute(track)
 const steps=Number(track.dataset.steps)
 const spaces=track.querySelectorAll('.demoSpace')
 const stride=spaces[1].getBoundingClientRect().left-spaces[0].getBoundingClientRect().left
 const beat=stepDuration({kind:'hop',end:false})
 let delay=450
 if(track.hasAttribute('data-sting')){
  // Hop from the middle into the upper seat, leaving the lower seat for the target.
  const arrival=hopAnimation({kind:'preview',dx:-stride,dy:10,height:6,steps:1,beat})
  const landing=delay+arrival.duration
  track.querySelector('.caster svg').animate(arrival.frames,{delay,duration:arrival.duration,fill:'backwards'})
  track.querySelector('.demoDirection').animate([{opacity:0},{opacity:1}],{delay:landing,duration:140,fill:'backwards'})
  spaces[2].animate([{outline:'2px solid #ffe662'},{outline:'0px solid transparent'}],{delay:landing-100,duration:400})
  delay=landing+320
 }
 const {frames,duration}=hopAnimation({kind:'preview',dx:steps===1?-stride:stride,steps,beat})
 for(let i=0;i<steps;i++){
  const destination=spaces[steps===1?1:steps-1-i]
  destination.animate([{outline:'0px solid transparent'},{outline:'2px solid #ffe662',offset:.8},{outline:'1px solid #ffe662'}],
   {delay:delay+i*beat,duration:hopDuration})
 }
 track.querySelector('.mover svg').animate(frames,{duration,delay,fill:'backwards'})
}
