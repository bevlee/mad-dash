let playback=new Playback(),demo=false
function capture(msg,info={}){
 events.push({msg,actor:game.current.id,peels:[...game.peels],players:game.standings().map(p=>({...p,bag:p.bag?.slice()})),...info})
}
function announce(html){
 $('cue').innerHTML=html
}
function hop(ids,old){
 for(const id of ids){
  const token=$('track').querySelector('[data-id="'+id+'"]'),a=old.get(id)
  if(!token||!a)continue
  const b=token.getBoundingClientRect(),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
  const tile=token.closest('.tile')
  tile.style.zIndex=5
  const duration=670
  const h=Math.min(69,tile.clientHeight*.54)
  const pose=(t,lift,sx,sy)=>({offset:t,transform:`translate(${dx*(1-t)}px,${dy*(1-t)-lift}px) scale(${sx},${sy})`})
  const s=a.height/b.height
  token.animate([pose(0,0,s,s),pose(.1,-4,s*1.28,s*.68),pose(.26,h*.74,1.04,1.38),
   pose(.46,h,1.32,1.32),pose(.58,h*.95,1.28,1.28),pose(.77,h*.32,.94,1.38),
   pose(.84,-4,1.37,.68),pose(.93,4,.94,1.11),pose(1,0,1,1)],{duration})
  impact(token,frame.end?'#ffd636':'#fff6af',550,frame.end?10:5)
  tile.animate([{outline:'0px solid transparent'},{outline:'4px solid #ffe662',offset:.8},{outline:'2px solid #ffe662'}],{duration,fill:'forwards'})
 }
}
let itemChain=[]
function clearItems(){
 itemChain=[]
 $('itemStage').replaceChildren()
}
function nextFrame(){
 $('itemStage').replaceChildren()
 const old=new Map([...$('track').querySelectorAll('[data-id]')].map(el=>[+el.dataset.id,el.getBoundingClientRect()]))
 if(!online&&frame?.kind==='skill'&&!events.length)events.push({...frame,kind:'explain',msg:'',description:frame.msg})
 if(!events.length&&!online)playback.resume()
 frame=events.shift()
 if(!frame){
  if(online)return
  clearItems()
  if(game.current.place&&!game.over){game.advance();choice=null;left=10;wait=1.5}
  announce(choice===null?'':resultHTML(me.id,choice,false))
  draw()
  if(game.over){showWinner(game.standings()[0]);onRoundEnd()}
  if(demo==='finish'){
   started=false
  }else if(demo){
   const isolated=demo==='gravity'
   demo=false;started=false
   announce('')
   $('focus').innerHTML=isolated?'Gravity':'Frog is '+dizzyTerm+' · −3 next move.'

  }
  return
 }
 const {msg,kind,id,title,d,fixed,ids}=frame

 draw()
 const caster=abilityCaster(frame)
 if(caster)abilityCallout(caster)
 raceSound(frame)
 frame.time=stepDuration(frame)/1000
 const item=kind==='banana'?'Banana':kind==='clear'?'Cleanse':kind==='item'?frame.item:null
 if(item){
  const p=player(id??frame.targets[0])
  const effect=item==='Dizzy Leader'?player(frame.targets[0]).name+' · '+(frame.shielded?'Bubble popped':signedMove(-dizzyPenalty)+' next move'):itemSummary(item,p,changeMarkup)
  itemChain.push({p,item,effect})
  revealItem($('itemStage'),itemChain)
  if(kind==='banana')bananaCue(frame)
  else announce('')
  return
 }
 switch(kind){
 case 'aim':
  for(const x of new Set(frame.aims)){
   const tile=$('track').querySelector('[data-x="'+game.space(x)+'"]')
   const count=frame.aims.filter(n=>n===x).length
   tile.classList.add('peelTarget')
   tile.insertAdjacentHTML('beforeend','<span class="peelAim">×'+count+'</span>')
  }
  announce('<div class=badge><span><small>Peel targets</small>'+frame.aims.map(x=>x?'Tile '+x:'Start').join(' · ')+'</span></div>')
  break
 case 'blocked':
  showBlocks(frame.targets)
  announce('<div class=badge>'+itemIcon(frame.item||'Grounded')+msg+'</div>')
  break
 case 'peel':
  bananaCue(frame)
  break
 case 'finish':{
  const finisher=frame.players.find(q=>q.id===id)
  showWinner(finisher)
  celebrate(finisher)
  break
 }
 case 'spin':{
  const roller=frame.players.find(q=>q.id===id)
  announce(`<span>${roller.name}</span><div class="die spin" aria-label="Rolling" role=img>${rollingDie(frame.raw??roller.lastRoll,rollSides(roller))}</div>`)
  break
 }
 case 'result':
  announce(resultHTML(id,frame.base,fixed,frame.raw,frame.dizzy,frame.flipped))
  if(!fixed)$('cue').querySelector('.die').classList.add('revealed')
  break
 case 'tile':
  boardCue(frame.x,frame.targets[0],frame.delta)
  break
 case 'hop':
  if(frame.link){rideLink(frame,old);break}
  if(!$('cue').querySelector('.die')||$('cue').querySelector('.bananaDice')||frame.gravity!==undefined)announce('')
  if(frame.gravity!==undefined){
   pull(frame,old)
   break
  }
  if(frame.pushedBy!==undefined&&ids.includes(me.id)){
   const n=Math.abs(frame.to-frame.from)
   announce(`<div class=badge>${face(player(frame.pushedBy))}<span>${player(frame.pushedBy).name} pushed you back ${n} ${n===1?'tile':'tiles'}</span></div>`)
  }
  hop(ids,old);break
 case 'land':break
 case 'gravityBonus':
  gravityCount(id,frame.pulls,true)
  break
 case 'pickup':
  if(id!==me.id){
   announce(`<div class=badge>${giftIcon}<span>${player(id).name} picked up an item</span></div>`)
   break
  }
  const prize=frame.players.find(p=>p.id===id).bag[0]
  const reel=[...game.availableItems(frame.players.find(p=>p.id===id)).filter(n=>n!==prize).slice(0,3),prize]
  announce(`<div class="badge pickup"><i><span style="--steps:${reel.length-1}">${reel.map(itemIcon).join('')}</span></i><span><small>${id===me.id?'You':player(id).name} picked up</small><strong>${prize}</strong></span></div>`)
  break
 case 'skill':
  announce(`<div class="badge skillCue">${face(player(id))}<span><small>${player(id).name} · Ability</small><strong>${effectKeyword(title,skillSummary(player(id).character))}</strong></span></div>`)
  break
 case 'explain':
  if(player(id).character===4)gravityField(id,false)
  announce(`<div class=badge>${face(player(id))}<span><small>${title}${frame.targets.includes(me.id)?(me.grounded&&[0,4,10].includes(player(id).character)?' · You’re protected':' · Includes you'):''}</small>${frame.description}</span></div>`)
  break
 case 'push':
  const pushed=player(frame.targets[0])
  announce(pushed.id===me.id?`<div class=badge>${face(player(frame.actor))}<span>${player(frame.actor).name} targets you · ${changeMarkup(pushed,-(frame.distance??1))}</span></div>`:pushed.character===6?'<div class=badge>'+face(pushed)+changeMarkup(pushed,-(frame.distance??1))+'</div>':'')
  break
 case 'dizzy':
  const target=$('track').querySelector('[data-id="'+frame.targets[0]+'"]')
  const lift=liftFromPack(target)
  dizzyImpact(target)
  impact(target,'#cd93ff',lift?280:90,10,lift)
  const hit=player(frame.targets[0])
  const source=frame.sourceId===undefined?effectText(frame.source):(frame.sourceId===me.id?'Your':player(frame.sourceId).name+'’s')+' '+frame.source
  announce(`<div class="badge dizzyNotice">${face(hit)}<div><small>${frame.source?.startsWith('Tile ')?'Tile effect':frame.source==='Sting'?'Ability':'Item'}</small><div>${hit.id===me.id?'You’re':hit.name+' is'} ${dizzyTerm} · ${source}</div><div>${signedMove(-dizzyPenalty)} next move</div></div></div>`)
  break
 default:
  announce(`<div class=badge>${msg}</div>`)
 }
}
function effectKeyword(label,help){
 return `<button type="button" class="effectKeyword" aria-label="${label}" aria-controls="effectHelp" aria-expanded="false" data-help="${help}">${label}</button>`
}

