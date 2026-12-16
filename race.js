const racers = [
 ['Alice','#ff967e','At turn end, push every other racer back 1, then advance 1.'],
 ['Bob','#ffc953','Add 1 to every roll.'],
 ['Charlie','#a59bff','Move 4 without rolling. Power Up still applies.'],
 ['Dane','#6fcdf7','After rolling, take the result or move exactly 3.'],
 ['Edward','#ffa2d4','At turn end, pull everyone else 1 tile toward you.'],
 ['Froggy','#9adb78','Land with another racer to leap 3. Can chain.']
]
const abilities=['Move Back!','One More','Steady','Take Three','Gravity','Leap Frog']
const track={2:2,3:'box',5:-1,7:'stun',8:'box',9:3,11:-3,13:'box',14:1,16:'stun',17:'box',19:-2}
const items={
 'Leader stun':'Stun the leading active racer. Can hit you!',
 'Boost':'Move 3 now.',
 'Power up':'Add 1 to each of your next 3 moves from a roll or Charlie’s fixed move.',
 'Banana':'Roll 3 dice. Throw one peel per die that many tiles behind you. Overlapping peels bounce back one tile at a time. Throws past Start land on Start. If a peel is already there, the extra peel falls off. Landing on a peel stuns you and clears it.',
 'Cleanse':'Clear your stun immediately and keep your next move.',
 'Catch up':'Move 5 now. Only drawn in the bottom three.'
}
function points(n,rank){
 const base=n-rank+1
 return base+([4,2,1][rank-1] ?? 0)
}
// Player IDs are stable palette slots. Character IDs select powers and face shapes.
const palette=['Coral','Gold','Lilac','Blue','Pink','Green']
// Names are interpolated into HTML text and quoted SVG attributes.
function escapeName(value){
 if(typeof value!=='string')return ''
 return Array.from(value.trim()).slice(0,24).join('').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
function makeRoster(picks){
 const choices=picks.map(p=>p.character??p)
 const reserved=new Set(choices)
 const used=new Set()
 return picks.map((pick,i)=>{
  const character=choices[i]
  const id=pick.id??(used.has(character)
   ? palette.findIndex((_,slot)=>!reserved.has(slot)&&!used.has(slot))
   : character)
  if(!palette[id]||used.has(id)||!racers[character])throw Error('Invalid player or colour')
  used.add(id)
  const duplicate=choices.indexOf(character)!==choices.lastIndexOf(character)
  return {id,character,name:pick.name||(duplicate?palette[id]+' ':'')+racers[character][0]}
 })
}
// Simulations run to completion. Live games pause at each visible event.
// An item starts on top of the current action, which resumes from the updated board.
function finishSteps(steps){
 let result
 do{result=steps.next()}while(!result.done)
 return result.value
}
class Playback{
 constructor(){this.stack=[]}
 start(steps){
  const result=steps.next()
  if(result.done)return false
  this.stack.push(steps)
  return true
 }
 resume(){
  while(this.stack.length){
   if(!this.stack.at(-1).next().done)return true
   this.stack.pop()
  }
  return false
 }
}
class Race{
 constructor(ids,random=Math.random,emit=()=>{}){
  this.random=random; this.emit=emit; this.peels=[]
  this.players=makeRoster(ids).map((player,i)=>({...player,i,x:0,stats:{rolls:0,rollSum:0,ones:0,sixes:0,forward:0,back:0,pushed:0,pulled:0,stuns:0,hits:0,used:0,pickups:0,leaps:0,cleanses:0,skips:0},bag:[],power:0,stun:false,place:0}))
  this.cut=Math.ceil(ids.length/2);this.finished=0;this.turn=0;this.moves=0
 }
 get over(){return this.finished>=this.cut}
 get current(){return this.players[this.turn]}
 active(){return this.players.filter(p=>!p.place).sort((a,b)=>b.x-a.x||a.i-b.i)}
 standings(){
  const list=[...this.players.filter(p=>p.place).sort((a,b)=>a.place-b.place),...this.active()]
  return list.map((p,i)=>{
   const tied=p.place?[p]:list.filter(q=>q.x===p.x)
   const rank=p.place||list.indexOf(tied[0])+1
   const score=tied.reduce((a,_,j)=>a+points(list.length,rank+j),0)/tied.length
   return {...p,rank,score}
  })
 }
 draw(p){return finishSteps(this.drawSteps(p))}
 *drawSteps(p){
  if(p.bag.length>=2)return
  const last=this.active().slice(-3).includes(p)
  const pool=Object.keys(items).filter(item=>last||item!=='Catch up')
  const item=pool[Math.floor(this.random()*pool.length)]
  p.stats.pickups++;p.bag.push(item);yield this.emit(p.name+' picked up '+item,{kind:'pickup',id:p.id})
 }
 move(...args){return finishSteps(this.moveSteps(...args))}
 *moveSteps(p,d,seen=new Set()){
  if(this.over||p.place||!d)return
  const direction=Math.sign(d)
  let from=p.x,to=Math.max(0,Math.min(20,from+d))
  if(from===to)return
  for(let remaining=Math.abs(to-from);remaining>0;remaining--){
   if(p.place||this.over)return
   const x=p.x+direction
   if(x<0||x>20)return
   p.x=x
   p.stats[direction>0?'forward':'back']++
   if(x===20)p.place=++this.finished
   yield this.emit('',{kind:'hop',ids:[p.id],from,to,end:x===to})
   if(x===20){
    yield this.emit(p.name+' finished #'+p.place,{kind:'finish',id:p.id,place:p.place})
    return
   }
   if(track[x]==='box'&&!p.place&&!this.over)yield* this.drawSteps(p)
   if(p.place||this.over)return
   // A boost during a hop shifts the starting point for any remaining steps.
   if(p.x!==x){
    if(remaining===1)return
    from=p.x;to=Math.max(0,Math.min(20,from+direction*(remaining-1)))
   }
  }
  yield this.emit(p.name+' '+(d>0?'+':'')+(to-from)+' → tile '+to,{kind:'land'})
  if(p.place||this.over||p.x!==to)return
  yield* this.landSteps(p,seen)
 }
 land(...args){return finishSteps(this.landSteps(...args))}
 *landSteps(p,seen){
  const to=p.x
  const peel=this.peels.indexOf(to)
  if(peel!==-1){
   this.peels.splice(peel,1)
   yield* this.stunSteps(p,'Banana')
  }
  if(p.place||this.over||p.x!==to)return
  // A leap leaves the tile before its printed effect resolves.
  if(seen.has(to))return
  seen.add(to)
  if(p.character===5&&to>0&&this.active().some(q=>q!==p&&q.x===to)){
   p.stats.leaps++
   yield this.emit(p.name+' leaps 3 tiles!',{kind:'skill',id:p.id,title:abilities[p.character],targets:[p.id]});yield* this.moveSteps(p,3,seen);return
  }
  const t=track[to]
  if(t==='stun'&&peel===-1)yield* this.stunSteps(p,'Tile '+to)
  if(typeof t==='number'){
   yield this.emit(p.name+(t>0?' moves forward ':' moves back ')+Math.abs(t)+(Math.abs(t)===1?' tile':' tiles'),{kind:'tile',x:to,targets:[p.id]})
   yield* this.moveSteps(p,t,seen)
  }
 }
 gravity(...args){return finishSteps(this.gravitySteps(...args))}
 *gravitySteps(p){
  let group=this.players.filter(q=>!q.place&&q.x!==p.x)
  if(!group.length)return
  yield this.emit('Everyone moves 1 tile closer to '+p.name+'.',{kind:'skill',id:p.id,title:abilities[p.character],targets:group.map(q=>q.id)})
  if(p.place||this.over)return
  group=group.filter(q=>!q.place&&q.x!==p.x)
  if(!group.length)return
  // Land together before resolving pickups and landing effects in seat order.
  for(const q of group){
   const delta=Math.sign(p.x-q.x)
   q.x+=delta
   q.stats[delta>0?'forward':'back']++
   p.stats[delta>0?'pulled':'pushed']++
  }
  const landed=new Map(group.map(q=>[q,q.x]))
  yield this.emit('',{kind:'hop',ids:group.map(q=>q.id),gravity:p.id,end:true})
  for(const q of group)if(!q.place&&track[landed.get(q)]==='box')yield* this.drawSteps(q)
  for(const q of group){
   if(this.over)break
   if(!q.place&&q.x===landed.get(q))yield* this.landSteps(q,new Set())
  }
 }
 applyStun(p){
  if(!p.stun)p.stats.stuns++
  p.stun=true
 }
 stun(p,source){return finishSteps(this.stunSteps(p,source))}
 *stunSteps(p,source){
  this.applyStun(p)
  yield this.emit(p.name+' is stunned',{kind:'stun',source,targets:[p.id]})
 }
 debug(...args){return finishSteps(this.debugSteps(...args))}
 *debugSteps({target,command,item,slot,tiles}){
  const p=this.players.find(q=>q.id===target)
  if(this.over||!p||p.place)return false
  const info={kind:'debug',id:p.id,targets:[p.id]}
  if(command==='give'){
   if(typeof item!=='string'||!Object.hasOwn(items,item))return false
   if(p.bag.length<2)p.bag.push(item)
   else if(slot===0||slot===1)p.bag[slot]=item
   else return false
   yield this.emit('Debug · '+p.name+' received '+item,info)
  }else if(command==='back'){
   if(!Number.isSafeInteger(tiles)||tiles<1||!p.x)return false
   const distance=Math.min(tiles,p.x)
   yield this.emit('Debug · '+p.name+' moves back '+distance,info)
   yield* this.moveSteps(p,-distance)
   if(p.place&&p===this.current)this.advance()
  }else return false
  return true
 }
 throwBananas(...args){return finishSteps(this.throwBananasSteps(...args))}
 *throwBananasSteps(p){
  // Item dice are independent of movement bonuses and roll awards.
  const dice=Array.from({length:3},()=>1+Math.floor(this.random()*6))
  const origin=p.x
  const info={id:p.id,targets:[p.id],dice,origin}
  yield this.emit(p.name+' throws three peels',{...info,kind:'banana'})
  for(const [index,d] of dice.entries()){
   if(this.over)return
   let from=origin,to=Math.max(0,from-d)
   while(to>0&&this.peels.includes(to)){
    yield this.emit('Bounce on tile '+to,{...info,kind:'peel',index,from,to,bounce:true})
    if(this.over)return
    from=to;to--
   }
   const fellOff=to===0&&this.peels.includes(0)
   if(!fellOff)this.peels.push(to)
   const msg=fellOff?'Peel fell off':to===0?'Peel on Start':'Peel on tile '+to
   yield this.emit(msg,{...info,kind:'peel',index,from,to,fellOff})
  }
 }
 botItem(p){
  if(p.stun&&p.bag.includes('Cleanse'))return p.bag.indexOf('Cleanse')
  return p.bag.findIndex(t=>t!=='Cleanse'&&(t!=='Leader stun'||this.active()[0]!==p))
 }
 use(...args){return finishSteps(this.useSteps(...args))}
 *useSteps(p,index){
  if(this.over||p.place||!Number.isInteger(index)||!p.bag[index])return
  if(p.bag[index]==='Cleanse'&&!p.stun)return
  p.stats.used++
  const [item]=p.bag.splice(index,1)
  if(item==='Banana')return yield* this.throwBananasSteps(p)
  if(item==='Cleanse'){p.stats.cleanses++;p.stun=false;yield this.emit(p.name+' used Cleanse and recovered',{kind:'clear',targets:[p.id]});return}
  const target=item==='Leader stun'?this.active()[0]:p
  if(item==='Leader stun'){
   if(target!==p&&!target.stun)p.stats.hits++
   this.applyStun(target)
  }
  if(item==='Power up')p.power+=3
  yield this.emit(p.name+' used '+item,{kind:'item',targets:[target.id],id:p.id,item})
  if(this.over)return
  if(item==='Leader stun'){
   if(target.stun&&!target.place)yield this.emit(target.name+' is stunned',{kind:'stun',source:item,targets:[target.id]})
  }else if(item!=='Power up')yield* this.moveSteps(p,item==='Boost'?3:5)
 }
 roll(){
  const p=this.current
  if(this.over||p.stun)return 0
  const bonus=(p.power>0?1:0)
  if(p.character===2)return 4+bonus
  const raw=1+Math.floor(this.random()*6)
  p.lastRoll=raw
  p.stats.rolls++
  p.stats.rollSum+=raw
  if(raw===1)p.stats.ones++
  if(raw===6)p.stats.sixes++
  return raw+(p.character===1?1:0)+bonus
 }
 botMove(){
  const p=this.current,d=this.roll()
  return p.character===3&&p.x+3<20&&p.x+d<20&&track[p.x+3]>0&&3+track[p.x+3]>d?3:d
 }
 *showRollSteps(d,fixed=false){
  const p=this.current
  fixed=fixed||p.character===2
  if(!fixed)yield this.emit('',{kind:'spin',id:p.id})
  if(this.over||p.place)return
  yield this.emit(p.name+' moves '+d,{kind:'result',id:p.id,d,raw:fixed?null:p.lastRoll??d,fixed})
 }
 play(...args){return finishSteps(this.playSteps(...args))}
 *playSteps(d,display=null){
  if(this.over)return
  const p=this.current
  const skip=p.stun
  if(!skip&&p.power)p.power--
  this.moves++
  if(display&&!skip)yield* this.showRollSteps(d,display.fixed)
  if(p.place||this.over)return
  if(skip){
   p.stats.skips++
   yield this.emit(p.name+' skips movement',{kind:'skip',targets:[p.id]})
   p.stun=false
  }
  else{
   yield* this.moveSteps(p,d)
  }
  if(!p.place&&!this.over){
   if(p.character===0){
    yield this.emit('Others move back 1. '+p.name+' moves forward 1.',{kind:'skill',id:p.id,title:abilities[p.character],targets:this.active().filter(q=>q===p||q.x>0).map(q=>q.id)})
    for(const q of [...this.players.filter(q=>q!==p),p]){
     if(this.over||q.place||(q!==p&&!q.x))continue
     if(q!==p)p.stats.pushed++
     yield this.emit('',{kind:'push',targets:[q.id],forward:q===p})
     yield* this.moveSteps(q,q===p?1:-1)
    }
   }
   if(p.character===4)yield* this.gravitySteps(p)
  }
  if(this.current===p)this.advance()
 }
 advance(){
  if(this.over)return
  do{this.turn=(this.turn+1)%this.players.length}while(this.current.place)
 }
}
if(typeof module!=='undefined')module.exports={Race,Playback,points,track,makeRoster,escapeName}
