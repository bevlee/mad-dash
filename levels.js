const levels={'Classic':classicBoard,'Snakes & Ladders':snakesBoard}
function savedBoard(key){
 try{const raw=stored(key);if(raw)return cleanBoard(JSON.parse(raw))}catch{}
}
let selectedBoard=savedBoard('selectedBoard')||cleanBoard()
function boardName(board){
 const key=JSON.stringify(cleanBoard(board))
 return Object.keys(levels).find(name=>JSON.stringify(levels[name])===key)||'Custom'
}
function boardOption(el,board,edit=true){
 el.innerHTML=`<div class=ruleLine><b>${edit?'Edit board':'View board'}</b><button type=button class=plain>${boardName(board)} ›</button></div>`
 el.querySelector('.ruleLine').onclick=()=>openLevel(board,edit)
}
// Twenty perimeter cells around a 7 × 5 grid. The line precedes tile 1.
function loopCell(x){
 const col=x<=6?x+1:x<=10?7:x<=16?17-x:1
 const row=x<=6?5:x<=10?11-x:x<=16?1:x-15
 const dir=x<6?'right':x<10?'turn':x<16?'left':'downward'
 return {style:`style="grid-area:${row}/${col}"`,arrow:`<i aria-hidden="true" class="connector ${dir}"></i>`}
}
function positionLabel(p){
 return game.laps?'Lap '+Math.min(2,1+Math.floor(p.x/20))+' · '+(game.space(p.x)?'Tile '+game.space(p.x):'Line'):'Tile '+p.x
}
function cellNumber(i){return i<7?i+14:i<14?20-i:i-14}
const giftIcon=`<svg class="giftIcon" aria-hidden="true" viewBox="0 0 40 40" stroke="#173331" stroke-width="2.4" stroke-linejoin="round"><path fill="#fffdf1" d="M4 12h32v23H4z"/><path fill="#ff9864" d="M2 10h36v8H2zM16 10h8v25h-8zM20 10Q6 11 10 4Q16 -1 20 10Q29 -2 31 6Q31 11 20 10Z"/></svg>`
function tileFace(x,t){
 if(x===0)return 'Start'
 if(x===20)return ''
 if(t?.to!==undefined)return `<span class=linkLabel>${t.to>x?'↑':'↓'}${t.to}</span>`
 return t==='box'?giftIcon:t==='dizzy'?dizzyHalo():t?movementNumber(t):''
}
function boardFace(x,t){
 const label=t==='box'?'Item':t==='dizzy'?'Dizzy':''
 return tileFace(x,t)+(label?'<em>'+label+'</em>':'')
}
function connector(x){
 if(x===20)return ''
 const dir=x===6||x===13?'turn':x>6&&x<13?'left':'right'
 return '<i aria-hidden="true" class="connector '+dir+'"></i>'
}
function tileTone(x,t){
 if(t?.to!==undefined)return t.to>x?'ladder':'snake'
 return x===20?'flag':t>0?'up':t<0?'down':t||''
}
function openLevel(board,edit){
 if(online&&(online.host!==online.id||online.roundId!==undefined))return
 const panel=$('levelEditor')
 let draft=cleanBoard(board),selected=1,placing=null
 const custom=savedBoard('customBoard')
 const options={...levels}
 if(custom)options.Custom=custom
 if(boardName(draft)==='Custom')options.Custom=draft
 const itemsOn=online?online.items.enabled:createItems.enabled
 panel.innerHTML=`<div class=bar><h2 id=levelTitle>${edit?'Level editor':'Board preview'}</h2><button class=plain id=cancelLevel>${edit?'Cancel':'Close'}</button></div>
 ${edit?'<div class=presets>'+Object.keys(options).map(name=>`<button>${name}</button>`).join('')+'</div>':''}
 <div class=board><div class=track id=levelGrid></div></div>
 <div id=levelTools></div><p id=levelHint role=status></p>
 ${edit?'<button id=saveLevel class=primary>Use board</button>':''}`
 $('cancelLevel').onclick=()=>panel.close()
 const grid=$('levelGrid')
 const circuit=online?online.laps:lapsSelected
 grid.classList.toggle('circuit',circuit)
 const destination=x=>circuit&&!x&&placing==='ladder'?20:x
 const observer=new ResizeObserver(()=>drawLinks(grid,draft))
 observer.observe(grid)
 panel.addEventListener('close',()=>observer.disconnect(),{once:true})
 const effects=[['Regular',null],['+1',1],['+2',2],['+3',3],['−1',-1],['−2',-2],['−3',-3],['Dizzy','dizzy'],['Item box','box'],['Ladder','ladder'],['Snake','snake']]
 function allowed(x){
  return placing==='ladder'?boardRow(x)>boardRow(selected):boardRow(x)<boardRow(selected)
 }
 function render(){
  const t=draft[selected],name=boardName(draft)
  for(const button of panel.querySelectorAll('.presets button'))button.setAttribute('aria-pressed',button.textContent===name)
  grid.innerHTML=Array.from({length:circuit?20:21},(_,i)=>{
   const x=circuit?i:cellNumber(i),v=draft[x],cell=circuit?loopCell(x):null
   const target=placing&&allowed(destination(x))
   return `<button ${cell?cell.style:''} class="tile ${circuit&&!x?'flag':tileTone(x,v)} ${v==='box'&&!itemsOn?'inactive':''} ${target?'validEnd':''}" data-x="${x}" aria-pressed="${selected===x}" aria-label="Tile ${x}, ${tileDetails(x,v,draft,itemsOn)[0]}" ${placing?!target&&x!==selected?'disabled':'':edit&&(x===0||x===20)?'disabled':''}>${cell?cell.arrow:''}<small>${circuit&&!x?20:x}</small><strong>${circuit&&!x?'':tileFace(x,v)}</strong></button>`
  }).join('')
  drawLinks(grid,draft)
  const tools=$('levelTools')
  tools.innerHTML=`<b>Tile ${selected} · ${tileDetails(selected,t,draft,itemsOn)[0]}</b>`
  if(edit){
   const current=t?.to!==undefined?tileTone(selected,t):t??null
   effects.forEach(([label,value])=>{
    const button=document.createElement('button')
    button.textContent=label
    button.className='tool '+tileTone(selected,value)
    button.disabled=value==='ladder'&&boardRow(selected)===2||value==='snake'&&boardRow(selected)===0
    button.setAttribute('aria-pressed',(placing||current)===value)
    button.onclick=()=>{
     if(value==='snake'||value==='ladder')placing=placing===value?null:value
     else{
      placing=null
      if(value===null)delete draft[selected]
      else draft[selected]=value
     }
     render()
    }
    tools.append(button)
   })
   $('saveLevel').disabled=!!placing
  }
  $('levelHint').textContent=placing?`Pick a highlighted destination or tap ${selected} to cancel.`:
   t==='box'&&!itemsOn?'Items are off.':tileDetails(selected,t,draft,itemsOn)[1]
 }
 grid.onclick=e=>{
  const tile=e.target.closest('button')
  if(!tile||tile.disabled)return
  const x=Number(tile.dataset.x)
  if(placing){
   if(allowed(destination(x)))draft[selected]={to:destination(x)}
   placing=null
  }else selected=x
  render()
  grid.querySelector('[data-x="'+selected+'"]').focus({preventScroll:true})
 }
 for(const button of panel.querySelectorAll('.presets button'))button.onclick=()=>{
  draft=cleanBoard(options[button.textContent])
  placing=null;render()
 }
 if(edit)$('saveLevel').onclick=()=>{
  if(placing||online&&online.host!==online.id)return
  if(online&&!online.connected){$('levelHint').textContent='Reconnecting…';return}
  if(boardName(draft)==='Custom')remember('customBoard',JSON.stringify(draft))
  if(online)transmit({type:'settings',board:draft})
  else{
   selectedBoard=draft
   updateOptions()
   remember('selectedBoard',JSON.stringify(draft))
   boardOption($('boardOption'),draft)
  }
  panel.close()
 }
 panel.showModal()
 render()
}