// Keep a snapshot so a later hit or item can't change the displayed calculation.
let lastRollDetails=''
function resetRollDetails(){
 lastRollDetails=''
 $('lastRollButton').hidden=true
}
function openRollDetails(){
 if(!lastRollDetails)return
 const guide=$('guide')
 guide.innerHTML=`<div class=guideHead><div class=bar><h2 id=guideTitle tabindex=-1>Move details</h2><button class=plain onclick="$('guide').close()">Close</button></div><div id=guideClock role=status></div></div>${lastRollDetails}`
 guide.showModal()
 $('guideTitle').focus({preventScroll:true})
 guide.scrollTop=0
 updateGuideClock()
}
function resultHTML(id,base,fixed,raw=me.lastRoll??base,dizzy=player(id).dizzy,flipped=false){
 const p=frame?.kind==='result'?frame.players.find(q=>q.id===id):player(id)
 const character=p.character,d=turnDistance(base,p,dizzy)
 const value=flipped?7-p.lastRoll:fixed?frame?.chosen??base:raw
 const bonus=fixed||flipped?0:p.rollSkill||0
 const power=base-value-bonus
 const row=(type,label,value,help='')=>`<div class="rollLine ${type}"><div>${label}${help?`<small>${help}</small>`:''}</div><b>${value}</b></div>`
 const ability=amount=>row('ability',racers[character][0]+'’s ability · '+abilities[character],amount,skillSummary(character))
 const parts=[fixed||flipped?ability(flipped?p.lastRoll+' → '+value:value):row('base','Roll',value)]
 if(bonus)parts.push(ability(signedMove(bonus)))
 if(power>0)parts.push(row('item','Item · Power up',signedMove(power),character===6?'Double Trouble doubles the +1 bonus.':'Adds 1 tile to this move.'))
 if(dizzy)parts.push(row('status','Status · Dizzy',signedMove(-dizzyPenalty),'Applied after bonuses. Minimum 1 tile.'))
 lastRollDetails=`<div class="rollBreakdown"><div class="rollWho">${face(p)}${p.name}</div>${parts.join('')}
  <div class="rollSum">${dizzy&&base<=dizzyPenalty?'Minimum move':'Move'}${movementNumber(d)}</div></div>`
 $('lastRollButton').hidden=false
 return `<div class="rollReadout">
  <button type="button" class="rollPlayer" onclick="inspect(${id})" aria-label="View ${p.name}’s ability and effects" aria-haspopup="dialog">${face(p)}<span>${p.name}</span></button>
  <div class=die role=img aria-label="${fixed||flipped?abilities[character]:'Roll'} ${value}">${dieFace(value)}</div>
  <div class="rollArrow" aria-hidden=true>→</div>
  <button class="rollTotal" onclick="openRollDetails()" aria-haspopup="dialog" aria-label="Move ${d} tiles. Show details">${movementNumber(d)}<span>Details</span></button>
 </div>`
}
function previewRace(isolated=false){
 who=5;start(null,true)
 demo=isolated?'gravity':'turn'
 for(const p of game.players)p.x=[1,4,10,13,4,17][p.id]
 game.players.sort((a,b)=>a.id-b.id)
 game.players.forEach((p,i)=>p.i=i)
 game.turn=4
 if(!isolated){draw();play(5);return}
 // Use the same pull as the full demo, stopping before any landing reactions.
 game.current.x=12
 draw()
 game.gravity(game.current)
 const pullIndex=events.findIndex(e=>e.gravity===4)
 const landing=events[pullIndex]
 events=[{...events[0],kind:'explain',description:events[0].msg},landing]
 for(const q of landing.players)Object.assign(game.players[q.i],q)
 nextFrame()
}

