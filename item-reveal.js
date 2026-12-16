const itemEffects={'Boost':'+3 tiles','Power up':'+1 for 3 rolls','Banana':'Throw 3 peels','Cleanse':'Clear stun','Leader stun':'Stun leader','Catch up':'+5 tiles'}
const itemArt={
 'Boost':['#ff966e','<path fill="#fff9db" d="M5 12h10l9 12-9 12H5l9-12Z"/><path fill="#ffdd42" d="M22 8h10l12 16-12 16H22l11-16Z"/>'],
 'Power up':['#c6abff','<path fill="#fff9db" d="M6 23 24 5l18 18H31v15H17V23Z"/><path d="M18 43h12"/>'],
 'Catch up':['#75dafa','<path fill="#ffbd36" d="M15 25 5 42l17-8Z"/><path fill="#ff7959" d="m18 18-10 2-5 10 15-2m12 2-2 10-10 5 2-14"/><path fill="#fffbe3" d="M12 26Q25 5 43 5q-1 19-21 31Z"/><circle fill="#73d8fa" cx="31" cy="17" r="5"/>'],
 'Banana':['#ffdf55','<path fill="#ffb925" d="M20 6h8l-1 7q1 15 17 16-4 9-18 3Q13 40 3 30q16-3 18-17Z"/><path fill="#fff6b7" d="M22 21q2 14-9 18 17 6 16-16"/><path d="M20 6h8"/>'],
 'Leader stun':['#b6a3ff','<path fill="#ffdd42" d="M4 13 15 21 24 9l9 12 11-8-6 22H10Z"/><path fill="#fffdf2" d="m25 13-7 14h6l-4 16 13-21h-7l5-9Z"/>'],
 'Cleanse':['#80ecd1','<path fill="#fffdf1" d="M24 4Q10 21 10 29a14 14 0 0 0 28 0Q38 21 24 4Z"/><path fill="#ffde47" d="m36 4 2 8 7 2-7 3-2 7-3-7-7-3 7-2Z"/><path d="m17 29 5 5 9-10" fill="none"/>']
}
function itemIcon(item){
 const [color,art]=itemArt[item]
 return `<i class="itemIcon" style="--itemTint:${color}" aria-hidden="true"><svg viewBox="0 0 48 48" stroke="#173331" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${art}</svg></i>`
}
function revealItem(stage,chain){
 const {p,item,effect}=chain.at(-1)
 const recent=chain.slice(-4,-1)
 stage.innerHTML=`<div class="itemFlash" style="--racer:${racers[p.id][1]}">
 <div class="flashRail"></div>
 <div class="flashBody">
 <div class="flashFace">${face(p)}</div>
 <div class="flashWords"><b>${p.name}</b><strong>${item}</strong><span>${effect||itemEffects[item]}</span></div>
 ${itemIcon(item)}
 </div>
 ${recent.length?`<div class="itemChain"><b>Chain ×${chain.length}</b>${recent.map(entry=>face(entry.p)+itemIcon(entry.item)+'<span>›</span>').join('')}${face(p)}${itemIcon(item)}</div>`:''}
 </div>`
}
