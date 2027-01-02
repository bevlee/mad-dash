function presets(laps){return {'Classic':laps?lapClassicBoard:classicBoard,'Snakes & Ladders':laps?lapSnakesBoard:snakesBoard}}
function savedJSON(key){
 try{const raw=stored(key);if(raw)return JSON.parse(raw)}catch{}
}
let selectedBoard=dryTracks?cleanBoard(savedJSON('selectedBoard')):savedJSON('selectedBoard')||cleanBoard()
function boardName(board){
 const laps=(online?.format??selectedFormat)==='laps'
 const levels=presets(laps),key=JSON.stringify(cleanBoard(board,laps))
 return Object.keys(levels).find(name=>JSON.stringify(levels[name])===key)||'Custom'
}
function boardOption(el,board,edit=true){
 el.innerHTML=`<div class=ruleLine><b>${settingsPopup?'Edit track':edit?'Edit board':'View board'}</b><button type=button class=plain>${boardName(board)} ›</button></div>`
 el.querySelector('.ruleLine').onclick=()=>openLevel(board,edit)
}
// Five columns, seven rows. Start partway down the left edge so the
// preset snakes descend and ladders climb on the loop as well.
function loopCell(x){
 const col=Math.max(1,Math.min(5,x-3,19-x))
 const row=7-boardRow(x,true)
 const dir=x<4?'downward':x<8?'right':x<14?'turn':x<18?'left':'downward'
 return {style:`style="grid-area:${row}/${col}"`,arrow:`<i aria-hidden="true" class="connector ${dir}"></i>`}
}
function positionLabel(p){
 return game.laps?'Lap '+Math.min(2,1+Math.floor(p.x/20))+' · '+(game.space(p.x)?'Tile '+game.space(p.x):'Line'):'Tile '+tileNumber(p.x)
}
function cellNumber(i){
 const x=finishTile-i
 if(boardRow(x)%2)return x
 return x+4-2*(x%5)
}
const giftIcon=`<svg class="giftIcon" aria-hidden="true" viewBox="0 0 40 40" stroke="#173331" stroke-width="2.4" stroke-linejoin="round"><path fill="#fffdf1" d="M4 12h32v23H4z"/><path fill="#ff9864" d="M2 10h36v8H2zM16 10h8v25h-8zM20 10Q6 11 10 4Q16 -1 20 10Q29 -2 31 6Q31 11 20 10Z"/></svg>`
const mudIcon=`<svg class="mudIcon" aria-hidden="true" viewBox="0 0 44 40" fill="#995334" stroke="#432737" stroke-width="2.2" stroke-linejoin="round">
 <path d="M9 23C0 19 4 13 13 17L10 10Q11 5 16 10L22 18Q24 4 30 7Q34 9 29 18Q44 11 39 22L34 25C46 29 40 35 30 33C24 39 14 37 12 33C1 35-2 26 9 23Z"/>
 <path fill="#66372c" stroke="none" d="M6 28Q13 23 24 26T38 28Q36 32 28 30Q22 36 13 30Q8 32 6 28"/>
 <circle cx="5" cy="9" r="2.4"/><circle cx="38" cy="6" r="3"/>
 <path fill="none" stroke="#ffc187" stroke-width="2.5" stroke-linecap="round" d="M11 25Q14 22 19 23M26 15L28 11M23 31L26 30"/>
</svg>`
function tileFace(x,t){
 if(x===0)return 'Start'
 if(t?.to!==undefined)return ''
 return t==='mud'?mudIcon:t==='box'?giftIcon:t?movementNumber(t):''
}
function boardFace(x,t){
 const label=t==='mud'?'Mud':t==='box'?'Item':''
 return tileFace(x,t)+(label?'<em>'+label+'</em>':'')
}
function connector(x){
 if(x===finishTile)return ''
 const dir=boardRow(x)!==boardRow(x+1)?'turn':boardRow(x)%2?'left':'right'
 return '<i aria-hidden="true" class="connector '+dir+'"></i>'
}
function tileTone(x,t,laps=false){
 if(t?.to!==undefined)return t.to>x?'ladder':'snake'
 return x===(laps?20:finishTile)?'flag':t>0?'up':t<0?'down':t||''
}
function previewCells(circuit,cellInfo){
 return Array.from({length:circuit?20:finishTile+1},(_,i)=>{
  const x=circuit?i:cellNumber(i),cell=circuit?loopCell(x):null,line=circuit&&!x
  const {t,label,extra='',selected=false,disabled=false}=cellInfo(x)
  return `<button type=button ${cell?.style||''} class="tile ${line?'flag':tileTone(x,t,circuit)} ${extra}" data-x="${x}" aria-pressed="${selected}" aria-label="Tile ${tileNumber(x,circuit)}, ${label}" ${disabled?'disabled':''}>${cell?cell.arrow:connector(x)}<small>${tileNumber(x,circuit)}</small><strong>${line?'':tileFace(x,t)}</strong></button>`
 }).join('')
}
function saveTrack(board){
 const name=boardName(board)
 if(online){
  if(online.host!==online.id||online.roundId!==undefined||!online.connected||!transmit({type:'settings',board}))return false
 }
 if(name==='Custom')remember('customBoard',JSON.stringify(board))
 if(!online){
  selectedBoard=board
  updateOptions()
  remember('selectedBoard',JSON.stringify(name==='Snakes & Ladders'?snakesBoard:board))
  if(settingsPopup)syncGameSettings()
  else boardOption($('boardOption'),board)
 }
 return true
}
function openLevel(board,edit){
 if(online&&(online.host!==online.id||online.roundId!==undefined))return
 const panel=$('levelEditor')
 const circuit=(online?.format??selectedFormat)==='laps'
 let draft=cleanBoard(board,circuit),selected=1,placing=null
 const custom=savedJSON('customBoard')
 const options=presets(circuit)
 if(custom)options.Custom=custom
 if(boardName(draft)==='Custom')options.Custom=draft
 const itemsOn=setupItems().enabled
 const boxesOff=rememberItems&&!itemsOn
 const visibleTile=x=>boxesOff&&draft[x]==='box'?undefined:draft[x]
 panel.innerHTML=`<div class=bar><h2 id=levelTitle>${settingsPopup?(edit?'Track editor':'Track preview'):edit?'Level editor':'Board preview'}</h2><button class=plain id=cancelLevel>${edit?'Cancel':'Close'}</button></div>
 ${edit?'<div class=presets>'+Object.keys(options).map(name=>`<button>${name}</button>`).join('')+'</div>':''}
 <div class=board><div class=track id=levelGrid></div></div>
 <div id=levelTools></div><p id=levelHint role=status></p>
 ${edit?'<button id=saveLevel class=primary>Use board</button>':''}`
 if(settingsPopup&&edit)$('saveLevel').textContent='Save'
 $('cancelLevel').onclick=()=>panel.close()
 const grid=$('levelGrid')
 grid.classList.toggle('circuit',circuit)
 const destination=x=>circuit&&!x&&placing==='ladder'?20:x
 const observer=new ResizeObserver(()=>drawLinks(grid,draft))
 observer.observe(grid)
 panel.addEventListener('close',()=>observer.disconnect(),{once:true})
 const effects=[['Regular',null],['+1',1],['+2',2],['+3',3],['−1',-1],['−2',-2],['−3',-3],...(dryTracks?[]:[['Mud','mud']]),[giftTileName,'box'],['Ladder','ladder'],['Snake','snake']]
 function allowed(x,type=placing){
  return validLink(selected,x,circuit)&&(type==='ladder'?x>selected:x<selected)
 }
 function render(){
  const t=visibleTile(selected),name=boardName(draft)
  for(const button of panel.querySelectorAll('.presets button'))button.setAttribute('aria-pressed',button.textContent===name)
  grid.innerHTML=previewCells(circuit,x=>{
   const v=visibleTile(x),target=placing&&allowed(destination(x))
   const disabled=placing?!target&&x!==selected:edit&&(x===0||!circuit&&x===finishTile)
   return {t:v,label:tileDetails(x,v,draft,itemsOn)[0],selected:selected===x,disabled,
    extra:(v==='box'&&!itemsOn?'inactive ':'')+(target?'validEnd':'')}
  })
  drawLinks(grid,draft)
  const tools=$('levelTools')
  tools.innerHTML=`<b>Tile ${tileNumber(selected,circuit)} · ${tileDetails(selected,t,draft,itemsOn)[0]}</b>`
  if(edit){
   const current=t?.to!==undefined?tileTone(selected,t,circuit):t??null
   effects.forEach(([label,value])=>{
    const button=document.createElement('button')
    button.textContent=label
    if(value==='box'&&boxesOff)button.disabled=true
    button.className='tool '+tileTone(selected,value,circuit)
    if(value==='ladder'||value==='snake'){
     button.disabled=!Array.from({length:(circuit?20:finishTile)+1},(_,x)=>x).some(x=>allowed(x,value))
    }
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
   if(beginnerCopy&&boxesOff){
    const hint=document.createElement('small')
    hint.textContent='Turn on Items in Game settings to add gift tiles.'
    tools.append(hint)
   }
   $('saveLevel').disabled=!!placing
  }
  if(!placing&&t==='mud')$('levelHint').innerHTML=effectText(mudHelp)
  else $('levelHint').textContent=placing?`Pick a highlighted tile on a ${placing==='ladder'?'higher':'lower'} row or tap ${tileNumber(selected,circuit)} to cancel.`:
   t==='box'&&!itemsOn?(beginnerCopy?'Turn on Items in Game settings to collect items here.':'Items are off.'):tileDetails(selected,t,draft,itemsOn)[1]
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
  draft=cleanBoard(options[button.textContent],circuit)
  placing=null;render()
 }
 if(edit)$('saveLevel').onclick=()=>{
  if(placing||online&&online.host!==online.id)return
  if(online&&!online.connected){$('levelHint').textContent='Reconnecting…';return}
  if(!saveTrack(draft))return
  panel.close()
 }
 panel.showModal()
 render()
}

// Draw in local pixel coordinates so the rails and snake heads stay round
// even when the phone layout has tall, narrow tiles.
function linkArt(up,length,w,width,height){
 if(up){
   const count=Math.max(3,Math.round(length/15))
   let rails=`M0 ${-w}H${length}M0 ${w}H${length}`
   for(let i=0;i<count;i++)rails+=`M${(i+.5)*length/count} ${-w}v${w*2}`
   return `<path d="${rails}" stroke="#603a19" stroke-width="5"/><path d="${rails}" stroke="#ffcf66" stroke-width="2.5"/>`
 }
 // The sprite faces up, with a neck one quarter of its width at the bottom.
 // Draw from the landing tile to the neck, then finish under the head.
 const bodyScale=Math.min(w===6?38:48,height*.46,width*.78,length*.68)
 const size=bodyScale*.78
 // Clip the short tongue baked into the sprite and draw a longer fork in head coordinates.
 const tongue='M.5 .15 C.69 .02 .31 -.015 .46 -.18 L.38 -.32 M.46 -.18 L.6 -.27'
 const tilt=Math.atan2(w*3,length/3),neck=size*.39
 const nx=neck*Math.cos(tilt),ny=neck*Math.sin(tilt)
 const reach=(length-nx)/3
 const curve=`M0 0 C${reach} ${w*4} ${length-nx-reach} ${-ny-reach*Math.tan(tilt)} ${length-nx} ${-ny} L${length} 0`
 return `<path d="${curve}" stroke="#370c24" stroke-width="${bodyScale*.26}"/><path d="${curve}" stroke="#ff4557" stroke-width="${bodyScale*.20}"/><path d="${curve}" stroke="#ffce16" stroke-width="${bodyScale*.11}" stroke-dasharray="2 11" stroke-dashoffset="6"/>
 <g transform="translate(${length} 0) rotate(${tilt*180/Math.PI+90}) scale(${size}) translate(-.5 -.54)">
  <path d="${tongue}" stroke="#9b103b" stroke-width=".088" stroke-linejoin="round"/>
  <path d="${tongue}" stroke="#ff4262" stroke-width=".047" stroke-linejoin="round"/>
  <svg width="1" y=".115" height=".885" overflow="hidden"><use href="#snakeHead" y="-.115"/></svg>
 </g>`
}
function drawLinks(grid,board){
 grid.querySelector('.links')?.remove()
 grid.querySelectorAll('.snakeEnd').forEach(tile=>tile.classList.remove('snakeEnd'))
 const links=Object.keys(board).filter(x=>board[x]?.to!==undefined)
 if(!links.length||!grid.offsetWidth)return
 const center=(x,snakeHead=false)=>{
  if(grid.classList.contains('circuit'))x%=20
  const el=grid.querySelector('[data-x="'+x+'"]')
  return [el.offsetLeft+el.offsetWidth*.5,el.offsetTop+el.offsetHeight*(snakeHead ? .65 : .72)]
 }
 const paths=links.map(key=>{
  const x=+key,to=board[x].to,[a,b]=center(x),[c,d]=center(to,to<x)
  const length=Math.hypot(c-a,d-b),angle=Math.atan2(d-b,c-a)*180/Math.PI
  const w=grid.clientWidth<480?6:9
  const tile=grid.querySelector('[data-x="'+to+'"]')
  if(to<x)tile.classList.add('snakeEnd')
  const art=linkArt(to>x,length,w,tile?.offsetWidth,tile?.offsetHeight)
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
 announce(`<div class="boardCue ${up?'gain':'loss'}"><span><small>Tile effect</small>${up?'Ladder':'Snake'}</span><b>${up?'↑':'↓'}</b><span>Tile ${tileNumber(game.space(to),game.laps)}</span></div>`)
 const link=grid.querySelector('[data-link="'+game.space(from)+'"]')
 link?.classList.add('riding')
 if(reducedMotion()||!a||!token)return
 token.closest('.pack').style.zIndex=6
 const b=token.getBoundingClientRect(),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
 const length=Math.hypot(dx,dy)||1
 // Follow the rendered snake between the two packs.
 const path=up?null:link?.querySelector('path'),matrix=path?.getScreenCTM()
 const distance=path?.getTotalLength()
 const keys=Array.from({length:41},(_,i)=>{
  const t=i/40,progress=up?t-.018*Math.sin(t*10*Math.PI):t*t*(3-2*t)
  if(matrix){
   const point=path.getPointAtLength(distance*progress).matrixTransform(matrix)
   const blend=Math.min(1,t*6,(1-t)*6)
   const x=dx*(1-progress)*(1-blend)+(point.x-b.left-b.width/2)*blend
   const y=dy*(1-progress)*(1-blend)+(point.y-b.top-b.height/2)*blend
   return {transform:`translate(${x}px,${y}px) scale(${1+.19*Math.sin(t*Math.PI)})`}
  }
  const sway=up?3*Math.sin(t*10*Math.PI):0
  return {transform:`translate(${dx*(1-progress)+dy*sway/length}px,${dy*(1-progress)-dx*sway/length}px) scale(${1+.19*Math.sin(t*Math.PI)})`}
 })
 token.animate(keys,{duration:1240,delay:120,fill:'backwards'})
}