// Draw in local pixel coordinates so the rails and snake heads stay round
// even when the phone layout has tall, narrow tiles.
function drawLinks(grid,board){
 grid.querySelector('.links')?.remove()
 const links=Object.keys(board).filter(x=>board[x]?.to!==undefined)
 if(!links.length||!grid.offsetWidth)return
 const center=x=>{
  if(grid.classList.contains('circuit'))x%=20
  const el=grid.querySelector('[data-x="'+x+'"]')
  return [el.offsetLeft+el.offsetWidth*.5,el.offsetTop+el.offsetHeight*.72]
 }
 const paths=links.map(key=>{
  const x=+key,to=board[x].to,[a,b]=center(x),[c,d]=center(to)
  const length=Math.hypot(c-a,d-b),angle=Math.atan2(d-b,c-a)*180/Math.PI
  const w=grid.clientWidth<480?6:9
  let art
  if(to>x){
   const count=Math.max(3,Math.round(length/15))
   let rails=`M0 ${-w}H${length}M0 ${w}H${length}`
   for(let i=0;i<count;i++)rails+=`M${(i+.5)*length/count} ${-w}v${w*2}`
   art=`<path d="${rails}" stroke="#603a19" stroke-width="5"/><path d="${rails}" stroke="#ffcf66" stroke-width="2.5"/>`
  }else{
   const curve=`M0 0 C${length*.33} ${w*4} ${length*.67} ${-w*4} ${length} 0`
   art=`<path d="${curve}" stroke="#562c45" stroke-width="12"/><path d="${curve}" stroke="#f57984" stroke-width="8"/><path d="${curve}" stroke="#ffda92" stroke-width="4" stroke-dasharray="1 13"/>
   <ellipse rx="11" ry="9" fill="#f57984" stroke="#562c45" stroke-width="2"/>${[-4,4].map(y=>`<circle cx="-3" cy="${y}" r="3" fill="white"/><circle cx="-4" cy="${y}" r="1.6" fill="#312137"/>`).join('')}`
  }
  return `<g data-link="${x}" transform="translate(${a} ${b}) rotate(${angle})">${art}</g>`
 }).join('')
 grid.insertAdjacentHTML('beforeend',`<svg class=links aria-hidden="true" fill="none" stroke-linecap="round">${paths}</svg>`)
}
new ResizeObserver(()=>{
 if(game)drawLinks($('track'),game.board)
}).observe($('track'))
function rideLink(step,old){
 const {from,to,ids}=step,up=to>from
 const grid=$('track'),token=grid.querySelector('[data-id="'+ids[0]+'"]'),a=old.get(ids[0])
 announce(`<div class="boardCue ${up?'gain':'loss'}"><span><small>Tile effect</small>${up?'Ladder':'Snake'}</span><b>${up?'↑':'↓'}</b><span>Tile ${game.laps?game.space(to)||20:to}</span></div>`)
 grid.querySelector('[data-link="'+game.space(from)+'"]')?.classList.add('riding')
 if(!a||!token)return
 token.closest('.pack').style.zIndex=6
 const b=token.getBoundingClientRect(),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
 const length=Math.hypot(dx,dy)||1
 const keys=Array.from({length:41},(_,i)=>{
  const t=i/40,progress=up?t-.018*Math.sin(t*10*Math.PI):t*t*(3-2*t)
  const sway=up?3*Math.sin(t*10*Math.PI):12*(grid.clientWidth<480?6:9)*progress*(1-progress)*(1-2*progress)
  return {transform:`translate(${dx*(1-progress)+dy*sway/length}px,${dy*(1-progress)-dx*sway/length}px) scale(${1+.19*Math.sin(t*Math.PI)})`}
 })
 token.animate(keys,{duration:1240,delay:120,fill:'backwards'})
}