function dizzyHalo(moving=false){
 return `<i class="${moving?'dizzyHalo':'dizzySymbol'}" aria-hidden="true">
  <svg viewBox="0 0 30 30">
   <circle cx="15" cy="15" r="13.5" fill="#fff7df" stroke="#553581" stroke-width="2"/>
   <path d="M21 22.5C12 28 3.5 19 7 11.5C10.8 3.6 23.5 6 23 14.5C22.6 21 13 22.5 11.7 16.5C10.8 12.2 16.8 10.8 17 15" fill="none" stroke="#65409c" stroke-width="2.7" stroke-linecap="round"/>
  </svg></i>`
}
// Roll and movement modifiers resolve in their existing frames, without a skill pause.
function abilityCaster(f){
 const p=f.players.find(q=>q.id===(f.kind==='push'||f.kind==='tile'?f.targets[0]:f.id))
 if(!p)return
 if(f.kind==='skill')return p
 if(f.kind==='result'){
  if(f.fixed||f.flipped||p.rollSkill||p.character===14)return p
  if(p.character===6&&f.base>f.raw)return p
 }
 if(p.character===6&&(f.kind==='tile'||f.kind==='push'&&!p.grounded&&!p.bubble||f.kind==='item'&&itemMoves[f.item]))return p
}
// Move the real piece without changing its grid slot or the shared seat order.
function liftFromPack(token){
 const pack=token.parentElement
 if(pack.childElementCount<3)return
 const rect=token.getBoundingClientRect(),stack=pack.getBoundingClientRect()
 if(!rect.width)return
 const size=36,scale=size/rect.width
 const dx=stack.left+stack.width/2-rect.left-rect.width/2
 const minTop=$('track').parentElement.getBoundingClientRect().top+(token.querySelector('.dizzyHalo')?32:6)
 const dy=Math.max(minTop,stack.top-10-size)-rect.top+(size-rect.height)/2
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const rest={translate:'0px 0px',scale:1},up={translate:dx+'px '+dy+'px',scale}
 const duration=stepDuration(frame),ramp=reduced?0:220/duration
 token.classList.add('lifted')
 token.style.setProperty('--unit',1/scale+'px')
 const pop=token.animate(reduced?[up,up]:[{...rest,easing:'ease-out'},{...up,offset:ramp},
  {...up,offset:1-ramp,easing:'ease-in'},rest],{duration})
 pop.onfinish=()=>token.classList.remove('lifted')
 return {dx,dy,size}
}
function abilityCallout({id,character}){
 const token=$('track').querySelector(`[data-id="${id}"]`)
 if(!token)return
 token.classList.add('casting','abilitySource')
 const board=$('track').parentElement.getBoundingClientRect()
 const rect=token.getBoundingClientRect()
 const pack=token.parentElement.getBoundingClientRect()
 const lift=liftFromPack(token)
 const tile=token.closest('.tile')
 const origin=tile.getBoundingClientRect()
 const tag=document.createElement('span')
 tag.className='abilityCallout'
 tag.setAttribute('aria-hidden','true')
 tag.textContent=abilities[character]
 tile.append(tag)
 // Keep the pointer on the caster when the label needs to shift at either edge.
 const half=tag.offsetWidth/2,center=rect.left+rect.width/2+(lift?.dx??0)
 let left=center-half,top=pack.top-tag.offsetHeight-14
 if(lift){
  const y=rect.top+rect.height/2+lift.dy
  top=y-lift.size/2-tag.offsetHeight-14
  if(top<board.top){
   const right=center<board.left+board.width/2
   tag.classList.add(right?'besideRight':'besideLeft')
   left=right?center+34:center-34-tag.offsetWidth
   top=y-tag.offsetHeight/2
  }
 }
 left=Math.max(board.left+4,Math.min(left,board.right-tag.offsetWidth-4))
 top=Math.max(board.top+3,top)
 tag.style.left=(left-origin.left-tile.clientLeft)+'px'
 tag.style.top=(top-origin.top-tile.clientTop)+'px'
 tag.style.setProperty('--tip',(center-left)+'px')
 tag.style.setProperty('--rise',(rect.top-top-tag.offsetHeight/2)+'px')
}
function hasBubble(p){return p.bubble&&!p.place}
function piece(p){
 const focus=frame?.ids||frame?.targets||[]
 const source=['skill','explain','spin','result','gravityBonus'].includes(frame?.kind)?frame.id:frame?.gravity
 const activeSkill=frame?.kind==='explain'&&source===p.id||frame?.kind==='dizzy'&&frame.sourceId===p.id&&frame.source==='Sting'
 const casting=source===p.id||activeSkill
 const selected=!casting&&frame?.kind!=='skill'&&focus.includes(p.id)
 const hasDizzy=p.dizzy&&!p.place
 const grounded=p.grounded&&!p.place
 const label=p.name+(p.id===me.id?' (you)':'')+(hasBubble(p)?' · Bubble active':'')+(grounded?' · Grounded':'')+(hasDizzy?' · Dizzy · −'+dizzyPenalty+' next move':'')
 return `<span data-id="${p.id}" class="piece ${activeSkill?'abilitySource':''} ${casting?'casting':''} ${frame?.ids?.includes(p.id)?'moving':''} ${p.id===me.id?'mine':''} ${selected?'target':''}" title="${label}" aria-label="${label}">${face(p,true)}${grounded?itemIcon('Grounded'):''}${hasDizzy?dizzyHalo(true):''}</span>`
}
function focusLine(ps,actor,done){
 // The die, item and skill overlays already identify their own actions.
 let portrait=actor,text=''
 if(!frame){
  if(done){portrait=ps[0];text=portrait.name+' · 1st this round'}
  else if(actor.id!==me.id)text=`<b>${actor.name}’s turn</b><small>${racers[actor.character][0]} · ${abilities[actor.character]}</small>`
  else if(choice!==null&&actor.retryChoice)text='<b>Reroll ready</b><small>A new roll replaces this one.</small>'
  else if(actor.dizzy)text='<b>Your turn</b><small>'+dizzyTerm+' · −'+dizzyPenalty+' this move (min 1)</small>'
  else{
   const skill=actor.character
   const hint=['Push others back 1 tile','Add 1','Choose 1–4 tiles','Keep or flip the die','Pull others closer','Leap 1 tile if you land on another player','Double movement from +/− tiles, items and pushes','Even rolls get +2',game.isAlone(actor)?'Alone · add 2':'Another player nearby · no bonus','Roll 1 or 2 to add 3','Push nearby players back 2 tiles','Add 2 if 3+ tiles behind','Make others on your tile Dizzy','Add 4 to your first roll',actor.turnMoves?'Roll 1–4 and add '+actor.turnMoves:'Roll 1–4 · next turn +1','Roll 5 or 6 to add 3','Odd rolls get +2'][skill]
   text=`<b>Your turn</b><small>${timingKeyword(skill)} · ${effectText(hint)}</small>`
  }
 }else if(frame.kind==='hop'||frame.kind==='push'||frame.kind==='land'){
  const {ids,targets,from,to,gravity,forward}=frame
  const group=ids||targets||[frame.id]
  if(group.length===1)portrait=player(group[0])
  const name=portrait.id===me.id?'You':portrait.name
  if(gravity!==undefined)text=group.length>1?'Pulled toward '+actor.name:name+' → '+actor.name
  else if(frame.kind==='push')text=name+' '+movementNumber(forward?1:-modifier(portrait,frame.distance??1))
  else text='<b>'+name+'</b> · '+movementNumber(to-from)+'<span class=routeDescription>'+moveCaption(from,to)+'</span>'
 }
 $('focus').classList.toggle('myTurn',!frame&&!done&&actor.id===me.id)
 $('focus').innerHTML=text?face(portrait)+'<span>'+text+'</span>':''
}

function boardCue(x,id,delta){
 const base=game.tile(x),doubled=delta!==base
 const tile=$('track').querySelector('[data-x="'+game.space(x)+'"]')
 const tone=delta>0?'gain':'loss'
 const change=doubled
  ? `<div class="doubleCue"><strong>${signedMove(base)}</strong>${doubleBadge(base)}<div class="doubleResult">= <b>${movementNumber(delta)}</b></div></div>`
  : `<b>${movementNumber(delta)}</b>`
 const to=Math.min(game.finish,Math.max(0,x+delta))
 announce(`<div class="boardCue tileMove ${tone}">${id===me.id?'':'<span class="cueName">'+player(id).name+'</span>'}<div class="tileReadout"><span>Tile effect</span>${change}</div><span class="routeDescription">${moveCaption(x,to)}</span></div>`)
 tile.classList.add('triggered',tone)
 const number=$('cue').querySelector(doubled?'.doubleCue strong':'.boardCue b')
 const a=tile.querySelector('strong').getBoundingClientRect(),b=number.getBoundingClientRect()
 const dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
 number.animate([
  {transform:`translate(${dx}px,${dy}px) scale(.48)`},
  {transform:`translate(${dx}px,${dy-12}px) scale(1.15)`,offset:.32},
  {transform:'scale(1.38)',offset:.78},
  {transform:'scale(.96)',offset:.91},
  {transform:'none'}
 ],{duration:980,easing:'ease-in-out'})
}

