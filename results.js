let series,scoreTimer,scoreDemo=false
const fmt=n=>String(+n.toFixed(2))
function clearResults(){
 clearTimeout(scoreTimer)
 document.body.classList.remove('results')
 $('results').replaceChildren()
}
function screen(title,subtitle,body,actions){
 clearTimeout(scoreTimer)
 document.body.classList.add('results')
 $('results').innerHTML=`<div class=eyebrow>${scoreDemo?'Demo · ':''}Round ${series.rounds.length} of ${series.limit}</div>
 <h2 tabindex="-1">${title}</h2><p>${subtitle}</p>${body}<div class=actions>${actions}</div>`
 window.scrollTo(0,0)
 $('results').querySelector('h2').focus({preventScroll:true})
}
function onRoundEnd(){
 if(!series.record(game))return
 started=false
 scoreTimer=setTimeout(()=>{if(!$('modal').open)tally()},3000)
}
function scoreRow(q,amount,extra=''){
 return `<div class="scoreRow ${extra}" data-key="${q.id}" style="--racer:${racers[q.id][1]}">
  <small>#${q.rank}</small>${face(q)}<span>${q.name}${q.id===me.id?'<small>You</small>':''}</span><b>${amount}</b></div>`
}
function tally(){
 const rows=series.rounds.at(-1).rows
 screen('Round scores','',
 `<div class=scorePair><section><h3>Round ${series.rounds.length}</h3><div id=places>${rows.map(p=>scoreRow(p,'+'+fmt(p.score))).join('')}</div></section>
 <section><h3>Overall</h3><div id=totals></div></section></div><div id=credit aria-live=polite></div>`,
 '<button onclick="finishTally()">Skip count</button>')
 $('totals').innerHTML=series.results(0).map(p=>scoreRow(p,fmt(p.total))).join('')
 scoreTimer=setTimeout(()=>stepTally(1),600)
}
function stepTally(n){
 const rows=series.rounds.at(-1).rows
 const q=rows[rows.length-n]
 const old=new Map([...$('totals').children].map(el=>[el.dataset.key,el.getBoundingClientRect()]))
 const origin=$('places').children[rows.length-n]
 origin.classList.add('credited')
 $('totals').innerHTML=series.results(n).map(p=>scoreRow(p,fmt(p.total),p.id===q.id?'receiving':'')).join('')
 const dest=$('totals').querySelector('.receiving')
 $('credit').innerHTML=q.name+' gains '+fmt(q.score)+(q.score===1?' point':' points')
 if(!quiet.matches){
  const a=origin.querySelector('b').getBoundingClientRect(),b=old.get(String(q.id))
  const chip=document.createElement('b')
  chip.className='chip';chip.textContent='+'+fmt(q.score)
  chip.style.left=a.left+'px';chip.style.top=a.top+'px'
  $('results').append(chip)
  chip.animate([{transform:'scale(.8)'},{transform:`translate(${(b.left-a.left)/2}px,${(b.top-a.top)/2-24}px) scale(1.2)`},{transform:`translate(${b.left-a.left}px,${b.top-a.top+10}px)`}],{duration:420,easing:'ease-in-out'}).onfinish=()=>chip.remove()
  for(const el of $('totals').children){
   const dy=old.get(el.dataset.key).top-el.getBoundingClientRect().top
   el.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{delay:430,duration:360,easing:'ease',fill:'backwards'})
  }
  const amount=dest.querySelector('b')
  amount.animate([{opacity:0},{opacity:1,transform:'scale(1.45)'},{transform:'none'}],{delay:380,duration:340,fill:'backwards'})
 }
 scoreTimer=setTimeout(()=>n<rows.length?stepTally(n+1):finishTally(),quiet.matches?720:1070)
}
function finishTally(){
 clearTimeout(scoreTimer)
 $('results').querySelectorAll('.chip').forEach(el=>el.remove())
 $('places').querySelectorAll('.scoreRow').forEach(el=>el.classList.add('credited'))
 $('totals').innerHTML=series.results().map(p=>scoreRow(p,fmt(p.total),p.rank===1?'top':'')).join('')
 $('results').querySelector('h2').textContent='Round complete'
 $('credit').textContent=''
 $('results').querySelector('.actions').innerHTML=(scoreDemo?'<button onclick="tally()">Replay count</button>':'')+(series.complete?'<button class=primary onclick="finalScores()">Final standings →</button>':'<button class=primary onclick="nextRound()">Round '+(series.rounds.length+1)+' →</button>')
}
function nextRound(){
 if(series.complete||!game.over)return
 if(online){
  transmit({type:'ready'})
  $('results').querySelector('.actions').textContent='Waiting for the other racers…'
  return
 }
 who=me.id
 const ids=game.players.map(({id,character,name})=>({id,character,name}))
 ids.push(ids.shift())
 start(ids)
}
function finalScores(){
 const results=series.results(),first=results.filter(p=>p.rank===1)
 const title=first.length>1?'A shared victory!':first[0].id===me.id?'You win the series!':first[0].name+' wins the series!'
 screen('Final standings',title,`<section class=finalTable><div class=roundBreak><span>Racer</span>${series.rounds.map((r,i)=>'<b>R'+(i+1)+'</b>').join('')}<strong>Total</strong></div>${results.map(q=>`<div class="roundBreak ${q.rank===1?'top':''}"><span>#${q.rank} ${face(q)}${q.name}${q.id===me.id?' (you)':''}</span>${q.scores.map(n=>'<b>'+fmt(n)+'</b>').join('')}<strong>${fmt(q.total)}</strong></div>`).join('')}</section>`,
 '<button class=primary onclick="awardsScreen()">Race awards →</button>')
}
const awardText=a=>a.label+' · '+(a.detail||a.n+' '+a.unit+(a.n===1?'':'s'))
const recordLabel=a=>a.personal?'Personal highlight':a.tied?'Shared record':'Series record'
function awardsScreen(){
 const stars=highlights(series.results())
 screen('Race awards','One highlight for every racer. Awards carry no extra points.',
  '<div id="spotlight" aria-live="polite" aria-atomic="true"></div><div id="lineup"></div>',
  '<button onclick="allAwards()">Show all</button><button id="nextAward" class=primary>Next award →</button>')
 let index=0
 function reveal(){
  clearTimeout(scoreTimer)
  if(index===stars.length)return allAwards()
  const p=stars[index],a=p.best[0]
  $('spotlight').innerHTML=`<section class="awardStage" style="--racer:${racers[p.id][1]}">
   <div class="awardCount">Award ${index+1} / ${stars.length}</div>
   <div class="portrait">${face(p)}</div>
   <strong>${p.name}${p.id===me.id?' · You':''}</strong>
   <div class="prize"><small>${recordLabel(a)}</small>
   <h3>${a.title}</h3><p>${awardText(a)}</p></div></section>`
  $('lineup').innerHTML=stars.map((q,i)=>`<span class="${i===index?'current':i>index?'waiting':''}">${face(q)}</span>`).join('')
  if(!quiet.matches){
   const poses=[
    ['translateX(40px) rotate(16deg)','translateX(-24px) rotate(-18deg)','translateX(6px) rotate(7deg)'],
    ['translateY(-18px)','scale(1.14,.8)','translateY(-35px) rotate(12deg)'],
    ['rotate(-12deg)','rotate(12deg)','rotate(-8deg)'],
    ['rotate(-18deg) scale(.78)','rotate(15deg) scale(1.17)','rotate(-6deg)'],
    ['translateY(-25px) scale(1.1)','translateY(-32px) scale(1.13)','translateY(-18px)'],
    ['scale(1.24,.7)','translateY(-44px) scale(.95,1.18)','translateY(2px) scale(1.2,.78)']
   ]
   $('spotlight').querySelector('svg').animate(['none',...poses[p.character],'none'].map(transform=>({transform})),{duration:1050,easing:'ease-in-out'})
  }
  index++
  $('nextAward').textContent=index===stars.length?'All awards →':'Next award →'
  scoreTimer=setTimeout(()=>{if($('modal').open||document.hidden)scoreTimer=setTimeout(waitForReturn,300);else reveal()},3200)
 }
 function waitForReturn(){
  scoreTimer=setTimeout($('modal').open||document.hidden?waitForReturn:reveal,600)
 }
 $('nextAward').onclick=reveal
 reveal()
}
function allAwards(){
 const stars=highlights(series.results())
 const text=awardText
 screen('Race awards','One highlight for every racer. Awards carry no extra points.',
 '<div class=awards>'+stars.map((p,i)=>{
  const [a,...rest]=p.best
  return `<article style="--racer:${racers[p.id][1]};--delay:${i*110}ms"><div>${face(p)}<b>${p.name}${p.id===me.id?' · You':''}</b></div>
  <small>${recordLabel(a)}</small>
  <h3>${a.title}</h3><p>${text(a)}</p>
  ${rest.length?'<details><summary>'+rest.length+' more '+(rest.length===1?'record':'records')+'</summary>'+rest.map(r=>'<p><b>'+r.title+(r.tied?' (shared)':'')+'</b><br>'+text(r)+'</p>').join('')+'</details>':''}</article>`
 }).join('')+'</div>',
 '<button onclick="finalScores()">Standings</button><button class=primary onclick="setup()">New game</button>')
}
function scoresDemo(awardsOnly=false){
 who=5;start(null,true)
 started=false;scoreDemo=true
 const ids=[5,3,4,0,2,1]
 series=new Series(ids,ROUNDS)
 let seed=54
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let round=0;round<ROUNDS;round++){
  const race=new Race(ids,random)
  while(!race.over){
   const p=race.current,i=race.botItem(p)
   if(i<0)race.play(race.botMove())
   else{race.use(p,i);if(p.place)race.advance()}
  }
  series.record(race)
  ids.push(ids.shift())
 }
 if(awardsOnly)awardsScreen();else tally()
}
