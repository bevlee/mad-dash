const quiet=matchMedia('(prefers-reduced-motion: reduce)')
let playback=new Playback(),demo=false
function capture(msg,info={}){
 events.push({msg,actor:game.current.id,peels:[...game.peels],players:game.standings().map(p=>({...p,bag:[...p.bag]})),...info})
}
function announce(html){
 $('cue').innerHTML=html
}
function skillCard(id,title,msg){
 return `<div class="skill" style="--ink:${racers[id][1]}">${face(player(id))}<div><b>${player(id).name}</b><strong>${title}</strong><span>${msg}</span></div></div>`
}
function hop(ids,old){
 for(const id of ids){
  const token=$('track').querySelector('[data-id="'+id+'"]'),a=old.get(id)
  if(!token||!a)continue
  const b=token.getBoundingClientRect(),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
  const tile=token.closest('.tile')
  tile.style.zIndex=5
  const duration=quiet.matches?240:670
  if(!quiet.matches){
   const h=Math.min(69,tile.clientHeight*.54)
   const pose=(t,lift,sx,sy)=>({offset:t,transform:`translate(${dx*(1-t)}px,${dy*(1-t)-lift}px) scale(${sx},${sy})`})
   const s=a.height/b.height
   token.animate([pose(0,0,s,s),pose(.1,-4,s*1.28,s*.68),pose(.26,h*.74,1.04,1.38),
    pose(.46,h,1.32,1.32),pose(.58,h*.95,1.28,1.28),pose(.77,h*.32,.94,1.38),
    pose(.84,-4,1.37,.68),pose(.93,4,.94,1.11),pose(1,0,1,1)],{duration})
   impact(token,frame.end?'#ffd636':'#fff6af',550,frame.end?10:5)
  }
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
 $('splash').replaceChildren()
 if(frame?.kind==='skill'&&!events.length)events.push({...frame,kind:'explain',msg:'',description:frame.msg})
 if(!events.length&&!online)playback.resume()
 frame=events.shift()
 if(!frame){
  if(online)return playbackDone()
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
   $('focus').textContent=isolated?'Gravity complete · Landing effects paused.':'Froggy is stunned and will skip the next move.'

  }
  return
 }
 const {msg,kind,id,title,d,fixed,ids}=frame

 draw()
 frame.time=1.45
 const item=kind==='banana'?'Banana':kind==='clear'?'Cleanse':kind==='item'?frame.item:null
 if(item){
  const p=player(id??frame.targets[0])
  const effect=item==='Leader stun'?'Stuns '+player(frame.targets[0]).name:null
  itemChain.push({p,item,effect})
  revealItem($('itemStage'),itemChain)
  if(kind==='banana')bananaCue(frame)
  else announce('')
  return
 }
 switch(kind){
 case 'peel':
  bananaCue(frame)
  break
 case 'finish':{
  const finisher=frame.players.find(q=>q.id===id)
  showWinner(finisher)
  celebrate(finisher)
  frame.time=finisher.place===1?2.6:1.8
  break
 }
 case 'spin':{
  frame.time=quiet.matches ? .35:.85
  announce(`<span>${player(id).name} is rolling…</span><div class="die spin">?</div>`)
  const die=$('cue').lastChild
  if(!quiet.matches){
   const beats=[0,.09,.19,.31,.45,.61,.8,1]
   die.textContent=''
   ;[3,6,4,1,5,2,6].forEach((n,i)=>{
    const digit=document.createElement('i')
    digit.textContent=n;digit.style.opacity=0
    die.append(digit)
    digit.animate([{opacity:1},{opacity:1}],{duration:(beats[i+1]-beats[i])*850,delay:beats[i]*850,fill:i===6?'forwards':'none'})
   })
  }
  break
 }
 case 'result':
  frame.time=1.1
  announce(resultHTML(id,d,fixed,frame.raw))
  if(!quiet.matches)$('cue').querySelector('.die').animate([{transform:'scale(.45) rotate(-22deg)'},{transform:'scale(1.55) rotate(8deg)'},{transform:'scale(.87)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:540})
  break
 case 'tile':
  frame.time=2.1
  boardCue(frame.x)
  break
 case 'hop':
  if(!$('cue').querySelector('.die')||$('cue').querySelector('.bananaDice'))announce('')
  if(frame.gravity!==undefined){
   frame.time=quiet.matches ? .95 : 2.35
   pull(frame,old)
   break
  }
  frame.time=(quiet.matches ? .34:.72)+(frame.end ? .55:0);hop(ids,old);break
 case 'land':frame.time=.22;break
 case 'pickup':
  frame.time=1.1
  announce(`<div class=badge>${face(player(id))}${msg}</div>`)
  break
 case 'skill':
  frame.time=2.45
  announce('<span>'+player(id).name+' · '+title+'</span>')
  $('splash').innerHTML=skillCard(id,title,msg)
  break
 case 'explain':
  frame.time=player(id).character===4&&!quiet.matches?2.65:1.85
  if(player(id).character===4)gravityField(id,false)
  announce(`<div class=badge>${face(player(id))}<span><small>${title}${frame.targets.includes(me.id)?' · Includes you':''}</small>${frame.description}</span></div>`)
  break
 case 'push':
  frame.time=1
  announce('')
  break
 case 'skip':case 'stun':
  frame.time=2
  if(kind==='stun'&&!quiet.matches){
   const target=$('track').querySelector('[data-id="'+frame.targets[0]+'"]')
   target.animate(['none','scale(1.34) rotate(-22deg)','scale(1.18) rotate(19deg)','rotate(-10deg)','none'].map(transform=>({transform})),{duration:620})
   impact(target,'#cd93ff',90,10)
  }
  announce(`<div class=badge>${face(player(frame.targets[0]))}<span><small>${kind==='skip'?'Recovery':frame.source==='Banana'?'Banana · Skip next move':'Stun · Skip next move'}</small>${msg}</span></div>`)
  break
 default:
  announce(`<div class=badge>${msg}</div>`)
 }
}
function resultHTML(id,d,fixed,raw=me.lastRoll??d){
 const character=player(id).character
 const label=[1,2,3].includes(character)?abilities[character]:fixed?'Move':'Roll'
 const extra=!fixed&&raw!==d?`<span class=rollBonus><small>${d>raw?'+'+(d-raw)+' bonus':'Take Three'}</small>Move ${d}</span>`:''
 return `<span><small>${label}</small>${player(id).name}</span><div class=die>${fixed?d:raw}</div>${extra}`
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

function stunHalo(moving=false){
 return `<i class="${moving?'dizzy':'stunSymbol'}" aria-hidden="true">
  <svg viewBox="0 0 30 30">
   <rect x="1" y="1" width="28" height="28" rx="8" fill="#452660" stroke="#fff8eb" stroke-width="2"/>
   <path d="M6 8l6 6m0-6-6 6m12-6 6 6m0-6-6 6M7 22q2-5 6-2t6 0q2-2 4 1" fill="none" stroke="#fff6d7" stroke-width="2.7" stroke-linecap="round"/>
  </svg></i>`
}
function piece(p){
 const focus=frame?.ids||frame?.targets||[]
 const selected=frame?.kind!=='skill'&&focus.includes(p.id)
 const stunned=p.stun&&!p.place
 const label=p.name+(p.id===me.id?' (you)':'')+(stunned?' · Stunned · Skip next move':'')
 return `<span data-id="${p.id}" class="piece ${p.id===me.id?'mine':''} ${selected?'target':''}" title="${label}" aria-label="${label}">${face(p)}${stunned?stunHalo(true):''}</span>`
}
function focusLine(ps,actor,done){
 const {kind,targets,ids,from,to,id,forward,item,source}=frame||{}
 const group=targets||ids||[]
 const subject=ps.find(q=>q.id===group[0])||actor
 const you=group.includes(me.id)
 const name=subject.name
 let text=actor.id===me.id?(actor.stun?(actor.bag.includes('Cleanse')?'Use Cleanse to move':'Stunned · skip next move'):choice!==null?'Choose your move':'Your turn'):actor.name+'’s turn'
 switch(kind){
 case 'spin':case 'result': text=actor.name+' starts on tile '+actor.x;break
 case 'explain':text=group.length===1?name+' is affected':group.length+' racers targeted · gold rings';break
 case 'skill':text=frame.title;break
 case 'push':text=name+(forward?' advances 1':' moves back 1');break
 case 'hop':
  text=ids.length>1?ids.length+' racers move toward '+actor.name:
   from===undefined?name+' moves toward '+actor.name:name+' · '+from+' → '+to+' · Step <b>'+Math.abs(subject.x-from)+' of '+Math.abs(to-from)+'</b>'
  break
 case 'finish':text=frame.msg;break
 case 'pickup':text=frame.msg;break
 case 'stun':text=source+' · '+name+' will skip the next move';break
 case 'skip':text=name+' skips movement and recovers';break
 case 'item':text=player(id).name+' uses '+item+' on '+name;break
 case 'tile':text='Tile '+frame.x+' · '+frame.msg;break
 default:if(frame?.msg)text=frame.msg
 }
 if(done)text=ps[0].name+' wins!'
 const portrait=kind==='pickup'||kind==='finish'?player(id):done?ps[0]:group.length>1?actor:subject
 $('focus').innerHTML=face(portrait)+'<span>'+text+'</span>'+(you?'<span class=self>'+(group.length>1?'YOU TOO':'YOU')+'</span>':'')
}

function boardCue(x){
 const delta=track[x],amount=(delta>0?'+':'−')+Math.abs(delta)
 const tile=$('track').querySelector('[data-x="'+x+'"]')
 const tone=delta>0?'gain':'loss'
 announce(`<div class="boardCue ${tone}"><span><small>BOARD</small>Tile ${x}</span><b>${amount}</b><span>${delta>0?'Forward':'Back'}<small>${x} → ${x+delta}</small></span></div>`)
 tile.classList.add('triggered',tone)
 if(quiet.matches)return
 const number=$('cue').querySelector('.boardCue b')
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
 if(quiet.matches)return
 const b=source.getBoundingClientRect()
 const lift=Math.round(tile.clientHeight*.29)
 const raised=`translateY(-${lift}px) scale(1.29)`
 if(!release){
  source.animate([{transform:'none'},{transform:'translateY(3px) scale(1.26,.66)',offset:.14},
   {transform:`translateY(-${lift+9}px) scale(1.38)`,offset:.72},{transform:raised}],
   {duration:890,fill:'forwards',easing:'ease-in-out'})
 }else{
  // Preserve Edward's lifted position even if someone lands on his tile.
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
function pull(frame,old){
 gravityField(frame.gravity,true,old)
 const center=old.get(frame.gravity)
 for(const id of frame.ids){
  const el=$('track').querySelector('[data-id="'+id+'"]')
  const tile=el.closest('.tile')
  tile.style.zIndex=3
  if(!quiet.matches)tile.classList.add('pulling')
  if(quiet.matches)continue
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
function impact(token,color,delay,count){
 const tile=token.closest('.tile')
 const mark=document.createElement('span')
 mark.className='impact'
 mark.setAttribute('aria-hidden','true')
 const pack=token.parentElement
 mark.style.left=pack.offsetLeft+token.offsetLeft+token.offsetWidth/2+'px'
 mark.style.top=pack.offsetTop+token.offsetTop+token.offsetHeight/2+'px'
 tile.append(mark)
 for(let n=0;n<count;n++){
  const ray=document.createElement('i')
  ray.style.background=color
  mark.append(ray)
  const angle=n*360/count+18
  const distance=token.offsetWidth*.56
  const pose=(d,scale,opacity)=>({transform:`rotate(${angle}deg) translateX(${d}px) scaleX(${scale})`,opacity})
  ray.animate([pose(distance,.25,0),pose(distance+4,1,1),pose(distance+19,.35,0)],{duration:340,delay,fill:'both'})
 }
}

function renderScores(players,actor,done){
 const previous=series.rounds.length?series.results():[]
 $('heading').textContent=done?'Round results':demo?'Standings':'Round '+(series.rounds.length+1)+' of '+series.limit
 $('scoreInfo').textContent=done?'Points':players.filter(q=>q.place).length+' / '+game.cut+' finished'
 const rows=players.map(q=>{
  const state=q.place===1?'Winner':q.place?'Finished':q.stun?'Stunned':q.power?'Tile '+q.x+' · +1 ×'+q.power:'Tile '+q.x
  const score=q.place||done?'+'+fmt(q.score)+' pts':previous.length?fmt(previous.find(v=>v.id===q.id).total)+' pts':''
  return `<button class="row ${q.id===me.id?'mine':''} ${!done&&q.id===actor.id?'active':''} ${q.place===1?'winner':''}" onclick="inspect(${q.id})" title="View ${q.name}’s ability">
   <small>${q.rank}</small>${face(q)}<span>${q.name}${q.id===me.id?' · You':''}<small>${state}</small></span>
   <b class=score>${score}</b></button>`
 }).join('')
 if($('list').dataset.rows!==rows){
  $('list').innerHTML=rows
  $('list').dataset.rows=rows
 }
}
function inventory(user,can){
 const effect=itemEffects
 const slots=user.bag.map((item,i)=>{
  const locked=item==='Cleanse'&&!user.stun
  return `<button class="slot" ${game.over||locked||online&&!online.connected?'disabled':''} title="${items[item]}" onclick="requestItem(${i},this)">${itemIcon(item)}${item}<small>${locked?'When stunned':effect[item]}</small></button>`
 }).join('')
 const actions=[]
 if(can){
  if(choice!==null&&choice!==3)actions.push('<button onclick="play(3)">Move 3</button>')
  const label=choice!==null?'Move '+choice:user.character===2?'Move '+(4+Number(user.power>0)):'Roll'
  actions.push(`<button class=primary onclick="roll()">${label} <small id=timer></small></button>`)
 }
 const holding=slots?'<div class=items><small>Use anytime</small>'+slots+'</div>':''
 const cleanseTimer=!frame&&game.current===me&&user.stun&&user.bag.includes('Cleanse')?'<span id=timer></span>':''
 return holding+cleanseTimer+(actions.length?'<div class=move>'+actions.join('')+'</div>':'')
}
function showWinner(q){
 const name=q.id===me.id?'You':q.name
 const heading=q.place===1?(q.id===me.id?'You win!':name+' wins!'):name+' finished #'+q.place
 announce(`<div class="badge podium">${face(q)}<span><small>Place ${q.place} · ${q.score} points</small>${heading}</span></div>`)
}
function celebrate(q){
 const layer=$('confetti')
 layer.replaceChildren()
 if(quiet.matches)return
 const rect=$('track').querySelector('[data-x="20"]').getBoundingClientRect()
 const token=$('track').querySelector('[data-id="'+q.id+'"]')
 token.animate([{transform:'none'},{transform:'translateY(-24px) rotate(-14deg) scale(1.32)'},{transform:'none'}],{duration:650})
 const colors=['#ffcd34','#20dab6','#ff638b','#ae8aff','#4abefa','#fffad1']
 for(let i=0;i<(q.place===1?78:32);i++){
  const bit=document.createElement('i')
  bit.style.background=colors[i%colors.length]
  bit.style.left=rect.left+rect.width/2+'px'
  bit.style.top=rect.top+rect.height*.55+'px'
  layer.append(bit)
  const dx=(Math.random()-.75)*Math.min(innerWidth,930),rise=70+Math.random()*200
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
function tryItems(){
 who=5;start(null,true)
 game.turn=game.players.findIndex(q=>q.id===2)
 me.bag=['Boost','Power up']
 wait=4
 draw()

}

const peelIcon=`<svg class="peel" viewBox="0 0 36 32" role="img" aria-label="Banana peel"><title>Banana · Land here to get stunned</title>
 <g stroke="#27312a" stroke-width="2" stroke-linejoin="round" fill="#ffdb32">
 <path d="M15 3h6l-1 6q1 11 13 11-3 7-13 2-9 6-18 0 13-3 14-13z"/>
 <path d="M17 15q1 10-7 13 13 4 12-12" fill="#fff29b"/>
 <path d="M15 4h6" stroke-width="3"/></g></svg>`
function bananaCue(f){
 const rolling=f.kind==='banana'
 const dice=f.dice.map((d,i)=>`<div class="die ${rolling&&!quiet.matches?'spin':''} ${!rolling&&i!==f.index?'dim':''}">${d}</div>`).join('')
 announce(`<span><small>Banana</small>${f.msg}</span><div class=bananaDice>${dice}</div>`)
 if(rolling){f.time=1.25;return}
 const tile=x=>$('track').querySelector('[data-x="'+x+'"]')
 const target=tile(f.to)
 target.classList.add('peelTarget')
 const throwing=f.from===f.origin
 f.time=throwing?1.05:.65
 if(quiet.matches)return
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
