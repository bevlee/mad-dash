const directItemCopy=featureEnabled('direct-ability-copy')
const shortCatchUp=featureEnabled('short-catch-up')
const itemEffects={Feather:'+1 tile',Backstep:'−1 tile',Reroll:items.Reroll,'Grounded':groupMovesRemoved?'Block pushes until your next turn':'Block pushes and pulls until your next turn','Boost':'+3 tiles','Power up':'+1 movement on your next 3 turns','Honey':'Drop Honey one tile behind you','Cleanse':'Clear Slowed','Catch up':shortCatchUp?'+5 movement':'+5 tiles'}
const signedMove=v=>(v>0?'+':'−')+Math.abs(v)
function movementNumber(n){
 return `<i class="moveValue ${n<0?'backward':'forward'}">${signedMove(n)}</i>`
}
function changeText(p,n,result=modifier(p,n)){
 if(ricochets(p)&&n<0)return signedMove(n)+' → '+signedMove(result)
 return result===n?signedMove(n):signedMove(n)+' × 2 → '+signedMove(result)
}
function doubleBadge(n){
 return `<button type="button" class="doubleBadge" data-base="${n}" aria-label="Double Trouble ×2. Show how ${signedMove(n)} becomes ${signedMove(2*n)}" aria-controls="effectHelp" aria-expanded="false"><i>${abilities[6]}</i>×2</button>`
}
function changeMarkup(p,n,result=modifier(p,n)){
 if(ricochets(p)&&n<0)return signedMove(n)+' → '+movementNumber(result)
 if(result===n)return movementNumber(n)
 return '<span class="doubleMath">'+signedMove(n)+' '+doubleBadge(n)+' = '+movementNumber(result)+'</span>'
}
function bubbleDescription(board){
 const snake=Object.entries(board).some(([x,t])=>t?.to<Number(x))
 if(dryTracks)return snake?'Block one forced backward move, including a backward tile or snake.':items.Bubble
 return snake?'Block one Slowed hit or forced backward move, including a backward tile or snake.':items.Bubble
}
function itemSummary(item,p,format=changeText){
 if(shortCatchUp&&item==='Catch up')return directItemCopy?'+5 tiles':itemEffects[item]
 if(item==='Bubble')return bubbleDescription(game.board)
 if(itemMoves[item]){
  const distance=itemDistance(p,item)
  return format(p,itemMoves[item],distance)+(Math.abs(distance)===1?' tile':' tiles')
 }
 if(item==='Power up')return format(p,1)+' movement on your next 3 turns'
 return itemEffects[item]
}
function itemDescription(item,p,board){
 if(directItemCopy&&itemMoves[item]&&p.character!==6){
  if(item==='Backstep'&&ricochets(p))return 'Ricochet moves you forward 1 tile instead.'
  return items[item]
 }
 if(item==='Catch up'&&featureEnabled('first-race-copy'))return items[item]
 if(shortCatchUp&&item==='Catch up')return directItemCopy?'+5 tiles':itemEffects[item]
 if(item==='Bubble')return bubbleDescription(board??game.board)
 if(item==='Power up')return itemSummary(item,p)+'.'
 if(itemMoves[item])return itemSummary(item,p)+'.'+(item==='Catch up'?' Only drawn in the bottom three.':'')
 return items[item]
}
const itemArt={
 Feather:['#a1f2ce','<path fill="white" d="M10 36Q4 9 40 5Q44 15 37 22L26 24L34 27Q23 39 10 36Z"/><path d="M5 43L31 15"/>'],
 Backstep:['#ffb99c','<path fill="white" d="M5 24L24 6V17H42V31H24V42Z"/>'],
 Bubble:['#99dcff','<circle cx="24" cy="24" r="19" fill="#cffaff"/><path d="M12 21Q13 13 22 11" stroke="white" stroke-width="5"/><path d="M28 37Q35 35 37 29" stroke="#6098dd"/>'],
 Reroll:['#d8bbff','<path d="M39 12A19 19 0 1 0 42 30M39 4V13H30" fill="none"/><rect x="14" y="14" width="20" height="20" rx="4" fill="white"/><path d="M20 20h1M27 28h1"/>'],
 'Grounded':['#85e0f4','<circle cx="24" cy="10" r="5" fill="#fff"/><path stroke="#173331" stroke-width="8" d="M24 16v24M13 21h22M7 30q17 23 34 0"/><path stroke="#fffdf2" stroke-width="3" d="M24 16v24M13 21h22M7 30q17 23 34 0"/><path fill="#fffdf2" d="m4 25 10 3-8 7zm40 0-10 3 8 7z"/>'],
 'Boost':['#ff966e','<path fill="#fff9db" d="M5 12h10l9 12-9 12H5l9-12Z"/><path fill="#ffdd42" d="M22 8h10l12 16-12 16H22l11-16Z"/>'],
 'Power up':['#c6abff','<path fill="#fff9db" d="M6 23 24 5l18 18H31v15H17V23Z"/><path d="M18 43h12"/>'],
 'Catch up':['#75dafa','<path fill="#ffbd36" d="M15 25 5 42l17-8Z"/><path fill="#ff7959" d="m18 18-10 2-5 10 15-2m12 2-2 10-10 5 2-14"/><path fill="#fffbe3" d="M12 26Q25 5 43 5q-1 19-21 31Z"/><circle fill="#73d8fa" cx="31" cy="17" r="5"/>'],
 'Honey':['#ffe396','<path fill="#ffac19" d="M16 12h16l3 6q8 6 6 17-2 9-17 9T7 35q-2-11 6-17Z"/><path fill="#bc7033" d="M13 6h22v7H13z"/><path fill="#ffdf48" d="M14 13h20l3 7q-3 5-7 1v7a4 4 0 0 1-8 0v-8q-7 7-11 0Z"/><path fill="none" stroke="#fff2ad" d="M13 28q-1 7 5 9"/>'],
 'Cleanse':['#80ecd1','<path fill="#fffdf1" d="M24 4Q10 21 10 29a14 14 0 0 0 28 0Q38 21 24 4Z"/><path fill="#ffde47" d="m36 4 2 8 7 2-7 3-2 7-3-7-7-3 7-2Z"/><path d="m17 29 5 5 9-10" fill="none"/>']
}
function itemIcon(item){
 const [color,art]=itemArt[item]
 return `<i class="itemIcon" style="--itemTint:${color}" aria-hidden="true"><svg viewBox="0 0 48 48" stroke="#173331" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${art}</svg></i>`
}
function revealItem(stage,chain){
 const {p,item,effect,pouch}=chain.at(-1)
 const recent=chain.slice(-4,-1)
 stage.innerHTML=`<div class="itemFlash" style="--racer:${racers[p.id][1]}">
 <div class="flashRail"></div>
 <div class="flashBody">
 <div class="flashFace">${face(p)}</div>
 <div class="flashWords"><b>${p.name} · ${pouch?'Lucky Pouch':'Item'}</b><strong>${item}</strong><span>${effect||itemSummary(item,p)}</span></div>
 ${itemIcon(item)}
 </div>
 ${recent.length?`<div class="itemChain"><b>Chain ×${chain.length}</b>${recent.map(entry=>face(entry.p)+itemIcon(entry.item)+'<span>›</span>').join('')}${face(p)}${itemIcon(item)}</div>`:''}
 </div>`
}