function gravityField(id,release,old){
 const source=$('track').querySelector('[data-id="'+id+'"]')
 const tile=source.closest('.tile')
 tile.classList.add('gravitySource')
 source.classList.add('anchor')
 const b=source.getBoundingClientRect()
 const lift=Math.round(tile.clientHeight*.29)
 const raised=`translateY(-${lift}px) scale(1.29)`
 if(!release){
  source.animate([{transform:'none'},{transform:'translateY(3px) scale(1.26,.66)',offset:.14},
   {transform:`translateY(-${lift+9}px) scale(1.38)`,offset:.72},{transform:raised}],
   {duration:890,fill:'forwards',easing:'ease-in-out'})
 }else{
  // Preserve Bear's lifted position even if someone lands on his tile.
  const pose=relativePose(old.get(id),b)
  source.animate([{transform:pose},{transform:pose,offset:.74},{transform:'translateY(3px) scale(1.31,.68)',offset:.93},{transform:'none'}],
   {duration:1900,easing:'linear'})
 }
 // A separate layer keeps the full field visible behind all racers, even on shared tiles.
 const board=$('track').getBoundingClientRect()
 const center=release?old.get(id):b
 const cx=center.left+center.width/2-board.left
 const cy=center.top+center.height/2-board.top-(release?0:lift)
 const field=document.createElement('div')
 field.className='vortex'
 field.setAttribute('aria-hidden','true')
 field.style.left=cx+'px'
 field.style.top=cy+'px'
 field.style.width=Math.min(board.width*.38,tile.clientHeight*1.7)+'px'
 $('track').append(field)
 const duration=release?1660:2650
 field.animate([{opacity:release?1:0},{opacity:1,offset:.25},{opacity:1,offset:.82},{opacity:release?0:1}],{duration,fill:'both'})
 // Vertical strokes belong to the source alone.
 for(const [i,x] of [18,28,39,50,61,72,82].entries()){
  const beam=document.createElement('i')
  beam.style.left=x+'%'
  field.append(beam)
  beam.animate([{transform:'translateY(20%) scaleY(.12)',opacity:0},
   {transform:'translateY(-50%) scaleY(1)',opacity:1,offset:.48},
   {transform:'translateY(-135%) scaleY(.22)',opacity:0}],
   {duration:release?550:790,delay:-i*277,iterations:Infinity})
 }
 // Keep the connecting marks inside the board, even for edge tiles.
 for(const racer of (release?frame.ids:frame.targets)){
  const r=release?old.get(racer):$('track').querySelector('[data-id="'+racer+'"]').getBoundingClientRect()
  const x=r.left+r.width/2-board.left,y=r.top+r.height/2-board.top
  const dx=cx-x,dy=cy-y,length=Math.hypot(dx,dy)
  const gap=Math.min(length*.31,r.width*.52+6)
  const end=Math.min(length*.39,(release?center.width:b.width*1.29)*.5+9)
  if(length<36)continue
  const rail=document.createElement('div')
  rail.className='stream'
  rail.setAttribute('aria-hidden','true')
  rail.style.cssText=`left:${x}px;top:${y}px;width:${length-gap-end}px;transform:rotate(${Math.atan2(dy,dx)}rad) translateX(${gap}px)`
  rail.innerHTML='<b></b><b></b><b></b><i></i>'
  $('track').append(rail)
  rail.animate([{opacity:release?1:0},{opacity:1,offset:.18},{opacity:1,offset:.76},{opacity:release?0:1}],
   {duration:release?480:2000,delay:release?0:650,fill:'both'})
  rail.lastChild.animate([{left:'0%',opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.86},{left:'100%',opacity:0}],
   {duration:release?530:940,delay:release?0:650,iterations:2,fill:'both',easing:'ease-in'})
 }
 if(release)impact(source,'#ff86df',1700,10)
}
function relativePose(a,b){
 return `translate(${a.left+a.width/2-b.left-b.width/2}px,${a.top+a.height/2-b.top-b.height/2}px) scale(${a.width/b.width},${a.height/b.height})`
}
function showBlocks(ids){
 for(const id of ids){
  const token=$('track').querySelector('[data-id="'+id+'"]')
  if(!token)continue
  token.closest('.tile').style.zIndex=6
  token.insertAdjacentHTML('beforeend','<span class="shieldHit"><svg viewBox="0 0 40 46"><path d="M20 2L38 9V21Q37 36 20 44Q3 36 2 21V9Z" fill="#6deaff" stroke="#133f50" stroke-width="3"/><path d="M11 22L18 29L30 15" fill="none" stroke="#133f50" stroke-width="4"/></svg><b>BLOCKED</b></span>')
  impact(token,'#50dcff',160,8)
 }
}
function gravityCount(id,total,final=false){
 const values=final?[total]:Array.from({length:total},(_,i)=>i+1)
 const steps=values.map(n=>`<span><small>${n} pulled</small>Gravity ${movementNumber(Math.min(n,3))}${n>=3?' (max)':''}</span>`)
 announce(`<div class=badge>${face(player(id))}<div class="pullCount ${final?'final':''}">${steps.join('')}</div></div>`)
 if(final)return
 // Match the shared pull timeline, including clients seeking into this frame.
 const delay=Math.min(250,1100/total)
 $('cue').querySelectorAll('.pullCount span').forEach((el,i)=>{
  el.animate([{opacity:1},{opacity:1}],{delay:580+i*delay,duration:delay,fill:i===total-1?'forwards':'none'})
 })
}
function pull(frame,old){
 if(frame.ids.includes(me.id)){
  const source=player(frame.gravity)
  const forward=frame.forwardIds?.includes(me.id)
  announce(`<div class=badge>${face(source)}<span>${source.name} pulled you ${forward?'forward':'back'} 1 tile</span></div>`)
 }else gravityCount(frame.gravity,frame.ids.length)
 showBlocks(frame.blocked||[])
 gravityField(frame.gravity,true,old)
 const center=old.get(frame.gravity)
 for(const id of frame.ids){
  const el=$('track').querySelector('[data-id="'+id+'"]')
  const tile=el.closest('.tile')
  tile.style.zIndex=3
  tile.classList.add('pulling')
  const a=old.get(id),b=el.getBoundingClientRect()
  const x=center.left+center.width/2-a.left-a.width/2,y=center.top+center.height/2-a.top-a.height/2
  const length=Math.hypot(x,y)||1
  // Drift toward the source, accelerate along the track, then settle.
  const pose=(offset,t,drift,stretch)=>({
   offset,transform:relativePose({
    left:a.left+(b.left-a.left)*t+x/length*drift,
    top:a.top+(b.top-a.top)*t+y/length*drift,
    width:a.width+(b.width-a.width)*t,height:a.height+(b.height-a.height)*t
   },b)+' scale('+stretch+')'
  })
  const horiz=Math.abs(b.left-a.left)>Math.abs(b.top-a.top)
  // Start aimed toward the source, then follow the actual step around corners.
  const toward=Math.atan2(y,x)
  const step=Math.atan2(b.top+b.height/2-a.top-a.height/2,b.left+b.width/2-a.left-a.width/2)
  const turn=Math.atan2(Math.sin(step-toward),Math.cos(step-toward))
  const lines=document.createElement('i')
  lines.className='speedLines'
  lines.setAttribute('aria-hidden','true')
  lines.innerHTML='<b></b><b></b><b></b>'
  el.append(lines)
  const trail=(offset,angle,size,opacity)=>({offset,opacity,transform:`rotate(${angle}rad) scaleX(${size})`})
  lines.animate([trail(0,toward,0,0),trail(.15,toward,0,0),trail(.29,toward,.94,1),trail(.58,toward,1,1),
   trail(.74,toward+turn,1.1,1),trail(.86,toward+turn,1.12,1),trail(.98,toward+turn,.4,0)],{duration:1800,fill:'both'})
  el.animate([pose(0,0,0,1),pose(.38,.035,8,1.12),pose(.59,.11,14,1.21),
   pose(.72,.25,14,1.22),pose(.81,.71,6,horiz?'1.58,.71':'.71,1.58'),
   pose(.87,1.12,0,horiz?'.7,1.34':'1.34,.7'),pose(.95,.96,0,1),pose(1,1,0,1)],
   {duration:1800})
  impact(el,'#ff93df',1510,6)
  tile.animate([{boxShadow:'0 0 0 0 #ffa2d400'},{boxShadow:'0 0 0 5px #ffa2d4'},{boxShadow:'0 0 0 0 #ffa2d400'}],{delay:1450,duration:400})
 }
}

