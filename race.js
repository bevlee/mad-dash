const racers = [
 ['Fox','#ff967e','Push every other player back 1 tile.'],
 ['Dog','#ffc953','Add 1 to every roll.'],
 ['Penguin','#a59bff','You can choose to move 1, 2, 3 or 4 tiles.'],
 ['Raccoon','#b4bdc5','Keep your roll or flip the die. Opposite sides add up to 7.'],
 ['Bear','#ffa2d4','Pull every other player 1 tile closer. Move forward 1 tile per player pulled, up to 3 tiles.'],
 ['Frog','#9adb78','If you land on another player, skip the tile’s effect and leap 1 tile forward. Once per tile per move.'],
 ['Dragon','#69e1d6','Double movement from +/− tiles, items and pushes. Catch up, rolls, Gravity and Slowed stay the same.'],
 ['Seal','#93ddef','Add 2 to every even roll.'],
 ['Piglet','#ffb6bb','Add 2 to your roll if no other player is on your tile or 1 tile ahead or behind you.'],
 ['Donkey','#c2bdcc','Add 3 when you roll a 1 or 2.'],
 ['Elephant','#97b7ff','Push anyone who is 1 or 2 tiles ahead of you back 2 tiles.'],
 ['Eagle','#ffdb87','Add 2 if the leading active racer is at least 3 tiles ahead.'],
 ['Scorpion','#d8a0ed','Other players on your tile move 3 fewer tiles next turn.'],
 ['Beaver','#dfac7b','Add 4 to your first roll each round.'],
 ['Turtle','#a7d796','Roll 1–4. Add 1 for each turn you’ve already taken this round.'],
 ['Horse','#eda17a','Add 3 when you roll a 5 or 6.'],
 ['Cat','#aebfdb','Add 2 to every odd roll.']
]
const abilities=['Move Back','One More','Steady','Sneaky Flip','Gravity','Leap Frog','Double Trouble','Slide','Dirt Scramble','Kick','Stampede','Dive','Sting','Dam Burst','Slow and Steady','Gallop','Pounce']
// Applied once at startup by the host and client. Keep roster IDs stable.
let groupMovesRemoved=false
function removeGroupMoves(){
 groupMovesRemoved=true
 for(const id of [0,4]){
  abilities[id]='No ability'
  racers[id][2]='Roll and move normally.'
 }
 racers[6][2]='Double movement from +/− tiles, items and pushes. Catch up, rolls and Slowed stay the same.'
 items.Grounded='Block pushes from other players until your next turn starts. Tiles still work.'
}
function hasAbility(id){return !groupMovesRemoved||id!==0&&id!==4}
// Keep character and seat IDs stable while racers sit out.
function playableIds(featureEnabled){
 const paused=featureEnabled('rest-fox-bear-dragon')?[0,4,6]:[]
 return racers.map((_,id)=>id).filter(id=>!paused.includes(id))
}
const maxPlayers=10
// Flip the raw die, then apply the same roll bonus to either face.
function rollSides(p){return p.character===14?4:6}
function flippedRoll(p){return 7-p.lastRoll+Number(p.power>0)}
function modifier(p,amount){return p.character===6?amount*2:amount}
// Only the regular turn move is reduced. Keep the full roll until the
// player commits so Cleanse or a new hit can still change Raccoon's choice.
const attackPenalty=3, mudPenalty=2
function honeyCount(puddles,x){return puddles.filter(n=>n===x).length}
function turnDistance(d,p,slowed=p.slowed){return slowed?Math.max(1,d-slowed):d}
const finishTile=19
// Saved boards, movement and network positions stay zero-based.
let numberedFromOne=false
function enableTileNumbers(){numberedFromOne=true}
function tileNumber(x,laps=false){return laps?(x||20):x+Number(numberedFromOne)}
const track={2:2,5:-1,7:'mud',9:3,11:-3,14:1,16:'mud'}
const itemMoves={'Boost':3,'Catch up':5,Feather:1,Backstep:-1}
function itemDistance(p,item){
 const base=itemMoves[item]
 return item==='Catch up'?base:modifier(p,base)
}
const items={
 'Boost':'Move forward 3 tiles.',
 'Power up':'+1 movement on your next 3 turns.',
 'Honey':'Drop Honey one tile behind you. The next player to land there clears all Honey and moves 1 fewer tile per puddle next turn.',
 'Cleanse':'Clear Slowed before you roll or choose a move. Expires when you commit to moving.',
 'Grounded':'Block all pushes and pulls from other players until your next turn starts. Tiles still work.',
 'Catch up':'Move forward 5 tiles. Only drawn in the bottom three.',
 Feather:'Move forward 1 tile.',
 Backstep:'Move back 1 tile.',
 Bubble:'Block one Slowed hit or forced backward move, including a backward tile.',
 Reroll:'On your next roll, keep the result or roll again once.'
}
const itemNames=Object.keys(items)
function itemRules(input){
 const saved=Array.isArray(input?.selected)?input.selected.map(n=>n==='Banana'?'Honey':n):null
 const selected=saved?itemNames.filter(n=>saved.includes(n)):itemNames.slice()
 return {enabled:input?.enabled===true&&selected.length>0,selected}
}
const classicBoard={...track,3:'box',8:'box',13:'box',17:'box'}
const snakesBoard={...classicBoard,1:{to:10},4:{to:12},15:{to:13},18:{to:8}}
const lapClassicBoard={...classicBoard,19:-2}
const lapSnakesBoard={...snakesBoard,19:-2,1:{to:12},4:{to:10}}
// Rows count upward from zero. The lap line (0/20) is on the left edge.
function boardRow(x,laps=false){
 if(!laps)return Math.floor(x/5)
 return Math.max(0,4-x,Math.min(x-8,6,24-x))
}
function validLink(x,to,laps=false){
 return Number.isInteger(to)&&to>=0&&to<=(laps?20:finishTile)&&(to-x)*(boardRow(to,laps)-boardRow(x,laps))>0
}
// Board data crosses both the room boundary and browser storage.
function cleanBoard(input,laps=false){
 if(!input||typeof input!=='object'||Array.isArray(input))return {...(laps?lapClassicBoard:classicBoard)}
 const board={}
 for(let x=1;x<(laps?20:finishTile);x++){
  const t=['dizzy','slowed'].includes(input[x])?'mud':input[x]
  if(t==='box'||t==='mud'||Number.isInteger(t)&&t!==0&&Math.abs(t)<=3)board[x]=t
  else {
   // Redirect old finish links only when they still cross a row.
   const to=!laps&&t?.to===20?finishTile:t?.to
   if(validLink(x,to,laps))board[x]={to}
  }
 }
 return board
}
// Derive the route from each snapshot so an interrupted move can resume
// from a different tile without leaving an old destination on the board.
function movementRoute(f,finish=finishTile){
 if(!f)return
 if(f.kind==='pickup')return f.route
 if(f.kind==='hop'||f.kind==='land')return f.gravity===undefined?f:undefined
 const p=f.players.find(q=>q.id===(f.targets?.[0]??f.id))
 if(!p)return
 let d
 if(f.kind==='result'&&f.committed)d=f.d
 else if(f.kind==='tile')d=f.delta
 else if(f.kind==='push')d=modifier(p,-(f.distance??1))
 else if(f.kind==='gravityBonus')d=f.bonus
 else if(f.kind==='item'&&itemMoves[f.item])d=itemDistance(p,f.item)
 else if(f.kind==='explain'&&p.character===5&&f.id===p.id)d=1
 else return
 return {from:p.x,to:Math.min(finish,Math.max(0,p.x+d))}
}
function stepDuration(frame){
 switch(frame.kind){
 case 'honey':return 850
 case 'blocked':return 1150
 case 'pickup':return 1100
 case 'puddle':return 1050
 case 'spin':return 850
 case 'result':return 1100
 case 'hop':
  if(frame.link)return 1550
  if(frame.gravity!==undefined)return 2350
  return 720+(frame.end?550:0)
 case 'land':return 220
 case 'tile':return 2100
 case 'skill':return 2450
 case 'explain':return frame.players.find(p=>p.id===frame.id).character===4?2650:1850
 case 'push':return 1000
 case 'slowed':return 2000
 case 'finish':return frame.place===1?2600:1800
 default:return 1450
 }
}
function points(n,rank){
 const base=n-rank+1
 return base+([4,2,1][rank-1] ?? 0)
}
// Player IDs are stable palette slots. Character IDs select powers and face shapes.
const palette=['Coral','Gold','Lilac','Silver','Pink','Green','Teal','Ice','Rose','Grey','Sky','Honey','Violet','Tan','Jade','Copper','Slate']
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
function positionalItem(item){return item==='Honey'||Object.hasOwn(itemMoves,item)}
class Playback{
 constructor(){this.stack=[];this.hopping=[];this.landings=[]}
 // Immediate item reveals can interrupt a hop. Keep its landing boundary
 // until the simulation resumes, even if the visible frame has changed.
 queueOnLanding(game,p,index){
  if((p.moveTo===undefined&&!this.hopping.includes(p.id))||!positionalItem(p.bag?.[index])||p.place||game.over)return false
  if(!p.pendingItem){
   p.pendingItem=true
   this.landings.push({p,steps:this.useOnLanding(game,p,index,p.itemIds[index],p.moveTo??p.x)})
  }
  return true
 }
 *useOnLanding(game,p,index,id,origin){
  delete p.pendingItem
  if(p.itemIds[index]===id&&p.x===origin)yield* game.useSteps(p,index)
 }
 start(steps,depth=this.stack.length){
  const result=steps.next()
  if(result.done)return false
  this.stack.splice(depth,0,steps)
  return true
 }
 resume(){
  this.hopping=[]
  // Stack runs top first. Resolve simultaneous landings in tap order.
  for(let i=this.landings.length-1;i>=0;i--){
   const {p,steps}=this.landings[i]
   if(p.moveTo!==undefined)continue
   this.landings.splice(i,1)
   this.stack.push(steps)
  }
  while(this.stack.length){
   if(!this.stack.at(-1).next().done)return true
   this.stack.pop()
  }
  return false
 }
}
class Race{
 #nextItem=0
 // These working sets stay on the simulation side. Only the numbers travel
 // with the players, including in a snapshot after a reconnect.
 #turnStart
 #puddleOwners=new Map()
 #beginTurn(){
  if(this.#turnStart)return
  this.#turnStart=this.players.map(p=>({
   forward:p.stats.forward,back:p.stats.back,x:p.x,targets:new Set()
  }))
 }
 #endTurn(){
  if(!this.#turnStart)return
  for(const p of this.players){
   const start=this.#turnStart[p.i],s=p.stats
   const forward=s.forward-start.forward,back=s.back-start.back
   s.maxForward=Math.max(s.maxForward,forward)
   s.maxBack=Math.max(s.maxBack,back)
   // Count distinct racers strictly ahead at the start and behind at the end.
   const passed=this.players.filter(q=>this.#turnStart[q.i].x>start.x&&
    (p.x>q.x||(p.place&&q.place&&p.place<q.place))).length
   s.maxGain=Math.max(s.maxGain,passed)
   if(forward===back)s.noProgress=Math.max(s.noProgress,forward+back)
  }
  this.#turnStart=null
 }
 #affected(actor,target,harmful){
  if(!actor||actor===target)return
  const targets=this.#turnStart[actor.i].targets
  targets.add(target.id)
  actor.stats.maxTargets=Math.max(actor.stats.maxTargets,targets.size)
  if(harmful)target.stats.targeted++
 }
 #trigger(chain){
  chain.count++
  chain.owner.stats.maxChain=Math.max(chain.owner.stats.maxChain,chain.count)
 }
 #creditSlowed(actor,target,penalty=attackPenalty){
  if(!actor||actor===target||target.slowed>=penalty||target.bubble)return
  this.#affected(actor,target,true)
  actor.stats.hits++
 }
 constructor(ids,random=Math.random,emit=()=>{},rules,board,laps=false,simpleSlow=false){
  this.simpleSlow=simpleSlow
  this.laps=laps===true
  this.finish=this.laps?40:finishTile
  this.board=cleanBoard(board,this.laps)
  const {enabled,selected}=itemRules(rules)
  this.itemPool=enabled?selected:[]
  this.random=random; this.emit=emit; this.puddles=[]
  this.players=makeRoster(ids).map((player,i)=>({...player,i,x:0,turnMoves:0,stats:{rolls:0,rollSum:0,ones:0,sixes:0,forward:0,back:0,pushed:0,pulled:0,dizzyHits:0,hits:0,used:0,pickups:0,leaps:0,cleanses:0,dizzyLoss:0,maxForward:0,maxBack:0,maxGain:0,maxTargets:0,maxChain:0,noProgress:0,badTiles:0,forcedBack:0,targeted:0},...(enabled?{bag:[],itemIds:[],power:0}:{}),slowed:0,grounded:false,place:0}))
  this.cut=Math.ceil(ids.length/2);this.finished=0;this.turn=0;this.moves=0
 }
 // Progress stays absolute for scoring. Shared tile effects use the physical space.
 space(x){return this.laps?x%20:x}
 tile(x){x=this.space(x);return this.board[x]==='box'&&!this.itemPool.length?undefined:this.board[x]}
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
 availableItems(p){
  const last=this.active().slice(-3).some(q=>q.id===p.id)
  return this.itemPool.filter(item=>(last||item!=='Catch up')&&(p.slowed||item!=='Cleanse')&&!(item==='Bubble'&&p.bubble||item==='Reroll'&&p.reroll))
 }
 draw(p){return finishSteps(this.drawSteps(p))}
 *drawSteps(p,route){
  if(!p.bag||p.bag.length)return
  const pool=this.availableItems(p)
  if(!pool.length)return
  const item=pool[Math.floor(this.random()*pool.length)]
  p.stats.pickups++;p.bag.push(item);p.itemIds.push(++this.#nextItem);yield this.emit(p.name+' picked up an item',{kind:'pickup',id:p.id,route})
 }
 move(...args){return finishSteps(this.moveSteps(...args))}
 *moveSteps(p,d,seen=new Set(),chain={owner:p,count:0},link=false,pushedBy){
  if(this.over||p.place||!d)return
  this.#beginTurn()
  const direction=Math.sign(d)
  let from=p.x,to=Math.max(0,Math.min(this.finish,from+d))
  if(from===to)return
  for(let remaining=link?1:Math.abs(to-from);remaining>0;remaining--){
   if(p.place||this.over)return
   const x=link?to:p.x+direction
   if(x<0||x>this.finish)return
   p.stats[direction>0?'forward':'back']+=Math.abs(x-p.x)
   p.x=x
   if(x===this.finish){
    p.place=++this.finished
    if(p.place===1){
     for(const q of this.active())q.stats.finishGap=this.finish-q.x
    }
    if(this.over)this.#endTurn()
   }
   // Keep the destination through intermediate hops, pickups and interruptions.
   if(x!==to)p.moveTo=to
   else delete p.moveTo
   yield this.emit('',{kind:'hop',ids:[p.id],from,to,end:x===to,link,pushedBy})
   if(x===this.finish){
    yield this.emit(p.name+' finished #'+p.place,{kind:'finish',id:p.id,place:p.place})
    return
   }
   if(this.tile(x)==='box'&&!p.place&&!this.over)yield* this.drawSteps(p,{from,to,link})
   if(p.place||this.over)return
   // An interruption can shift the starting point for the remaining steps.
   if(p.x!==x){
    if(remaining===1)return
    from=p.x;to=Math.max(0,Math.min(this.finish,from+direction*(remaining-1)))
   }
  }
  yield this.emit(p.name+' '+(d>0?'+':'')+(to-from)+' → tile '+(numberedFromOne?tileNumber(this.space(to),this.laps):this.space(to)),{kind:'land',id:p.id,from,to})
  if(p.place||this.over||p.x!==to)return
  yield* this.landSteps(p,seen,chain)
 }
 land(...args){return finishSteps(this.landSteps(...args))}
 *landSteps(p,seen,chain={owner:p,count:0}){
  this.#beginTurn()
  const to=p.x
  const space=this.space(to),honey=honeyCount(this.puddles,space)
  if(honey){
   this.puddles=this.puddles.filter(x=>x!==space)
   this.#trigger(chain)
   const owners=new Set(this.#puddleOwners.get(space))
   this.#puddleOwners.delete(space)
   const penalty=this.simpleSlow?mudPenalty:p.slowed+honey
   for(const owner of owners)this.#creditSlowed(owner,p,penalty)
   const source=owners.size===1?[...owners][0].id:undefined
   yield* this.slowedSteps(p,honey===1?'Honey':'Honey ×'+honey,source,penalty)
  }
  if(p.place||this.over||p.x!==to)return
  // A leap leaves the tile before its printed effect resolves.
  if(seen.has(to))return
  seen.add(to)
  if(p.character===5&&to>0&&this.active().some(q=>q!==p&&this.space(q.x)===space)){
   this.#trigger(chain)
   p.stats.leaps++
   const t=this.tile(to)
   const skipped=t==='mud'?'Mud':t?.to!==undefined?(t.to>space?'ladder':'snake'):typeof t==='number'?(t>0?'+':'')+t:''
   yield this.emit(p.name+' leaps 1 tile'+(skipped?' and skips the '+skipped+' effect.':'!'),{kind:'skill',id:p.id,title:abilities[p.character],targets:[p.id]});yield* this.moveSteps(p,1,seen,chain);return
  }
  const t=this.tile(to)
  if(p.bubble&&(t<0||t?.to<space))return yield* this.popSteps(p)
  if(t?.to!==undefined){
   this.#trigger(chain)
   if(t.to<space)p.stats.badTiles++
   yield* this.moveSteps(p,t.to-space,seen,chain,true)
   return
  }
  if(t==='mud'||t<0)p.stats.badTiles++
  if(t==='mud'&&!p.muddy&&!(this.simpleSlow&&honey)){
   this.#trigger(chain)
   const penalty=this.simpleSlow?mudPenalty:p.slowed+mudPenalty
   this.#creditSlowed(chain.owner,p,penalty)
   if(!p.bubble)p.muddy=true
   yield* this.slowedSteps(p,'Tile '+tileNumber(space,this.laps)+' · Mud',undefined,penalty)
  }
  if(typeof t==='number'){
   const delta=modifier(p,t)
   this.#trigger(chain)
   yield this.emit(p.name+(delta>0?' moves forward ':' moves back ')+Math.abs(delta)+(Math.abs(delta)===1?' tile':' tiles'),{kind:'tile',x:to,delta,targets:[p.id]})
   yield* this.moveSteps(p,delta,seen,chain)
  }
 }
 *popSteps(p){
  p.bubble=false
  yield this.emit(p.name+' blocked a hit',{kind:'blocked',item:'Bubble',id:p.id,targets:[p.id]})
 }
 *blockedSteps(p,targets){
  yield this.emit('Grounded blocked '+abilities[p.character],{kind:'blocked',id:p.id,targets:targets.map(q=>q.id)})
 }
 gravity(...args){return finishSteps(this.gravitySteps(...args))}
 *gravitySteps(p){
  if(groupMovesRemoved)return
  this.#beginTurn()
  let group=this.players.filter(q=>!q.place&&q.x!==p.x)
  if(!group.length)return
  yield this.emit('Pull other players 1 tile closer. Gain 1 tile per player, up to 3.',{kind:'skill',id:p.id,title:abilities[p.character],targets:group.map(q=>q.id)})
  if(p.place||this.over)return
  group=group.filter(q=>!q.place&&q.x!==p.x)
  const popped=group.filter(q=>!q.grounded&&q.bubble&&q.x>p.x)
  for(const q of popped)q.bubble=false
  group=group.filter(q=>!popped.includes(q))
  const blocked=group.filter(q=>q.grounded)
  group=group.filter(q=>!q.grounded)
  if(!group.length){
   if(popped.length)yield this.emit('Bubble blocked Gravity',{kind:'blocked',item:'Bubble',id:p.id,targets:popped.map(q=>q.id)})
   if(blocked.length)yield* this.blockedSteps(p,blocked)
   return
  }
  const forwardIds=group.filter(q=>q.x<p.x).map(q=>q.id)
  // Land together before resolving pickups and landing effects in seat order.
  for(const q of group){
   const delta=Math.sign(p.x-q.x)
   this.#affected(p,q,delta<0)
   if(delta<0)q.stats.forcedBack++
   q.x+=delta
   q.stats[delta>0?'forward':'back']++
   p.stats[delta>0?'pulled':'pushed']++
  }
  const landed=new Map(group.map(q=>[q,q.x]))
  yield this.emit('',{kind:'hop',ids:group.map(q=>q.id),gravity:p.id,forwardIds,blocked:[...blocked,...popped].map(q=>q.id),end:true})
  for(const q of group)if(!q.place&&this.tile(landed.get(q))==='box')yield* this.drawSteps(q)
  for(const q of group){
   if(this.over)break
   if(!q.place&&q.x===landed.get(q))yield* this.landSteps(q,new Set(),{owner:p,count:1})
  }
  if(!p.place&&!this.over){
   const bonus=Math.min(group.length,3)
   yield this.emit('Gravity +'+bonus,{kind:'gravityBonus',id:p.id,targets:[p.id],bonus,pulls:group.length})
   yield* this.moveSteps(p,bonus,new Set(),{owner:p,count:1})
  }
 }
 applySlowed(p,amount=attackPenalty){
  if(this.simpleSlow)amount=mudPenalty
  if(p.slowed<amount)p.stats.dizzyHits++
  p.slowed=Math.max(p.slowed,amount)
 }
 slowed(p,source){return finishSteps(this.slowedSteps(p,source,undefined,source==='Honey'?p.slowed+1:attackPenalty))}
 *slowedSteps(p,source,sourceId,amount=attackPenalty){
  if(this.simpleSlow&&p.slowed)return
  if(p.bubble)return yield* this.popSteps(p)
  this.applySlowed(p,amount)
  yield this.emit(p.name+' is slowed',{kind:'slowed',source,sourceId,targets:[p.id]})
 }
 debug(...args){return finishSteps(this.debugSteps(...args))}
 *debugSteps({target,command,item,tiles}){
  const p=this.players.find(q=>q.id===target)
  if(this.over||!p||p.place)return false
  const info={kind:'debug',id:p.id,targets:[p.id]}
  if(command==='give'){
   if(!this.itemPool.includes(item))return false
   p.bag[0]=item
   p.itemIds[0]=++this.#nextItem
   yield this.emit('Debug · '+p.name+' received an item',info)
  }else if(command==='back'){
   if(!Number.isSafeInteger(tiles)||tiles<1||!p.x)return false
   const distance=Math.min(tiles,p.x)
   yield this.emit('Debug · '+p.name+' moves back '+distance,info)
   yield* this.moveSteps(p,-distance)
   if(p.place&&p===this.current)this.advance()
  }else return false
  return true
 }
 dropHoney(...args){return finishSteps(this.dropHoneySteps(...args))}
 *dropHoneySteps(p){
  const origin=p.x,to=Math.max(0,origin-1)
  const info={id:p.id,targets:[p.id],origin,to}
  yield this.emit(p.name+' drops Honey',{...info,kind:'honey'})
  if(this.over)return
  const space=this.space(to)
  if(this.simpleSlow&&this.puddles.includes(space)){
   yield this.emit('Honey is already here.',{...info,kind:'puddle',from:origin,count:1})
   return
  }
  this.puddles.push(space)
  const owners=this.#puddleOwners.get(space)??[]
  owners.push(p)
  this.#puddleOwners.set(space,owners)
  const count=this.puddles.filter(x=>x===space).length
  const msg=(count===1?'Honey':count+' Honey puddles')+' on '+(to===0?'Start':'tile '+tileNumber(space,this.laps))
  yield this.emit(msg,{...info,kind:'puddle',from:origin,count})
 }
 botItem(p){
  if(!p.bag)return -1
  if(p.slowed&&p.bag.includes('Cleanse'))return p.bag.indexOf('Cleanse')
  return p.bag.findIndex(t=>t!=='Cleanse'&&!(t==='Bubble'&&p.bubble||t==='Reroll'&&p.reroll)&&(t!=='Grounded'||!p.grounded))
 }
 use(...args){return finishSteps(this.useSteps(...args))}
 *useSteps(p,index){
  if(this.over||p.place||index!==0||!this.itemPool.includes(p.bag?.[index]))return
  if(p.bag[index]==='Cleanse'&&!p.slowed)return
  if(p.bag[index]==='Bubble'&&p.bubble||p.bag[index]==='Reroll'&&p.reroll)return
  if(p.bag[index]==='Grounded'&&p.grounded)return
  this.#beginTurn()
  p.stats.used++
  const [item]=p.bag.splice(index,1)
  p.itemIds.splice(index,1)
  if(item==='Honey')return yield* this.dropHoneySteps(p)
  if(item==='Cleanse'){p.stats.cleanses++;p.slowed=0;p.muddy=false;yield this.emit(p.name+' used Cleanse and recovered',{kind:'clear',targets:[p.id]});return}
  if(item==='Power up')p.power+=3
  if(item==='Grounded')p.grounded=true
  if(item==='Bubble')p.bubble=true
  if(item==='Reroll')p.reroll=true
  yield this.emit(p.name+' used '+item,{kind:'item',targets:[p.id],id:p.id,item})
  if(this.over)return
  if(itemMoves[item])yield* this.moveSteps(p,itemDistance(p,item),new Set(),{owner:p,count:1})
 }
 isAlone(p){
  return !this.players.some(q=>{
   const gap=this.space(Math.abs(q.x-p.x))
   return q.id!==p.id&&!q.place&&(gap<=1||this.laps&&gap===19)
  })
 }
 roll(retry=false){
  const p=this.current
  if(this.over)return 0
  const bonus=(p.power>0?modifier(p,1):0)
  if(!retry){
   p.retryChoice=!!p.reroll
   p.reroll=false
  }else p.retryChoice=false
  const raw=1+Math.floor(this.random()*rollSides(p))
  p.lastRoll=raw
  p.stats.rolls++
  p.stats.rollSum+=raw
  if(raw===1)p.stats.ones++
  if(raw===6)p.stats.sixes++
  let skill=0
  switch(p.character){
   case 1: skill=1;break
   case 7: if(raw%2===0)skill=2;break
   case 8: if(this.isAlone(p))skill=2;break
   case 9: if(raw<=2)skill=3;break
   case 11: if(this.active()[0].x>=p.x+3)skill=2;break
   case 13: if(p.stats.rolls===1)skill=4;break
   case 14: skill=p.turnMoves;break
   case 15: if(raw>=5)skill=3;break
   case 16: if(raw%2===1)skill=2;break
  }
  p.rollSkill=skill
  return raw+skill+bonus
 }
 steady(steps){
  if(this.over||this.current.character!==2||!Number.isInteger(steps)||steps<1||steps>4)return null
  return steps+Number(this.current.power>0)
 }
 // Penguin and Raccoon can compare known moves without drawing a die or an item.
 #landingValue(base){
  const p=this.current,seen=new Set()
  let x=Math.min(this.finish,p.x+turnDistance(base,p)),slowed=0
  while(x>0&&x<this.finish&&!seen.has(x)){
   seen.add(x)
   const t=this.tile(x)
   const honey=honeyCount(this.puddles,this.space(x))
   if(this.simpleSlow){
    if(honey||t==='mud')slowed=mudPenalty
   }else slowed+=honey+(t==='mud'?mudPenalty:0)
   if(t?.to!==undefined)x+=t.to-this.space(x)
   else if(typeof t==='number')x=Math.max(0,Math.min(this.finish,x+t))
   else break
  }
  return x===this.finish?this.finish:x-slowed
 }
 botSteady(){
  const p=this.current
  if(p.character!==2)return
  let best,score=p.x
  for(const steps of [4,3,2,1]){
   const value=this.#landingValue(this.steady(steps))
   if(value===this.finish)return steps
   if(value>score){best=steps;score=value}
  }
  if(score-p.x>=turnDistance(this.steady(4),p))return best
 }
 botMove(){
  const steps=this.botSteady()
  if(steps)return this.steady(steps)
  const p=this.current
  let d=this.roll()
  if(p.retryChoice&&this.#landingValue(d)-p.x<3)d=this.roll(true)
  if(p.character!==3)return d
  const flip=flippedRoll(p)
  return this.#landingValue(flip)>this.#landingValue(d)?flip:d
 }
 *showRollSteps(base,fixed=false,slowed=this.current.slowed,flipped=false,committed=false,chosen){
  const p=this.current,d=turnDistance(base,p,slowed)
  if(!fixed)yield this.emit('',{kind:'spin',id:p.id,raw:p.lastRoll??base})
  if(this.over||p.place)return
  yield this.emit(p.name+' moves '+d,{kind:'result',id:p.id,d,base,slowed,committed,chosen,raw:fixed?null:p.lastRoll??base,fixed,flipped})
 }
 play(...args){return finishSteps(this.playSteps(...args))}
 *playSteps(base,display=null){
  if(this.over)return
  const p=this.current
  this.#beginTurn()
  // Commit before yielding. A hit during the animation affects the next move.
  p.retryChoice=false
  const slowed=p.slowed,d=turnDistance(base,p,slowed)
  p.slowed=0;p.muddy=false
  if(slowed&&p.bag?.[0]==='Cleanse'){
   p.bag.shift()
   p.itemIds.shift()
  }
  p.stats.dizzyLoss+=base-d
  const flipped=p.character===3&&p.lastRoll!==undefined&&base===flippedRoll(p)
  const chosen=display?.fixed&&!flipped?base-Number(p.power>0):undefined
  if(p.power)p.power--
  p.turnMoves++
  this.moves++
  if(display)yield* this.showRollSteps(base,display.fixed,slowed,flipped,true,chosen)
  if(p.place||this.over)return
  yield* this.moveSteps(p,d)
  if(!p.place&&!this.over){
   const sting=this.simpleSlow&&p.character===12
   if(p.character===12&&!sting){
    const rivals=this.active().filter(q=>q!==p&&this.space(q.x)===this.space(p.x)&&q.slowed<attackPenalty)
    if(rivals.length)yield this.emit('Others on your tile move 3 fewer tiles next turn.',{kind:'skill',id:p.id,title:abilities[p.character],targets:rivals.map(q=>q.id)})
    for(const q of rivals){
     if(this.over||p.place||q.place||this.space(q.x)!==this.space(p.x)||q.slowed>=attackPenalty)continue
     this.#creditSlowed(p,q)
     yield* this.slowedSteps(q,'Sting',p.id)
    }
   }
   if((p.character===0&&hasAbility(0))||p.character===10||sting){
    const stampede=p.character===10,distance=stampede||sting?2:1
    const canPush=q=>q!==p&&!q.place&&q.x>0&&(sting?this.space(q.x)===this.space(p.x):!stampede||(q.x>p.x&&q.x<=p.x+2))
    const rivals=this.players.filter(canPush)
    if(rivals.length)yield this.emit(sting?'Push everyone else on your tile back 2 tiles.':stampede?'Push players 1–2 tiles ahead of you back 2 tiles.':'Push other players back 1 tile.',{kind:'skill',id:p.id,title:abilities[p.character],targets:rivals.map(q=>q.id)})
    for(const q of rivals){
     if(this.over||!canPush(q))continue
     if(!q.grounded)yield this.emit('',{kind:'push',distance,targets:[q.id]})
     if(this.over||!canPush(q))continue
     if(q.grounded){yield* this.blockedSteps(p,[q]);continue}
     if(q.bubble){yield* this.popSteps(q);continue}
     this.#affected(p,q,true)
     p.stats.pushed++
     q.stats.forcedBack++
     yield* this.moveSteps(q,modifier(q,-distance),new Set(),{owner:p,count:1},false,p.id)
    }
   }
   if(p.character===4&&hasAbility(4))yield* this.gravitySteps(p)
  }
  if(this.current===p)this.advance()
 }
 advance(){
  this.#endTurn()
  if(this.over)return
  do{this.turn=(this.turn+1)%this.players.length}while(this.current.place)
  this.current.grounded=false
 }
}
if(typeof module!=='undefined')module.exports={Race,enableTileNumbers,tileNumber,playableIds,removeGroupMoves,positionalItem,modifier,movementRoute,flippedRoll,racers,maxPlayers,itemRules,itemNames,Playback,stepDuration,points,track,cleanBoard,classicBoard,snakesBoard,lapSnakesBoard,makeRoster,escapeName}
