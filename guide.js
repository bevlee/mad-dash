function showGuide(){
 const guide=$('guide')
 if(!guide.open)guide.showModal()
 $('guideTitle').focus({preventScroll:true})
 guide.scrollTop=0
}
function guideRow(icon,title,copy){
 return `<div class=guideRow>${icon}<div>${title?`<b>${title}</b>`:''}<p>${copy}</p></div></div>`
}
function giftKeyword(){
 return effectKeyword('gift tile',directAbilityCopy?'Look for a wrapped present. You can collect an item moving forward or backward.':'Look for a wrapped present. Pass or land on it in either direction to collect a random item. You can hold one item at a time.','gift')
}
function browseItems(){
 const available=raceItems(itemNames,setupSize())
 const guide=$('guide')
 const sections=[
  ['Movement',['Feather','Backstep','Boost','Catch up']],
  ['Your rolls',['Power up','Reroll']],
  ['Defence',['Bubble','Grounded','Cleanse']],
  ['Disruption',['Honey']]
 ].map(([title,names])=>[title,names.filter(name=>available.includes(name))]).filter(([,names])=>names.length)
 const selected={character:picked}
 const concise=featureEnabled('clear-item-guide')
 const intro=beginnerCopy
  ? 'With Items on, pass or land on a '+giftKeyword()+' to collect an item. Tap Use on any turn.'
  : concise
  ? 'Pass or land on a '+effectKeyword('gift tile','Collect one item in either direction. Use it on any turn.','gift')+' to collect an item.'
  : 'Pass or land on a gift in either direction to collect one item. Use it on any turn.'
 function description(name){
  if(concise&&!directAbilityCopy&&name==='Grounded')return characterCopy('Other racers can’t move you until your next turn.')
  if(concise&&!simpleSlow&&name==='Honey')return 'Drop Honey 1 tile behind you. Whoever lands there moves 1 fewer tile next turn. Honey stacks.'
  return itemDescription(name,selected,modeId===2?{}:selectedBoard)
 }
 const disabled=n=>modeId!==2&&(!createItems.enabled||!createItems.selected.includes(n))
 const grouped=sections.flatMap(([,names])=>names)
 const extra=available.filter(n=>!grouped.includes(n))
 if(extra.length)sections.push(['Other',extra])
 guide.innerHTML=`<div class=guideHead><div class=bar><h2 id=guideTitle tabindex=-1>All items</h2><button class=plain onclick="$('guide').close()">Close</button></div><div id=guideClock role=status></div></div>
 <p class=itemIntro>${intro}</p>
 ${concise?'':`<p>${slowedTerm} · ${slowedHelp()}</p>`}
 <p>${modeId===2?'The host chooses which items are available.':picked===6?'Dragon doubles movement items except Catch up. Slowed is never doubled.':''}</p>
 ${sections.map(([title,names])=>`<section class=itemGroup><h3>${title}</h3>${names.map(n=>guideRow(itemIcon(n),effectText(n)+(disabled(n)?' <small class=offItem>Off</small>':''),effectText(description(n)))).join('')}</section>`).join('')}`
 showGuide()
}
function tourAbility(id){
 const [name,,effect]=racers[id]
 const portrait=`<span class=tourRacer>${face({id})}<b>${name}</b></span>`
 if(!hasAbility(id))return guideRow(portrait,abilities[id],effect)
 // Keep the trigger in the sentence when the effect doesn't already explain it.
 const copy=clearKickAndSlide&&(id===7||id===9&&!directAbilityCopy)
  ?skillTiming(id)+', '+effect[0].toLowerCase()+effect.slice(1)
  :id===0?'When your turn ends, push all other players back 1 tile.':skillTiming(id)==='At the end of your turn'
  ?'When your turn ends, '+effect[0].toLowerCase()+effect.slice(1)
  :effect
 const label=directAbilityCopy?'Ability':effectKeyword('Ability',(groupMovesRemoved?'':characterCopy('Each racer has a special power. '))+skillSummary(id))
 return guideRow(portrait,`<span class=tourAbilityLabel>${label}:</span> ${abilities[id]}`,abilityText(copy))
}
function explainRaceModes(){
 if(!raceHelp)return
 const guide=$('guide')
 guide.innerHTML=`<div class=bar><h2 id=guideTitle tabindex=-1>Race modes</h2><button class=plain onclick="$('guide').close()">Close</button></div>
 <h3>Single Race</h3><p>Race to the finish tile. ${characterCopy('The first racer there wins.')}</p>
 <h3>Gauntlet</h3><p>Play three races. The higher you finish in each race, the more points you earn. ${characterCopy('The racer with the most points wins.')}</p>
 <h3>Laps</h3><p>Race around a loop. Be the first to cross the finish line twice. Moving backwards across the line can cost you a lap.</p>`
 showGuide()
}
$('guide').addEventListener('cancel',e=>{
 const skip=$('tourSkip')
 if(skip?.hasAttribute('data-from-help')){
  e.preventDefault()
  skip.click()
 }
})
function rules(tour=false,fromHelp=false){
 const tutorialLabel=featureEnabled('tutorial-label')?'Tutorial':'Quick tour'
 const guide=$('guide')
 const picker=$('modal').open&&$('modal').classList.contains('picker')
 const lobby=$('modal').open&&$('modal').classList.contains('lobby')
 const playing=!picker&&!lobby
 const character=picker?picked:lobby?member(online.id).character:me.character
 const racer={character,id:character}
 const size=playing?game.players.length:lobby?online.members.length:modeId===0?soloBots+1:0
 const format=lobby?online.format:selectedFormat
 const laps=playing?game.laps:format==='laps'&&(lobby||modeId!==2)
 const gauntlet=playing?series.limit>1:format==='gauntlet'&&(lobby||modeId!==2)
 const cut=Math.ceil(size/2)
 const unknown=picker&&modeId===2
 const pool=playing?game.itemPool:unknown?itemNames:setupItems().selected
 const enabled=playing?pool.length>0:unknown||setupItems().enabled
 const board=playing?game.board:lobby?online.board:selectedBoard
 const pickups=enabled&&(unknown||Object.values(board).includes('box'))
 const showItems=beginnerCopy?pickups:enabled
 const tile=(type,label)=>`<span class="sample ${type}" aria-hidden="true">${label}</span>`
 const hero=id=>{
  const tag=id===character&&featureEnabled('character-abilities')?'<small class=characterTag>Your character</small>':''
  return guideRow(face({id}),tag+racers[id][0]+' · '+abilities[id],timingKeyword(id)+abilityText(racers[id][2]))
 }
 const distances=character===6?4:2
 const finish=size>=2?(cut===1?characterCopy('The first racer across ends the round.'):`The round ends after ${cut} ${characterCopy('racers')} finish. Everyone else ranks by distance.`):characterCopy('The round ends when half the racers finish, rounded up. The rest rank by distance.')
 const finishIcon='<span class="tile tourTile flag" aria-hidden="true"></span>'
 const finishRule=gauntlet?finish:finish.replaceAll('round ends','race ends').replaceAll('the round','the race')
 const scoring=size>=2?'<div class=pointStrip>'+Array.from({length:size},(_,i)=>`<span>#${i+1}<b>${points(size,i+1)}</b></span>`).join('')+'</div>':characterCopy('A higher finish earns more points. Check here once another racer joins for the exact scores.')
 const action=directAbilityCopy&&character===2?racers[2][2]:character===14&&beginnerCopy?racers[14][2]:character===14?'Roll 1–4. Add 0 on your first turn, 1 on your second, 2 on your third, and so on. The bonus resets each round.':character===2?'Pick a move of 1–4 tiles or roll a die for 1–6.':character===3&&scenePreviews?(directAbilityCopy?'Roll 1–6, then keep your roll or flip the die.':racers[3][2]):character===3?'Roll 1–6, then keep the roll or flip it. For example, a 2 flips to 5.':'Roll 1–6 and move forward by that many tiles.'
 const directTileHelp=featureEnabled('direct-tile-help')
 if(tour){
  const goal=laps?'Cross the line twice to win.':unknown&&!singleOnly?'The host chooses the race mode.':gauntlet?'Reach the finishing tile each round. Most points after three rounds wins.':beginnerCopy?'Be first to reach the finish.':'Reach the finish as quick as possible.'
  const turn=beginnerCopy?action:character===2?'Choose 1–4 tiles or roll a die.':character===3?'Roll a die, then keep or flip the result.':'Roll a die and move forward that many tiles.'
  const row=(icon,copy)=>`<div class=guideRow>${icon}<p>${copy}</p></div>`
  const examples=unknown?{}:cleanBoard(board,laps)
  const tiles=Object.keys(examples).map(Number)
  function preview(x){
   if(numberedFromOne&&x===(laps?20:finishTile))return finishIcon
   const t=examples[x],tone=tileTone(x,t,laps)
   const link=t?.to===undefined?'':`<svg class=tourLink viewBox="0 0 60 60" fill="none" stroke-linecap="round">
    <g transform="${t.to>x?'translate(12 51) rotate(-45)':'translate(19 29) rotate(35)'}">${linkArt(t.to>x,t.to>x?54:29,6,60,60)}</g></svg>`
   return `<span class="tile tourTile ${tone}" aria-hidden="true"><small>${tileNumber(x,laps)}</small>${link}<strong>${boardFace(x,t)}</strong></span>`
  }
  const effects=[]
  for(const type of ['up','down','mud','ladder','snake']){
   const matches=tiles.filter(x=>tileTone(x,examples[x],laps)===type)
   if(!matches.length)continue
   const x=matches.find(x=>Math.abs(examples[x])===2)??matches[0],t=examples[x]
   let copy
   if(type==='up'||type==='down'){
    const n=modifier(racer,Math.abs(t))
    copy=`Move ${t>0||ricochets(racer)?'forward':'back'} ${n} tile${n===1?'':'s'}.`
   }else if(type==='mud')copy=wildRacers&&character===8?'Jump forward 3 tiles.':effectText(mudHelp)
   else if(type==='snake'&&ricochets(racer))copy='Bounce forward by the length of the snake.'
   else copy=type==='ladder'?'Climb the ladder.':'Slide down the snake.'
   effects.push(row(preview(x),copy))
  }
  const gift=tiles.find(x=>examples[x]==='box')
  const steps=[
   row(preview(laps?20:finishTile),goal)+row(tile('gold',dieFace(5)),turn),
   effects.length&&(directTileHelp?'<p>Landing on special tiles may move your character further.</p>':beginnerCopy?'<p>Regular tiles have no extra effect. Here’s what happens when you land on a special tile.</p>':'<p>Landing on special tiles may cause additional effects.</p>')+effects.join(''),
   tourAbility(character)+
    (enabled&&pool.length&&gift!==undefined?row(preview(gift),beginnerCopy?'Pass or land on a '+giftKeyword()+' to collect an item. Tap Use on any turn.':'Pass or land on a gift to collect an item. Tap Use on any turn.'):'')+
    characterCopy('<p>Tap a tile or racer for details.</p>')
  ].filter(Boolean)
  function finishTutorial(){
   if(fromHelp&&featureEnabled('tutorial-return'))return rules()
   guide.close()
  }
  function showStep(i){
   const last=i===steps.length-1
   guide.innerHTML=`<div class=tour><div class=bar><h2 id=guideTitle tabindex=-1>${tutorialLabel} · ${i+1} of ${steps.length}</h2>
    <button class=plain id=tourSkip>Skip</button></div>
    ${steps[i]}
    <div class=tourActions>${i?'<button id=tourBack>Back</button>':''}
    <button class=primary id=tourNext>${last?'Got it':'Next'+actionArrow}</button></div></div>`
   if(i)$('tourBack').onclick=()=>showStep(i-1)
   $('tourSkip').onclick=finishTutorial
   if(fromHelp&&returnToParent)$('tourSkip').dataset.fromHelp=''
   $('tourNext').onclick=last?finishTutorial:()=>showStep(i+1)
   showGuide()
  }
  return showStep(0)
 }
 const accordions=featureEnabled('help-accordions')
 const helpLayout=featureEnabled('help-layout')
 const section=(title,body)=>`<details><summary>${title}</summary>${body}</details>`
 const topic=(icon,title,copy)=>accordions?section(title,guideRow(icon,'',copy)):guideRow(icon,title,copy)
 const heldItemHint=featureEnabled('short-item-help')?'':beginnerCopy
  ? ' A gift beside a player means they have an item.'
  : ' A gift beside a '+characterCopy('racer')+' means they’re holding an item.'
 const landingIntro=beginnerCopy
  ? (directTileHelp?'':'Regular tiles have no extra effect. ')+'Land on a + or − tile to move again. If you land on another special tile, follow its effect too.'+
    (character===5?' Frog skips the tile’s effect when leaping.'+(dryTracks?(showItems?' Gift tiles still work.':''):' '+abilityText('Honey')+(showItems?' and gift tiles still work.':' still works.')):'')
  : 'Land on a tile at the end of any move to trigger it. Follow the yellow path to your destination. A bonus move can trigger another tile.'+(character===5?' Leap Frog skips landing effects when you leap. Boxes and puddles still work.':'')
 const landing=`
 <p>${landingIntro}</p>
 ${helpLayout
  ? guideRow(tile('up','+2'),'','Move forward '+distances+' tiles.')+guideRow(tile('down','−2'),'',(beginnerCopy&&ricochets(racer)?'Bounce forward ':directAbilityCopy?'Move back ':'Move backwards ')+distances+' tiles.')
  : `<div class=tilePair>${guideRow(tile('up','+2'),'Forward',distances+' tiles')}${guideRow(tile('down','−2'),'Back',distances+' tiles')}</div>`}
 ${!unknown&&Object.values(board).includes('mud')?guideRow(tile('mud',mudIcon),'Mud',beginnerCopy&&wildRacers&&character===8?'Jump forward 3 tiles.':effectText(mudHelp)):''}`
 const otherAbilities=playable.filter(id=>id!==character).map(hero).join('')
 guide.innerHTML=`<div class=guideHead><div class=bar><h2 id=guideTitle tabindex=-1>How to play</h2><button class=plain aria-label="Close how to play" onclick="$('guide').close()">Close</button></div><div id=guideClock role=status></div></div>
 <button class=quickTour onclick="rules(true,true)">${tutorialLabel}${actionArrow}</button>
 ${topic(numberedFromOne?finishIcon:tile('check',laps?20:finishTile),'Win the game',laps?'Cross the line twice to win. Tile 20 leads to tile 1. Moving back across the line can cost you a lap.':unknown&&!singleOnly?'The host chooses Single Race, Gauntlet or Laps.':!gauntlet?'First to reach the finish wins.':'Finish higher to earn more points. Whoever has the most points after 3 rounds wins.')}
 ${topic(featureEnabled('turn-help-die')?tile('gold',dieFace(5)):face(racer),alignedGuide||accordions?'On your turn':racers[character][0]+' · Your turn',action+(helpLayout?'':' If you wait 10 seconds, the game rolls for you.')+(character===3?' You have 10 seconds to decide. If you don’t choose, you keep the roll.':''))}
 ${accordions?section('When you land',landing):'<h3>When you land</h3>'+landing}
 ${showItems?topic(tile('gold',giftIcon),beginnerCopy&&unknown?'If the host turns on Items':accordions?'Using items':unknown?'If items are on':'Items · Use on any turn',(beginnerCopy?'Pass or land on a '+giftKeyword()+' to collect a random item. Hold one at a time. Tap Use on any turn.':'Pass or land on a box in either direction to collect one item. Tap on any turn. Honey and movement items activate when you finish moving. Use it before collecting another.')+heldItemHint) :''}
 ${numberedFromOne?'':topic(tile('check','<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 22V3h14l-4 5 4 5H5"/></svg>'),gauntlet?'Round finish':'Race finish',finishRule)}
 ${featureEnabled('character-abilities')
  ? `<details><summary>Character abilities</summary>
     ${wildRacers?'<p>Each character finishes their ability before others react. Reactions happen in the order they were triggered. Seal slides before Donkey kicks back.</p>':''}
     <div class=selectedAbility aria-current=true>${hero(character)}</div>${otherAbilities}</details>`
  : `<details><summary>Your ability · ${abilities[character]}</summary>${hero(character)}</details>
     <details><summary>${characterCopy('Other racers')}</summary>${otherAbilities}</details>`}
 ${showItems?'<details><summary>'+(unknown?'Possible items':'Available items')+'</summary>'+pool.map(n=>guideRow(itemIcon(n),effectText(n),effectText(itemDescription(n,racer,unknown?{}:board)))).join('')+'</details>':''}
 ${!gauntlet?'':`<details><summary>Points by place</summary>${scoring}<p>${characterCopy('Tied racers split the points for their places equally.')}</p></details>`}
 <details><summary>Special rules</summary>
 ${numberedFromOne&&cut!==1?`<p>${finishRule}</p>`:''}
 <p>${characterCopy('Tap a tile or racer for details. Tap a crowd to pick a racer.')}</p>
 ${unknown||Object.values(board).some(t=>t?.to!==undefined)?'<p>Snakes and ladders skip straight to their destination. Landing effects still apply.</p>':''}
 <p>${directAbilityCopy?'If you land on the same tile twice in one move, its effect only happens once.':beginnerCopy?'If a move brings you back to a tile you already landed on during that move, its effect won’t repeat.':'Landing on the same tile twice ends the chain.'}</p>
 ${showItems&&beginnerCopy?'<p>Gift tiles can be used again. If you use '+(dryTracks?'':'Honey or ')+'a movement item while moving, it takes effect when you land.</p>':enabled&&!beginnerCopy?'<p>Item boxes stay active. Items reset each round. Grounded blocks a push'+(groupMovesRemoved?'':' or pull')+' if you use it before it moves you.</p>':''}
 </details>`
 if(accordions)guide.querySelector('.guideHead').classList.add('plainHeadings')
 if(helpLayout){
  const tutorial=guide.querySelector('.quickTour')
  tutorial.textContent=tutorialLabel
  guide.querySelector('.guideHead .bar button').before(tutorial)
  if(accordions)for(const panel of guide.querySelectorAll(':scope > details:nth-of-type(-n+3)'))panel.open=true
 }
 showGuide()
 updateGuideClock()
}
function updateGuideClock(){
 const inspecting=$('modal').open&&$('modal').classList.contains('racerDetails')
 if(!$('guide').open&&!inspecting)return
 const clock=inspecting?$('inspectClock'):$('guideClock')
 const text=online?.roundId!==undefined&&!game.over?
  (!online.busy&&game.current===me?'Your turn · '+Math.max(0,Math.ceil(left))+'s left · Closes at 3s':'Online race continues while you read'):''
 if(online?.roundId!==undefined&&!game.over&&!online.busy&&game.current===me&&left<=3){
  if(inspecting)closeDialog();else $('guide').close()
  return
 }
 if(clock&&clock.textContent!==text)clock.textContent=text
}
