function guideRow(icon,title,copy){
 return `<div class=guideRow>${icon}<div><b>${title}</b><p>${copy}</p></div></div>`
}
function browseItems(){
 const guide=$('guide')
 const sections=[
  ['Movement',['Feather','Backstep','Boost','Catch up']],
  ['Your rolls',['Power up','Reroll']],
  ['Defence',['Bubble','Grounded','Cleanse']],
  ['Disruption',['Honey']]
 ].map(([title,names])=>[title,names.filter(name=>itemNames.includes(name))]).filter(([,names])=>names.length)
 const selected={character:picked}
 const concise=featureEnabled('clear-item-guide')
 const intro=concise
  ? 'Pass or land on a '+effectKeyword('gift tile','Collect one item in either direction. Use it on any turn.','gift')+' to collect an item.'
  : 'Pass or land on a gift in either direction to collect one item. Use it on any turn.'
 function description(name){
  if(concise&&name==='Grounded')return 'Other racers can’t move you until your next turn.'
  if(concise&&name==='Honey')return 'Drop Honey 1 tile behind you. Whoever lands there moves 1 fewer tile next turn. Honey stacks.'
  return itemDescription(name,selected,modeId===2?{}:selectedBoard)
 }
 const disabled=n=>modeId!==2&&(!createItems.enabled||!createItems.selected.includes(n))
 const grouped=sections.flatMap(([,names])=>names)
 const extra=itemNames.filter(n=>!grouped.includes(n))
 if(extra.length)sections.push(['Other',extra])
 guide.innerHTML=`<div class=guideHead><div class=bar><h2 id=guideTitle tabindex=-1>All items</h2><button class=plain onclick="$('guide').close()">Close</button></div><div id=guideClock role=status></div></div>
 <p class=itemIntro>${intro}</p>
 ${concise?'':`<p>${slowedTerm} · ${slowedHelp()}</p>`}
 <p>${modeId===2?'The host chooses which items are available.':picked===6?'Dragon doubles movement items except Catch up. Slowed is never doubled.':''}</p>
 ${sections.map(([title,names])=>`<section class=itemGroup><h3>${title}</h3>${names.map(n=>guideRow(itemIcon(n),effectText(n)+(disabled(n)?' <small class=offItem>Off</small>':''),effectText(description(n)))).join('')}</section>`).join('')}`
 guide.showModal()
 $('guideTitle').focus({preventScroll:true})
 guide.scrollTop=0
}
function tourAbility(id){
 const [name,,effect]=racers[id]
 const portrait=`<span class=tourRacer>${face({id})}<b>${name}</b></span>`
 if(!hasAbility(id))return guideRow(portrait,abilities[id],effect)
 // Keep the trigger in the sentence when the effect doesn't already explain it.
 const copy=id===0?'When your turn ends, push all rivals back 1 tile.':skillTiming(id)==='At the end of your turn'
  ?'When your turn ends, '+effect[0].toLowerCase()+effect.slice(1)
  :effect
 const label=effectKeyword('Ability',(groupMovesRemoved?'':'Each racer has a special power. ')+skillSummary(id))
 return guideRow(portrait,`<span class=tourAbilityLabel>${label}:</span> ${abilities[id]}`,effectText(copy))
}
function rules(tour=false){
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
 const pool=playing?game.itemPool:unknown?itemNames:(lobby?online.items:createItems).selected
 const enabled=playing?pool.length>0:unknown||(lobby?online.items:createItems).enabled
 const board=playing?game.board:lobby?online.board:selectedBoard
 const tile=(type,label)=>`<span class="sample ${type}" aria-hidden="true">${label}</span>`
 const hero=id=>guideRow(face({id}),racers[id][0]+' · '+abilities[id],timingKeyword(id)+effectText(racers[id][2]))
 const distances=character===6?4:2
 const finish=size>=2?(cut===1?'The first racer across ends the round.':`The round ends after ${cut} racers finish. Everyone else ranks by distance.`):'The round ends when half the racers finish, rounded up. The rest rank by distance.'
 const finishIcon='<span class="tile tourTile flag" aria-hidden="true"></span>'
 const finishRule=gauntlet?finish:finish.replaceAll('round ends','race ends').replaceAll('the round','the race')
 const scoring=size>=2?'<div class=pointStrip>'+Array.from({length:size},(_,i)=>`<span>#${i+1}<b>${points(size,i+1)}</b></span>`).join('')+'</div>':'A higher finish earns more points. Check here once another racer joins for the exact scores.'
 const action=character===14?'Roll 1–4. Add 0 on your first turn, 1 on your second, 2 on your third, and so on. The bonus resets each round.':character===2?'Pick a move of 1–4 tiles or roll a die for 1–6.':character===3?'Roll 1–6, then keep the roll or flip it. For example, a 2 flips to 5.':'Roll 1–6 and move forward by that many tiles.'
 if(tour){
  const goal=laps?'Cross the line twice to win.':unknown?'The host chooses the race mode.':gauntlet?'Reach the finishing tile each round. Most points after three rounds wins.':'Reach the finish as quick as possible.'
  const turn=character===2?'Choose 1–4 tiles or roll a die.':character===3?'Roll a die, then keep or flip the result.':'Roll a die and move forward that many tiles.'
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
    copy=`Move ${t>0?'forward':'back'} ${n} tile${n===1?'':'s'}.`
   }else if(type==='mud')copy=effectText(mudHelp)
   else copy=type==='ladder'?'Climb the ladder.':'Slide down the snake.'
   effects.push(row(preview(x),copy))
  }
  const gift=tiles.find(x=>examples[x]==='box')
  const steps=[
   row(preview(laps?20:finishTile),goal)+row(tile('gold',dieFace(5)),turn),
   effects.length&&'<p>Landing on special tiles may cause additional effects.</p>'+effects.join(''),
   tourAbility(character)+
    (enabled&&pool.length&&gift!==undefined?row(preview(gift),'Pass or land on a gift to collect an item. Tap Use on any turn.'):'')+
    '<p>Tap a tile or racer for details.</p>'
  ].filter(Boolean)
  function showStep(i){
   const last=i===steps.length-1
   guide.innerHTML=`<div class=tour><div class=bar><h2 id=guideTitle tabindex=-1>Quick tour · ${i+1} of ${steps.length}</h2>
    <button class=plain onclick="$('guide').close()">Skip</button></div>
    ${steps[i]}
    <div class=tourActions>${i?'<button id=tourBack>Back</button>':''}
    <button class=primary id=tourNext>${last?'Got it':'Next →'}</button></div></div>`
   if(i)$('tourBack').onclick=()=>showStep(i-1)
   $('tourNext').onclick=()=>last?guide.close():showStep(i+1)
   if(!guide.open)guide.showModal()
   $('guideTitle').focus({preventScroll:true})
   guide.scrollTop=0
  }
  return showStep(0)
 }
 guide.innerHTML=`<div class=guideHead><div class=bar><h2 id=guideTitle tabindex=-1>How to play</h2><button class=plain aria-label="Close how to play" onclick="$('guide').close()">Close</button></div><div id=guideClock role=status></div></div>
 <button class=quickTour onclick="rules(true)">Quick tour →</button>
 ${guideRow(numberedFromOne?finishIcon:tile('check',laps?20:finishTile),'Win the game',laps?'Cross the line twice to win. Tile 20 leads to tile 1. Moving back across the line can cost you a lap.':unknown?'The host chooses Single Race, Gauntlet or Laps.':!gauntlet?'First to reach the finish wins.':'Finish higher to earn more points. Whoever has the most points after 3 rounds wins.')}
 ${guideRow(face(racer),racers[character][0]+' · Your turn',action+' If you wait 10 seconds, the game rolls for you.'+(character===3?' You have 10 seconds to decide. If you don’t choose, you keep the roll.':''))}
 <h3>When you land</h3>
 <p>Land on a tile at the end of any move to trigger it. Follow the yellow path to your destination. A bonus move can trigger another tile.${character===5?' Leap Frog skips landing effects when you leap. Boxes and puddles still work.':''}</p>
 <div class=tilePair>${guideRow(tile('up','+2'),'Forward',distances+' tiles')}${guideRow(tile('down','−2'),'Back',distances+' tiles')}</div>
 ${!unknown&&Object.values(board).includes('mud')?guideRow(tile('mud',mudIcon),'Mud',effectText(mudHelp)):''}
 ${enabled?guideRow(tile('gold',giftIcon),unknown?'If items are on':'Items · Use on any turn','Pass or land on a box in either direction to collect one item. Tap on any turn. Honey and movement items activate when you finish moving. Use it before collecting another. A gift beside a racer means they’re holding an item.') :''}
 ${numberedFromOne?'':guideRow(tile('check','<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 22V3h14l-4 5 4 5H5"/></svg>'),gauntlet?'Round finish':'Race finish',finishRule)}
 <details><summary>Your ability · ${abilities[character]}</summary>${hero(character)}</details>
 <details><summary>Other racers</summary>${playable.map(i=>i===character?'':hero(i)).join('')}</details>
 ${enabled?'<details><summary>'+(unknown?'Possible items':'Available items')+'</summary>'+pool.map(n=>guideRow(itemIcon(n),effectText(n),effectText(itemDescription(n,racer,unknown?{}:board)))).join('')+'</details>':''}
 ${!gauntlet?'':`<details><summary>Points by place</summary>${scoring}<p>Tied racers split the points for their places equally.</p></details>`}
 <details><summary>Special rules</summary>
 ${numberedFromOne&&cut!==1?`<p>${finishRule}</p>`:''}
 <p>Tap a tile or racer for details. Tap a crowd to pick a racer.</p>
 ${unknown||Object.values(board).some(t=>t?.to!==undefined)?'<p>Snakes and ladders skip straight to their destination. Landing effects still apply.</p>':''}
 <p>Landing on the same tile twice ends the chain.</p>
 ${enabled?'<p>Item boxes stay active. Items reset each round. Grounded blocks a push'+(groupMovesRemoved?'':' or pull')+' if you use it before it moves you.</p>':''}
 </details>`
 guide.showModal()
 $('guideTitle').focus({preventScroll:true})
 guide.scrollTop=0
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