// Short radial marks make contact legible without shaking the whole board.
function impact(token,color,delay,count,lift){
 const tile=token.closest('.tile')
 const mark=document.createElement('span')
 mark.className='impact'
 mark.setAttribute('aria-hidden','true')
 const pack=token.parentElement
 mark.style.left=pack.offsetLeft+token.offsetLeft+token.offsetWidth/2+'px'
 mark.style.top=pack.offsetTop+token.offsetTop+token.offsetHeight/2+'px'
 if(lift)mark.style.translate=lift.dx+'px '+lift.dy+'px'
 tile.append(mark)
 for(let n=0;n<count;n++){
  const ray=document.createElement('i')
  ray.style.background=color
  mark.append(ray)
  const angle=n*360/count+18
  const distance=(lift?.size??token.offsetWidth)*.56
  const pose=(d,scale,opacity)=>({transform:`rotate(${angle}deg) translateX(${d}px) scaleX(${scale})`,opacity})
  ray.animate([pose(distance,.25,0),pose(distance+4,1,1),pose(distance+19,.35,0)],{duration:340,delay,fill:'both'})
 }
}

function statusIcons(q){
 if(q.place||game.over)return ''
 const icons=[]
 function add(label,icon,help){
  icons.push(`<button type=button class=statusHelp aria-label="${label}" aria-controls="effectHelp" aria-expanded=false data-help="${help}">${icon}</button>`)
 }
 if(q.dizzy)add('Dizzy',dizzyHalo(),dizzyHelp())
 if(q.bubble)add('Bubble',itemIcon('Bubble'),bubbleDescription(game.board))
 if(q.reroll)add('Reroll',itemIcon('Reroll'),items.Reroll)
 if(q.grounded)add('Grounded',itemIcon('Grounded'),items.Grounded)
 if(q.power)add('Power up',itemIcon('Power up'),'+'+modifier(q,1)+' movement each turn. '+countText(q.power,'turn')+' left.')
 if(q.bag?.length)add('Holding an item',giftIcon,'This racer can use their item on any turn.')
 return icons.length?'<div class=statusIcons>'+icons.join('')+'</div>':''
}

