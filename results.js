let series,scoreTimer,scoreFrame,scoreDemo=false
const fmt=n=>String(+n.toFixed(2))
function clearResults(){
 cancelAnimationFrame(scoreFrame)
 clearTimeout(scoreTimer)
 document.body.classList.remove('results')
 $('results').replaceChildren()
}
function screen(title,subtitle,body,actions){
 cancelAnimationFrame(scoreFrame)
 $('guide').close()
 hideTileInfo()
 clearTimeout(scoreTimer)
 document.body.classList.add('results')
 $('results').innerHTML=`<div class=eyebrow>${scoreDemo?'Demo · ':''}${game.laps?'Two-lap race':series.limit===1?'Single Race':'Gauntlet · Round '+series.rounds.length+' of '+series.limit}</div>
 <h2 tabindex="-1">${title}</h2><p>${subtitle}</p>${body}<div class=actions>${actions}</div>`
 window.scrollTo(0,0)
 $('results').querySelector('h2').focus({preventScroll:true})
}
function onRoundEnd(){
 if(!series.record(game))return
 started=false
 scoreTimer=setTimeout(showTally,3000)
}
function showTally(){
 if($('modal').open||$('guide').open||document.hidden)scoreTimer=setTimeout(showTally,400)
 else if(series.limit===1)finalScores()
 else tally()
}
function tally(){
 const rows=series.rounds.at(-1).rows
 const previous=new Map(series.results(0).map(q=>[q.id,q.total]))
 screen('Round scores','',
  `<section id="roundTally" aria-label="Round placements and game totals">
   <div class="tallyRow tallyHead"><span>#</span><span>${characterCopy('Racer')}</span><span class=earned>Earned</span><span>Total</span></div>
   ${rows.map(q=>`<div class="tallyRow${q.id===me.id?' mine':''}">
    <span>${q.rank}</span><div>${face(q)}<span>${q.name}${q.id===me.id?'<small>You</small>':''}</span></div>
    <span class=earned><b>+${fmt(q.score)}</b></span><strong>${fmt(previous.get(q.id))}</strong>
   </div>`).join('')}
  </section><div id=credit role=status></div>`,
  '<button onclick="finishTally()">Skip count</button>')
 const panel=$('roundTally')
 const amounts=[...panel.querySelectorAll('.tallyRow strong')]
 const gains=[...panel.querySelectorAll('.earned b')]
 const start=performance.now()
 const transfer=1450,count=620
 for(const gain of gains){
  const a=gain.getBoundingClientRect(),b=gain.parentElement.nextElementSibling.getBoundingClientRect()
  const dx=b.left+b.width/2-a.left-a.width/2
  if(!reducedMotion())gain.animate([
   {transform:'scale(.7)',opacity:0},
   {transform:'scale(1.16)',opacity:1,offset:.16},
   {transform:'scale(1)',opacity:1,offset:.27},
   {transform:'scale(1)',opacity:1,offset:.59},
   {transform:'translate('+dx*.62+'px,-12px) scale(1.08)',opacity:1,offset:.83},
   {transform:'translateX('+dx+'px) scale(.65)',opacity:0}
  ],{duration:transfer,fill:'both'})
 }
 // All transfers land before any score changes. Never mutate the recorded totals.
 let tick=-1
 function update(now){
  const progress=Math.min(1,(now-start-transfer)/count)
  if(progress>=0){
   const beat=Math.floor(progress*5)
   if(beat!==tick){tick=beat;playEffect('tick',.16)}
   panel.classList.add('counting')
   rows.forEach((q,i)=>{
    const added=Math.floor(q.score*progress)
    amounts[i].textContent=fmt(previous.get(q.id)+added)
   })
  }
  if(progress>=1)finishTally()
  else scoreFrame=requestAnimationFrame(update)
 }
 scoreFrame=requestAnimationFrame(update)
}
function finishTally(){
 cancelAnimationFrame(scoreFrame)
 clearTimeout(scoreTimer)
 const panel=$('roundTally')
 if(!panel)return
 const results=series.results(),totals=new Map(results.map(q=>[q.id,q.total]))
 const rows=series.rounds.at(-1).rows
 panel.querySelectorAll('strong').forEach((amount,i)=>amount.textContent=fmt(totals.get(rows[i].id)))
 panel.querySelectorAll('.earned').forEach(el=>el.remove())
 panel.classList.remove('counting')
 panel.classList.add('settled')
 $('results').querySelector('h2').textContent='Round complete'
 const leaders=results.filter(p=>p.rank===1)
 $('credit').textContent=series.complete?'':(leaders.length===1?leaders[0].name+' leads overall':'Tied for first')+' · '+fmt(results[0].total)+' pts'
 $('results').querySelector('.actions').innerHTML=(scoreDemo?'<button onclick="tally()">Replay count</button>':'')+(series.complete?'<button class=primary onclick="finalScores()">Final standings'+actionArrow+'</button>':online?'':'<button class=primary onclick="nextRound()">Round '+(series.rounds.length+1)+''+actionArrow+'</button>')
 if(series.complete&&!scoreDemo){
  scoreTimer=setTimeout(function showFinal(){
   if(document.hidden||$('modal').open)scoreTimer=setTimeout(showFinal,400)
   else finalScores()
  },4000)
 }
}
function nextRound(){
 if(online||series.complete||!game.over)return
 who=me.id
 const ids=game.players.map(({id,character,name})=>({id,character,name}))
 ids.push(ids.shift())
 start(ids)
}
function finalScores(revisit=false){
 const results=series.results(),first=results.filter(p=>p.rank===1)
 const title=first.length>1?'A shared victory!':first[0].id===me.id?'You win the series!':first[0].name+' wins the series!'
 const raceTable=series.limit===1?`<section class=finalTable>${results.map(q=>`<div class="roundBreak ${q.rank===1?'top':''}"><span>#${q.rank} ${face(q)}${q.name}${q.id===me.id?' (you)':''}</span><b>${player(q.id).place?'Finished':positionLabel(player(q.id))}</b></div>`).join('')}</section>`:null
 screen('Final standings',series.limit===1?title.replace('the series','the race'):title,raceTable??`<section class=finalTable><div class=roundBreak><span>${characterCopy('Racer')}</span>${series.rounds.map((r,i)=>'<b>R'+(i+1)+'</b>').join('')}<strong>Total</strong></div>${results.map(q=>`<div class="roundBreak ${q.rank===1?'top':''}"><span>#${q.rank} ${face(q)}${q.name}${q.id===me.id?' (you)':''}</span>${q.scores.map(n=>'<b>'+fmt(n)+'</b>').join('')}<strong>${fmt(q.total)}</strong></div>`).join('')}</section>`,
 revisit?'<button class=primary onclick="allAwards()">Back to highlights</button>':'<button class=primary onclick="awardsScreen()">Show highlights'+actionArrow+'</button><button onclick="allAwards()">Skip to summary</button>')
 if(!revisit){
  const winner=results[0]
  if(first.length===1)celebrate(winner)
  scoreTimer=setTimeout(function proceed(){
   if(document.hidden||$('modal').open)scoreTimer=setTimeout(proceed,400)
   else awardsScreen()
  },5500)
 }
}
function awardsScreen(){
 const stars=highlights(series.results()).sort((a,b)=>series.ids.indexOf(a.id)-series.ids.indexOf(b.id))
 screen('Game highlights','',
  '<div id="spotlight" aria-live="polite" aria-atomic="true"></div><div id="lineup"></div>',
  '<button onclick="allAwards()">Skip to summary</button><button id="nextAward" class=primary>Next highlight'+actionArrow+'</button>')
 let index=0
 function reveal(){
  clearTimeout(scoreTimer)
  if(index===stars.length)return allAwards()
  playEffect('award',.23)
  const p=stars[index],a=p.award
  $('spotlight').innerHTML=`<section class="awardStage" style="--racer:${racers[p.id][1]}">
   <div class="awardCount">Highlight ${index+1} / ${stars.length}</div>
   <div class="portrait">${face(p)}</div>
   <strong>${p.name}${p.id===me.id?' · You':''}</strong>
   <div class="prize">
   <h3>${a.title}</h3><p>${characterCopy(a.detail)}</p></div></section>`
  $('lineup').innerHTML=stars.map((q,i)=>`<span class="${i===index?'current':i>index?'waiting':''}">${face(q)}</span>`).join('')
  const poses=[
   ['translateX(40px) rotate(16deg)','translateX(-24px) rotate(-18deg)','translateX(6px) rotate(7deg)'],
   ['translateY(-18px)','scale(1.14,.8)','translateY(-35px) rotate(12deg)'],
   ['rotate(-12deg)','rotate(12deg)','rotate(-8deg)'],
   ['rotate(-18deg) scale(.78)','rotate(15deg) scale(1.17)','rotate(-6deg)'],
   ['translateY(-25px) scale(1.1)','translateY(-32px) scale(1.13)','translateY(-18px)'],
   ['scale(1.24,.7)','translateY(-44px) scale(.95,1.18)','translateY(2px) scale(1.2,.78)'],
   ['scale(1.25) rotate(10deg)','scale(.86)','scale(1.35) rotate(-10deg)']
  ]
  if(!reducedMotion())$('spotlight').querySelector('svg').animate(['none',...poses[p.character%poses.length],'none'].map(transform=>({transform})),{duration:1050,easing:'ease-in-out'})
  index++
  $('nextAward').textContent=(index===stars.length?'All highlights':'Next highlight')+actionArrow
  scoreTimer=setTimeout(()=>{if($('modal').open||document.hidden)scoreTimer=setTimeout(waitForReturn,300);else reveal()},3200)
 }
 function waitForReturn(){
  scoreTimer=setTimeout($('modal').open||document.hidden?waitForReturn:reveal,600)
 }
 $('nextAward').onclick=reveal
 reveal()
}
function allAwards(){
 const stars=highlights(series.results()).sort((a,b)=>series.ids.indexOf(a.id)-series.ids.indexOf(b.id))
 const actions='<button onclick="finalScores(true)">Standings</button><button onclick="awardsScreen()">Replay highlights</button>'+
  (online?'<span id=rematch></span><button class=plain onclick="confirmLeave()">Leave room</button>':'<button class=primary onclick="setup()">Play again</button>')
 screen('Game highlights','', '<div class=awards>'+stars.map((p,i)=>{
  const a=p.award
  return `<article style="--racer:${racers[p.id][1]};--delay:${i*110}ms"><div>${face(p)}<b>${p.name}${p.id===me.id?' · You':''}</b></div>

  <h3>${a.title}</h3><p>${characterCopy(a.detail)}</p></article>`
 }).join('')+'</div>',actions)
 updateRematch()
}
function scoresDemo(awardsOnly=false){
 who=5;start(null,true)
 started=false;scoreDemo=true
 const ids=demoIds([5,3,4,0,2,1])
 series=new Series(ids,ROUNDS)
 let seed=54
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let round=0;round<ROUNDS;round++){
  const race=new Race(ids,random)
  while(!race.over)race.play(race.botMove())
  series.record(race)
  ids.push(ids.shift())
 }
 if(awardsOnly)awardsScreen();else tally()
}