// Use the displayed frame's turn owner, even during another racer's item.
const renderTurnStrip=(()=>{
 const strip=$('turnStrip'),queue=$('turnQueue'),now=$('turnNow')
 const prev=$('turnPrev'),next=$('turnNext'),find=$('turnMe'),expand=$('turnAll')
 let currentId=null,expanded=false,flashTimer
 function edges(){
  prev.disabled=queue.scrollLeft<1
  next.disabled=queue.scrollLeft+queue.clientWidth>=queue.scrollWidth-1
 }
 function fit(){
  if(strip.hidden||!strip.clientWidth)return
  const count=queue.childElementCount
  const width=strip.clientWidth
  const size=width<=470?52:64
  const tools=now.offsetWidth+find.offsetWidth+expand.offsetWidth
  const gap=parseFloat(getComputedStyle(strip).columnGap)
  const fits=width-tools-gap*(find.hidden?2:3)>=count*size
  prev.hidden=next.hidden=expanded||fits
  const slots=Math.max(1,Math.min(count,Math.floor(queue.clientWidth/size)))
  queue.style.setProperty('--turn-slot',100/slots+'%')
  edges()
 }
 function scrollToTurn(index){
  const child=queue.children[Math.max(0,Math.min(index,queue.childElementCount-1))]
  if(!child||expanded)return
  queue.scrollTo({left:child.offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 function stepBy(delta){
  const width=queue.firstElementChild?.getBoundingClientRect().width
  if(width)scrollToTurn(Math.round(queue.scrollLeft/width)+delta)
 }
 function toggle(open){
  expanded=open
  strip.classList.toggle('expanded',open)
  expand.setAttribute('aria-expanded',String(open))
  expand.setAttribute('aria-label',open?'Collapse turn order':'Show all turns')
  expand.querySelector('span').textContent=open?'Less':'All'
  queue.scrollLeft=0
  fit()
 }
 prev.onclick=()=>stepBy(-1)
 next.onclick=()=>stepBy(1)
 expand.onclick=()=>toggle(!expanded)
 queue.onscroll=edges
 queue.onkeydown=e=>{
  if(expanded||e.altKey||e.ctrlKey||e.metaKey)return
  switch(e.key){
   case 'Home':scrollToTurn(0);break
   case 'End':scrollToTurn(queue.childElementCount-1);break
   case 'ArrowLeft':stepBy(-1);break
   case 'ArrowRight':stepBy(1);break
   default:return
  }
  e.preventDefault()
 }
 find.onclick=()=>{
  const mine=queue.querySelector('.turnSelf')
  scrollToTurn(mine?Array.from(queue.children).indexOf(mine):0)
  const target=mine||now
  clearTimeout(flashTimer)
  target.classList.add('turnFound')
  flashTimer=setTimeout(()=>target.classList.remove('turnFound'),1600)
 }
 new ResizeObserver(fit).observe(strip)
 return function(players,actor,user,done){
  strip.hidden=!!(done||demo||!actor)
  if(strip.hidden){currentId=null;return}
  const upcoming=players.filter(q=>!q.place&&q.id!==actor.id)
  const distance=q=>(q.i-actor.i+players.length)%players.length
  upcoming.sort((a,b)=>distance(a)-distance(b))
  const key=JSON.stringify([user.id,!!user.place,...[actor,...upcoming].map(q=>[q.id,q.character,q.name])])
  if(currentId!==null&&strip.dataset.view===key)return
  const portrait=q=>face(q,true)+'<b>'+(q.id===user.id?'You':q.name)+'</b>'
  if(currentId!==actor.id){
   now.classList.remove('turnFound')
   queue.scrollLeft=0
  }
  const pinned='<small>Now</small>'+portrait(actor)
  if(now.dataset.view!==pinned){now.innerHTML=pinned;now.dataset.view=pinned}
  queue.innerHTML=upcoming.map(q=>`<div class="turnRacer ${q.id===user.id?'turnSelf':''}" title="${q.name}">${portrait(q)}</div>`).join('')
  find.hidden=!!user.place
  find.innerHTML=face(user,true)+'Me'
  strip.dataset.view=key
  if(currentId===null)toggle(false)
  else fit()
  currentId=actor.id
 }
})()

function renderScores(players,actor,done){
 refreshEffects(players)
 const previous=series.rounds.length?series.results():[]
 $('heading').textContent=series.limit===1?'Standings':done?'Round results':demo?'Standings':'Round '+(series.rounds.length+1)+' of '+series.limit
 const finished=players.filter(q=>q.place).length
 const remaining=game.cut-finished
 const ranked=players.some(q=>q.x>0||q.place)
 $('scoreInfo').textContent=done?(series.limit===1?'Final places':'Round points'):remaining<=0?'Race complete':finished===0?(game.cut===1?'First finisher ends the race':'First '+game.cut+' finishers end the race'):remaining===1?'1 more finisher ends the race!':remaining+' more finishers end the race'
 $('scoreInfo').classList.toggle('urgent',!done&&remaining===1&&finished>0)
 const rows=players.map(q=>{
  const seat=member(q.id)
  const status=!seat?'':seat.bot||seat.auto?' · Bot':!seat.online?' · Away':online.host===q.id?' · Host':''
  const state=q.place?'Finished':positionLabel(q)
  const score=series.limit===1?'':done?'+'+fmt(q.score)+' pts':previous.length?fmt(previous.find(v=>v.id===q.id).total)+' pts<small>Overall</small>':''
  return `<div class="row ${q.id===me.id?'mine':''} ${!done&&q.id===actor.id?'active':''} ${q.place===1?'winner':''}">
   <button class=racerInfo onclick="inspect(${q.id})" title="View ${q.name}’s ability and effects">
    <small>${ranked?q.rank:''}</small>${face(q)}<span>${q.name}${q.id===me.id?' · You':''}<small>${state}${status}</small></span>
   </button>${statusIcons(q)}${score?'<b class=score>'+score+'</b>':''}</div>`
 }).join('')
 if($('list').dataset.rows!==rows){
  $('list').innerHTML=rows
  $('list').dataset.rows=rows
 }
}
function actionHeading(prompt,automatic='Auto-roll'){
 return `<div class=actionHeading><b id=actionPrompt>${prompt}</b><small class=turnTimer>${automatic} in <span id=timer></span></small></div>`
}
function diePips(n){
 const corners=[[6,6],[18,18]],others=[[6,18],[18,6]]
 const dots=[]
 if(n>=2)dots.push(...corners)
 if(n>=4)dots.push(...others)
 if(n%2)dots.push([12,12])
 if(n===6)dots.push([6,12],[18,12])
 return dots.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.35" fill="currentColor"/>`).join('')
}
function dieFace(n){
 return `<svg class=dieFace viewBox="0 0 24 24" aria-hidden="true">${diePips(n)}</svg>`
}
// Cosmetic faces only. The last frame always matches the committed die.
function rollingDie(n,sides=6){
 const offsets=sides===4?[2,1,3,0,2,3,1,0]:[3,1,5,2,4,1,3,0]
 const strip=offsets.map((offset,i)=>`<g transform="translate(0 ${24*(i-7)})">${diePips((n-1+offset)%sides+1)}</g>`).join('')
 return `<svg class="dieFace pipCycle" viewBox="0 0 24 24" aria-hidden="true"><g>${strip}</g></svg>`
}
function rollButton(){
 const sides=rollSides(me)
 return `<button class="primary rollAction" onclick="roll()" aria-label="Roll a random number from 1 to ${sides}"><svg class=randomDie viewBox="0 0 40 42" aria-hidden="true">
  <g stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
   <path fill="white" d="M20 2 38 11V31L20 40 2 31V11Z"/>
   <path fill="#dce4ff" d="M20 20 38 11V31L20 40Z"/><path fill="#fff9dc" d="M2 11 20 20V40L2 31Z"/>
  </g>
  <g fill="currentColor"><ellipse cx="20" cy="11" rx="3" ry="2"/>
   <g transform="translate(11 25) skewY(26)"><circle cx="-4" cy="-4" r="2"/><circle r="2"/><circle cx="4" cy="4" r="2"/></g>
   <g transform="translate(29 25) skewY(-26)"><circle cx="-4" cy="-5" r="2"/><circle cx="4" cy="-5" r="2"/><circle r="2"/><circle cx="-4" cy="5" r="2"/><circle cx="4" cy="5" r="2"/></g>
  </g></svg><small>Roll 1–${sides}</small></button>`
}
function landingLabel(user,distance){
 const x=game.space(Math.min(game.finish,user.x+distance))
 if(user.x+distance>=game.finish)return 'Finish'
 const t=game.tile(x)
 let effect=''
 if(game.peels.includes(x)||t==='dizzy')effect='Dizzy'
 else if(t==='box'&&!user.bag?.length)effect='Item box'
 else if(t?.to!==undefined)effect=t.to>x?'Ladder':'Snake'
 else if(typeof t==='number')effect=signedMove(t)
 return (game.laps&&!x?'Lap line':'Tile '+x)+(effect?' · '+effect:'')
}
function highlightSteady(){
 $('track').querySelector('.steadyTarget')?.classList.remove('steadyTarget')
 const button=$('turnControls').querySelector('.steadyMoves button:hover')||
  $('turnControls').querySelector('.steadyMoves button:focus-visible')
 if(button)$('track').querySelector('[data-x="'+button.dataset.target+'"]')?.classList.add('steadyTarget')
}
function steadyControls(user){
 const buttons=[1,2,3,4].map(steps=>{
  const distance=turnDistance(game.steady(steps),user)
  const target=game.space(Math.min(game.finish,user.x+distance))
  return `<button data-target="${target}" onpointerenter="highlightSteady()" onpointerleave="highlightSteady()" onfocus="highlightSteady()" onblur="highlightSteady()" onclick="useSteady(${steps})" aria-label="Steady ${steps}, move ${distance} without rolling. ${landingLabel(user,distance)}">${dieFace(steps)}<small>${game.laps&&!target?(user.x+distance>=40?'Finish':'Lap 2'):'Tile '+target}</small></button>`
 }).join('')
 return `<div class="move charlieActions" role=group aria-labelledby=actionPrompt>
  ${actionHeading('Choose a move or roll')}
  <div class=steadyMoves role=group aria-label="Steady">${buttons}</div>
  <span class=actionOr>or</span>${rollButton()}
 </div>`
}
function daneControls(user){
 const keep=turnDistance(choice,user),flip=turnDistance(flippedRoll(user),user)
 const option=(isFlip,d)=>{
  const n=isFlip?7-user.lastRoll:user.lastRoll
  return `<button class="${isFlip?'':'primary'}" onclick="${isFlip?'play(flippedRoll(me))':'roll()'}">
   ${dieFace(n)} ${isFlip?'Flip to':'Keep'} ${n}
   <small>${d!==n?'Move '+d+' · ':''}${landingLabel(user,d)}</small></button>`
 }
 if(keep===flip)return actionHeading('Both move '+keep,'Auto-keep')+option(false,keep)
 return actionHeading(user.retryChoice?'Keep, flip or reroll?':'Keep or flip?','Auto-keep')+option(false,keep)+option(true,flip)
}
function renderItemSlot(user){
 const slot=$('itemSlot'),button=$('useItemButton'),detail=$('itemDetail')
 slot.hidden=!user.bag||!!user.place||game.over||!!demo
 if(slot.hidden)return
 const item=user.bag[0]
 const leader=item==='Dizzy Leader'?game.active()[0]:null
 const locked=item==='Bubble'&&user.bubble||item==='Reroll'&&user.reroll||item==='Cleanse'&&!user.dizzy||item==='Grounded'&&user.grounded
 const disabled=!item||locked||!!online&&!online.connected
 const summary=!item?'':locked?(item==='Cleanse'?'Use when Dizzy':'Already active'):
  item==='Banana'?'Throw 3 peels behind you. Land on one to become '+dizzyTerm+'.':
  leader?leaderPreview(leader,user):itemSummary(item,user,changeMarkup)
 const copy=`<b><span class=itemLabel>Item:</span> ${item?effectText(item):'Empty'}</b> <span>${leader?face(leader):''}${item==='Bubble'||item==='Cleanse'?effectText(summary):summary}</span>`
 if(detail.dataset.copy!==copy){
  detail.innerHTML=copy
  detail.dataset.copy=copy
 }
 slot.classList.toggle('selfHit',leader?.id===user.id)
 button.title=item?itemDescription(item,user):'Empty item slot'
 if(button.dataset.item!==(item||'')){
  button.dataset.item=item||''
  $('itemTiming').textContent=item==='Cleanse'?'Use before rolling or choosing your move.':item==='Grounded'?'Use before the push or pull begins.':item?'Use on any turn.':''
  button.innerHTML=item?itemIcon(item)+'<span>Use</span>':giftIcon
  button.setAttribute('aria-label',item?'Use '+item:'Empty item slot')
  button.classList.toggle('freshItem',!!item&&frame?.kind==='pickup'&&frame.id===me.id)
 }
 button.disabled=disabled
}
function turnControlsHTML(user){
 if(user.character===2&&choice===null)return steadyControls(user)
 let actions
 if(choice===null)actions=actionHeading('Your turn')+rollButton()
 else{
  actions=user.character===3?daneControls(user):actionHeading('Keep or reroll?','Auto-keep')+`<button class=primary onclick="roll()">Keep ${turnDistance(choice,user)}</button>`
  if(user.retryChoice)actions+='<button onclick="roll(true)">Reroll</button>'
 }
 return `<div class="move turnActions" role=group aria-labelledby=actionPrompt>${actions}</div>`
}
function showWinner(q){
 const name=q.id===me.id?'You':q.name
 const heading=q.place===1?name+' · 1st place!':name+' · #'+q.place
 announce(`<div class="badge podium">${face(q)}<span><small>${game.laps?'2 laps complete':series.limit===1?'Race complete':'+'+fmt(q.score)+' pts'}</small>${heading}</span></div>`)
}
function celebrate(q){
 const layer=$('confetti')
 layer.replaceChildren()
 const final=document.querySelector('.finalTable .top')
 const rect=(final||$('track').querySelector(game.laps?'[data-x="0"]':'[data-x="20"]')).getBoundingClientRect()
 const token=final||$('track').querySelector('[data-id="'+q.id+'"]')
 token.animate([{transform:'none'},{transform:final?'scale(1.04)':'translateY(-24px) rotate(-14deg) scale(1.32)'},{transform:'none'}],{duration:650})
 const colors=['#ffcd34','#20dab6','#ff638b','#ae8aff','#4abefa','#fffad1']
 for(let i=0;i<(q.place===1?78:32);i++){
  const bit=document.createElement('i')
  bit.style.background=colors[i%colors.length]
  bit.style.left=rect.left+rect.width/2+'px'
  bit.style.top=rect.top+rect.height*.55+'px'
  layer.append(bit)
  const dx=(Math.random()-(final ? .5 : .75))*Math.min(innerWidth,930),rise=70+Math.random()*200
  const poses=Array.from({length:21},(_,j)=>{
   const t=j/20
   return {transform:`translate(${dx*t}px,${-rise*4*t*(1-t)+440*t*t}px) rotate(${t*(540+37*i)}deg) scaleY(${Math.cos(t*14)})`,opacity:Math.min(1,5*(1-t))}
  })
  const anim=bit.animate(poses,{duration:1200+Math.random()*580,delay:Math.random()*125,fill:'both'})
  anim.onfinish=()=>bit.remove()
 }
}
function previewFinish(){
 who=5;start(null,true)
 demo='finish'
 const ids=[5,0,1,3,2,4]
 game=new Race(ids,Math.random,capture)
 series=new Series(ids,1)
 me=game.current
 game.players.forEach((p,i)=>p.x=[18,19,18,15,12,9][i])
 draw()
 for(let i=0;i<3;i++){
  game.move(game.current,3)
  game.advance()
 }
 nextFrame()
}
const peelIcon=`<svg class="peel" viewBox="0 0 36 32" role="img" aria-label="Banana peel"><title>Banana · Land here to get dizzy</title>
 <g stroke="#27312a" stroke-width="2" stroke-linejoin="round" fill="#ffdb32">
 <path d="M15 3h6l-1 6q1 11 13 11-3 7-13 2-9 6-18 0 13-3 14-13z"/>
 <path d="M17 15q1 10-7 13 13 4 12-12" fill="#fff29b"/>
 <path d="M15 4h6" stroke-width="3"/></g></svg>`
function bananaCue(f){
 const rolling=f.kind==='banana'
 const dice=f.dice.map((d,i)=>`<div class="die ${rolling?'spin':''} ${!rolling&&i!==f.index?'dim':''}" role=img aria-label="Die ${d}">${rolling?rollingDie(d):dieFace(d)}</div>`).join('')
 announce(`<span>${rolling?player(f.id).name:f.msg}</span><div class=bananaDice>${dice}</div>`)
 if(rolling){f.time=1.25;return}
 const tile=x=>$('track').querySelector('[data-x="'+game.space(x)+'"]')
 const target=tile(f.to)
 target.classList.add('peelTarget')
 const throwing=f.from===f.origin
 f.time=throwing?1.05:.65
 const origin=tile(f.from).querySelector(throwing?'[data-id="'+f.id+'"]':'.peel')||tile(f.from)
 const a=origin.getBoundingClientRect()
 // Animate in board coordinates so the arc stays attached when the page scrolls.
 const flying=f.fellOff||f.bounce
 if(flying)target.insertAdjacentHTML('beforeend',peelIcon)
 const peel=flying?target.lastElementChild:target.querySelector('.peel')
 peel.classList.add('inFlight')
 target.style.zIndex=6
 const b=peel.getBoundingClientRect()
 const dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
 const height=throwing?65:31
 const poses=Array.from({length:13},(_,i)=>{
  const t=i/12,arc=4*t*(1-t)
  return {transform:`translate(${dx*(1-t)}px,${dy*(1-t)-height*arc}px) rotate(${(t-1)*(throwing?360:90)}deg) scale(${1+arc*.55})`}
 })
 poses.push({transform:'scale(1.25,.74)'},!f.fellOff?{transform:'none'}:{transform:'translate(-18px,30px) scale(.4)',opacity:0})
 peel.animate(poses,{duration:throwing?740:410,fill:'forwards'})
}

let lastTurn=null
function showChime(){
 $('chime').setAttribute('aria-pressed',soundOn)
 $('chime').title=soundOn?'Mute sound effects':'Enable sound effects'
 $('chime').innerHTML=`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l6-5v16l-6-5H3Z"/>${soundOn?'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`
}
showChime()
function notifyTurn(){
 if(lastTurn===game.moves)return
 lastTurn=game.moves
 if(online)$('guide').close()
 playEffect('turn',.36)
}

function setupEffectHelp(){
 const help=document.createElement('div')
 help.id='effectHelp'
 help.hidden=true
 help.setAttribute('role','region')
 const trigger='.doubleBadge,.statusHelp,.dizzyTerm,.skillWhen,.effectKeyword'
 help.innerHTML='<button type="button" aria-label="Close explanation">×</button><b>Double Trouble</b><p></p><div></div>'
 document.body.append(help)
 let source,pinned=false
 function close(){
  source?.setAttribute('aria-expanded','false')
  source=null
  pinned=false
  help.hidden=true
 }
 function show(button,pin=false){
  if(pinned&&!pin)return
  close()
  source=button
  pinned=pin
  button.setAttribute('aria-expanded','true')
  const n=Number(button.dataset.base)
  const dialog=button.closest('dialog')
  if(help.parentElement!==(dialog||document.body))(dialog||document.body).append(help)
  const status=button.matches('.dizzyTerm')?dizzyHelp():button.dataset.help
  const label=status?button.getAttribute('aria-label'):'Double Trouble'
  help.setAttribute('aria-label',label)
  help.querySelector('b').textContent=label
  help.querySelector('p').textContent=status?'':signedMove(n)+' × 2 = '+signedMove(2*n)+' tiles'
  help.querySelector('div').textContent=status||racers[6][2]
  help.hidden=false
  const r=button.getBoundingClientRect()
  help.style.left=Math.max(8,Math.min(innerWidth-help.offsetWidth-8,r.left+(r.width-help.offsetWidth)/2))+'px'
  const card=button.closest('#ability')?.getBoundingClientRect()
  const above=card&&card.top>help.offsetHeight+12
  const top=above?card.top-help.offsetHeight-6:r.bottom+help.offsetHeight+12<=innerHeight?r.bottom+6:r.top-help.offsetHeight-6
  help.style.top=Math.max(6,top)+'px'
 }
 // A pinned explanation is above its host dialog. Consume the outside
 // click before focus changes or a button underneath can take action.
 function outsideHelp(e){
  return pinned&&!help.contains(e.target)&&!source.contains(e.target)&&
   e.target.closest('dialog')===help.closest('dialog')
 }
 window.addEventListener('pointerdown',e=>{
  if(outsideHelp(e)&&e.button===0)e.preventDefault()
 },true)
 window.addEventListener('click',e=>{
  if(!outsideHelp(e))return
  e.preventDefault()
  e.stopImmediatePropagation()
  close()
 },true)
 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!source)return
  e.preventDefault()
  e.stopImmediatePropagation()
  close()
 },true)
 document.addEventListener('close',e=>{
  if(e.target===help.parentElement&&!e.target.open){close();document.body.append(help)}
 },true)
 document.addEventListener('keydown',e=>{
  if(e.target.matches('.dizzyTerm')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
 })
 document.addEventListener('pointerover',e=>{
  const button=e.target.closest(trigger)
  if(button&&e.pointerType==='mouse'&&!button.contains(e.relatedTarget))show(button)
 })
 document.addEventListener('focusin',e=>{
  if(e.target.matches(trigger))show(e.target)
  else if(!help.contains(e.target))close()
 })
 document.addEventListener('pointerout',e=>{
  if(!pinned&&source?.contains(e.target)&&!source.contains(e.relatedTarget)&&!source.matches(':focus-visible'))close()
 })
 document.addEventListener('click',e=>{
  const button=e.target.closest(trigger)
  if(button?.matches('.dizzyTerm'))e.preventDefault()
  if(button&&(!pinned||source!==button))show(button,true)
  else if(!help.contains(e.target)||e.target.closest('button'))close()
 })
 // A tap keeps the explanation readable after the cue leaves the screen.
 new MutationObserver(()=>{if(source&&!source.isConnected&&(!pinned||source.matches('.statusHelp')))close()})
  .observe(document.body,{subtree:true,childList:true})
}
setupEffectHelp()

function moveCaption(from,to){
 const distance=Math.abs(to-from)
 const place=to===0?'Start':to===game.finish?'the finish':'tile '+(game.space(to)||20)
 if(!distance)return 'Stay on '+place+'.'
 return 'Move '+(to<from?'back ':'')+distance+(distance===1?' space':' spaces')+'. Land on '+place+'.'
}

function showRoute(f){
 const route=movementRoute(f,game.finish)
 if(!route)return
 const {from,to,link}=route
 const tile=n=>$('track').querySelector('[data-x="'+game.space(n)+'"]')
 if(!link){
  for(let x=Math.min(from,to);x<Math.max(from,to);x++){
   tile(x).querySelector('.connector').classList.add(to<from?'reverse':'forward')
  }
 }
 const destination=tile(to)
 destination.classList.add('destination')
 destination.setAttribute('aria-label',destination.getAttribute('aria-label')+' · Destination')
 if(f.kind==='land'||f.end)destination.classList.add('arrived')
}
function dizzyImpact(token){
 const eyes=token.querySelector('.eyes')
 // Eye centres in the portrait's 50 × 50 viewBox, in roster order.
 const [left,right,y]=[
  [20,30,30],[19,31,26],[18,32,31],[18,32,27],
  [18,32,30],[16,34,17],[19,31,29],[19,32,24],
  [18,32,26],[19,31,31],[20,31,25],[17,33,22],
  [19,31,29],[18,32,23],[18,33,22],[17,32,24],[18,32,26]
 ][eyes.dataset.character]
 eyes.innerHTML=[left,right].map(x=>`<g transform="translate(${x} ${y})" stroke="#203237" stroke-width="1.5"><circle r="6" fill="#fffcee"/><path d="M0 0q-1-2-2 0t3 3Q6 2 4-3Q0-8-5-3" fill="none"/></g>`).join('')
 token.closest('.tile').classList.add('dizzyHit')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 eyes.animate([{transform:'scale(1)'},{transform:'scale(1.2,.84)'},{transform:'scale(1)'}],{duration:340,iterations:4})
 token.animate(['none','scale(1.38) rotate(-23deg)','scale(1.24) rotate(22deg)','scale(1.16) rotate(-16deg)','rotate(12deg)','rotate(-7deg)','none'].map(transform=>({transform})),{duration:1080})
}
