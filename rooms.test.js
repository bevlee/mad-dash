const assert=require('node:assert/strict')
const {fork}=require('node:child_process')
const {once}=require('node:events')
const WebSocket=require('ws')
const policy=require('./protocol')
for(const environment of ['development','production'])policy.enabled(environment)
assert.deepEqual(policy.effective({enabled:true,selected:['Honey','Reroll']},[policy.client],['Reroll']),{enabled:true,selected:['Reroll']})
assert.deepEqual(policy.effective({enabled:true,selected:['Honey']},[policy.client],[]),{enabled:false,selected:[]})
// Keep the full three-round protocol test fast without adding game speed
// controls to the production server. Preserve the first roll at normal speed.
if(process.argv[2]==='test-server'){
 assert.equal(require('./room-life').limits.round,10000)
 Object.assign(require('./room-life').limits,{host:180,bot:400,round:650,shutdown:1800})
 const engine=require('./race')
 const duration=engine.stepDuration
 // Predictable first drop on index 3, roll 1, then a flight on the 50/50.
 // Exercise legacy three-round rooms independently of the deployed feature set.
 const development=process.argv[3]!=='legacy'
 if(!development)policy.featureEnabled=()=>false
 // Keep the pouch draw on Power up with the smaller two-player pool.
 if(development)Math.random=()=>policy.featureEnabled('limit-catch-up')?0.16:0.12
 let started=development
 engine.stepDuration=frame=>{
  if(frame.kind==='hop'&&frame.players.some(p=>p.bag?.[0]==='Honey'))return 180
  if(!started&&frame.kind==='land')started=true
  // Leave enough time for six local sockets to deliver a simultaneous item burst.
  if(started&&frame.kind==='item')return Math.ceil(duration(frame)/10)
  return started?Math.ceil(duration(frame)/60):duration(frame)
 }
 // Keep the host first in two-player skill scenarios.
 const crypto=require('node:crypto'),randomInt=crypto.randomInt
 crypto.randomInt=n=>n===2?1:randomInt(n)
 require('./protocol').enabled=()=>require('./protocol').client.features
 require('./server')
 return
}
const server=fork(__filename,['test-server','legacy'],{env:{...process.env,GAME_ENV:'production',HOST:'127.0.0.1',PORT:'0',MIN_IOS_BUILD:'2',IOS_APP_STORE_ID:'123456789'}})
const timeout=setTimeout(()=>{server.kill('SIGKILL');throw Error('Room test timed out')},35000)
async function test(){
 const [port]=await once(server,'message')
 let address='127.0.0.1:'+port
 assert.equal(await (await fetch('http://'+address+'/healthz')).text(),'ok')
 const gameUrl='http://'+address+'/r/BCDF'
 const first=await fetch(gameUrl,{headers:{'Accept-Encoding':'gzip, br'}})
 assert.equal(first.headers.get('content-encoding'),'br')
 assert.match(first.headers.get('cache-control'),/no-cache/)
 const tag=first.headers.get('etag')
 assert.ok(tag)
 const unchanged=await fetch(gameUrl,{headers:{'If-None-Match':tag}})
 assert.equal(unchanged.status,304)
 assert.equal(await unchanged.text(),'')
 const changed=await fetch(gameUrl,{headers:{'If-None-Match':'"old"','Accept-Encoding':'gzip'}})
 assert.equal(changed.status,200)
 assert.equal(changed.headers.get('content-encoding'),'gzip')
 assert.equal(await changed.text(),await first.text())
 const iosOrigin='capacitor://'+require('./mobile/capacitor.config.json').server.hostname
 const denied=new WebSocket('ws://'+address+'/',{origin:iosOrigin+'.invalid'})
 await assert.rejects(once(denied,'open'),/Unexpected server response: 401/)
 let dryTracks=false
 async function connect(request,debug=false,origin='http://'+address){
  const ws=new WebSocket('ws://'+address+(debug?'/?debug':'/'),{origin})
  const inbox=[]
  let requestId=0,roundId,seatId
  ws.on('message',bytes=>{
   const msg=JSON.parse(bytes)
   if(msg.type==='seat'){requestId=msg.lastRequest;seatId=msg.id}
   if(msg.type==='state')roundId=msg.roundId
   if(msg.type==='lobby')roundId=undefined
   inbox.push(msg)
  })
  const send=data=>{
   const packet={limitCatchUp:dryTracks,dryTracks,wildRacers:address!=='127.0.0.1:'+port,simpleSlow:address!=='127.0.0.1:'+port,requestId:++requestId,roundId,...require('./protocol').client,...data}
   ws.send(JSON.stringify(packet))
   return packet
  }
  async function read(type){
   while(true){
    while(inbox.length){
     const msg=inbox.shift()
     if([type].flat().includes(msg.type))return msg
     assert.notEqual(msg.type,'error',msg.message)
    }
    await once(ws,'message')
   }
  }
  await once(ws,'open')
  send(request)
  return {ws,send,read,get id(){return seatId}}
 }
 const pick={name:'<B> & 🌈',character:2}
 // Test both live profiles with the new single-race rules.
 for(const environment of ['development','production']){
 const dev=fork(__filename,['test-server'],{env:{...process.env,GAME_ENV:environment,HOST:'127.0.0.1',PORT:'0'}})
 try{
  const [devPort]=await once(dev,'message')
  address='127.0.0.1:'+devPort
  dryTracks=policy.featureEnabled('dry-tracks',environment)
  if(dryTracks){
   for(const character of [8,13,20]){
    const retired=await connect({...pick,type:'create',character})
    await retired.read('error')
    retired.ws.close()
   }
   const dry=await connect({...pick,type:'create',items:{enabled:true,selected:['Honey','Cleanse','Boost']},board:{2:'mud',3:-1}})
   const {code}=await dry.read('seat')
   const lobby=await dry.read('lobby')
   assert.deepEqual(lobby.items.selected,['Boost'])
   assert.deepEqual(lobby.board,{3:-1})
   const stale=await connect({type:'join',code,name:'Old',character:3,dryTracks:false})
   assert.match((await stale.read('error')).message,/race rules/)
   stale.ws.close()
   const incompatible=await connect({type:'join',code,name:'Old',character:3,limitCatchUp:false})
   assert.match((await incompatible.read('error')).message,/race rules/)
   incompatible.ws.close()
   const friend=await connect({type:'join',code,name:'Guest',character:3})
   await friend.read('seat')
   dry.send({type:'settings',items:{enabled:true,selected:['Catch up','Boost']}})
   dry.send({type:'start'})
   assert.deepEqual((await dry.read('state')).game.itemPool,['Boost'])
   friend.ws.close()
   dry.ws.close()
  }else{
   const bee=await connect({type:'create',character:20,name:'Bee',board:{}})
   const beeCode=(await bee.read('seat')).code
   const guest=await connect({...pick,type:'join',code:beeCode})
   await guest.read('seat')
   const peers=[bee,guest]
   bee.send({type:'start'})
   const firstDrop=await step(peers)
   assert.deepEqual(firstDrop.game.beeHoney,{3:bee.id})
   bee.send({type:'roll',seq:firstDrop.seq})
   const guestTurn=await finishAction(peers,await step(peers))
   guest.send({type:'roll',steady:3,seq:guestTurn.seq})
   let outcome=await step(peers),flips=0
   while(outcome.busy){
    if(outcome.events[0].kind==='gamble'){
     flips++
     assert.equal(outcome.events[0].fly,true)
    }
    outcome=await step(peers)
   }
   assert.equal(flips,1)
   assert.equal(outcome.game.players[0].x,3)
   assert.equal(outcome.game.players[1].slowed,0)
   for(const peer of peers)peer.ws.close()
  }
  const roo=await connect({type:'create',character:19,name:'Roo',items:{enabled:false},board:{}})
  const rooCode=(await roo.read('seat')).code
  const peer=await connect({...pick,type:'join',code:rooCode})
  await peer.read('seat')
  const duo=[roo,peer]
  roo.send({type:'start'})
  const opening=await step(duo)
  roo.send({type:'roll',seq:opening.seq})
  let after=await step(duo),bonuses=0
  while(after.busy){
   if(after.events[0].pouch){
    assert.equal(after.events[0].item,'Power up')
    bonuses++
   }
   after=await step(duo)
  }
  assert.equal(bonuses,1)
  assert.equal(after.game.players[0].x,1)
  assert.equal(after.game.players[0].power,3)
  assert.equal(after.game.players[0].bag,undefined)
  for(const client of duo)client.ws.close()
  const host=await connect({...pick,type:'create',format:'gauntlet'})
  assert.equal((await host.read('lobby')).format,'single')
  for(const settings of [{format:'laps'},{laps:true},{format:'gauntlet'}]){
   host.send({type:'settings',...settings})
   const lobby=await host.read('lobby')
   assert.equal(lobby.format,'single')
   assert.equal(lobby.rounds,1)
  }
  host.ws.close()
  const owner=await connect({...pick,type:'create',characterGrid:true})
  const {code}=await owner.read('seat')
  assert.equal((await owner.read('lobby')).characterGrid,true)
  const incompatible=await connect({type:'join',code,name:'Old',character:3,simpleSlow:false})
  assert.match((await incompatible.read('error')).message,/race rules/)
  incompatible.ws.close()
  const stale=await connect({type:'join',code,name:'Old',character:3,wildRacers:false})
  assert.match((await stale.read('error')).message,/race rules/)
  stale.ws.close()
  const visitor=await connect({type:'join',code,name:'Guest',character:3,characterGrid:true})
  await owner.read('lobby')
  owner.send({type:'addBot'})
  const bot=(await owner.read('lobby')).members.find(m=>m.bot)
  const change={type:'botCharacter',id:bot.id,character:bot.character===5?7:5}
  owner.send({...change,character:3})
  assert.equal((await owner.read('error')).reason,'taken')
  owner.send({...change,id:visitor.id})
  assert.match((await owner.read('error')).message,/available character/)
  owner.send({...change,character:-1})
  assert.match((await owner.read('error')).message,/available character/)
  visitor.send(change)
  visitor.send({type:'profile',name:'Visitor'})
  assert.equal((await owner.read('lobby')).members.find(m=>m.bot).character,bot.character)
  owner.send(change)
  const swapped=await owner.read('lobby')
  assert.equal(swapped.members.find(m=>m.bot).character,change.character)
  const legacy=await connect({type:'join',code,name:'Legacy',character:dryTracks?11:8})
  assert.equal((await owner.read('lobby')).characterGrid,false)
  owner.send({...change,character:bot.character})
  owner.send({type:'start'})
  const started=await owner.read('state')
  assert.equal(started.game.simpleSlow,true)
  assert.equal(started.game.players.find(p=>p.id===bot.id).character,change.character)
  for(const client of [legacy,visitor,owner])client.ws.close()
 }finally{
  dryTracks=false
  dev.kill('SIGKILL')
  address='127.0.0.1:'+port
 }
 }
 for(const protocol of [undefined,'obsolete']){
  const old=await connect({...pick,type:'create',protocol})
  assert.match((await old.read('error')).message,/Refresh/)
  old.ws.close()
 }
 {
 const flags=await connect({...pick,type:'create',items:{enabled:true,selected:['Honey','Boost']}})
 const room=await flags.read('seat')
 const guest=await connect({type:'join',name:'Basic',character:0,code:room.code,features:[]})
 assert.deepEqual((await guest.read('lobby')).items.selected,['Boost'])
 flags.send({type:'start'})
 assert.deepEqual((await guest.read('state')).game.itemPool,['Boost'])
 flags.ws.close();guest.ws.close()
 }
 const a=await connect({...pick,type:'create',rounds:2,items:{enabled:true,selected:['Boost']}})
 const {code,token,playerId,key}=await a.read('seat')
 assert.match(code,/^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/)
 assert.equal((await fetch('http://'+address+'/r/'+code)).status,200)
 const join={...pick,type:'join',code,character:14}
 const watcher=new WebSocket('ws://'+address+'/picks/'+code)
 const updates=[]
 watcher.on('message',data=>updates.push(JSON.parse(data)))
 async function nextPicks(taken,started=false){
  if(!updates.length)await once(watcher,'message')
  assert.deepEqual(updates.shift(),{type:'picks',taken,started})
 }
 await nextPicks([2])
 const transient=await connect({...join,character:5})
 await transient.read('seat')
 await nextPicks([2,5])
 transient.send({type:'leave'})
 await nextPicks([2])
 const conflict=await connect({...join,character:2})
 assert.equal((await conflict.read('error')).reason,'taken')
 conflict.ws.close()
 for(const iosBuild of [undefined,1,'3']){
  const outdated=await connect({...join,iosBuild},false,iosOrigin)
  assert.deepEqual(await outdated.read('updateRequired'),{type:'updateRequired',storeId:'123456789'})
 }
 const b=await connect({...join,iosBuild:2},false,iosOrigin)
 const lobby=await b.read('lobby')
 const picks=async()=>await (await fetch('http://'+address+'/picks/'+code)).json()
 assert.deepEqual(await picks(),[2,14])
 await nextPicks([2,14])
 b.send({type:'profile',name:'No change',character:2})
 assert.equal((await b.read('error')).reason,'taken')
 b.send({type:'profile',name:'New name',character:15})
 await b.read('lobby')
 assert.deepEqual(await picks(),[2,15])
 await nextPicks([2,15])
 assert.equal(lobby.rounds,1)
 assert.deepEqual(lobby.items,{enabled:true,selected:['Boost']})
 b.send({type:'settings',format:'gauntlet',items:{enabled:false}})
 b.send({type:'clock',sent:1})
 await b.read('clock')
 assert.equal(lobby.members.length,2)
 assert.equal(lobby.members[0].name,'&lt;B&gt; &amp; 🌈')
 assert(!JSON.stringify(lobby).includes(token))
 a.ws.close()
 assert.equal((await b.read('lobby')).host,0)
 const transferred=await b.read('lobby')
 assert.equal(transferred.host,1)
 assert.deepEqual(transferred.items,lobby.items)
 b.send({type:'settings',items:{enabled:true,selected:['Honey','Honey','unknown']}})
 assert.deepEqual((await b.read('lobby')).items,{enabled:true,selected:['Honey']})
 const c=await connect({type:'resume',code,token})
 const returned=await c.read('seat')
 assert.equal(returned.id,0)
 assert.equal(returned.playerId,playerId)
 assert.equal(returned.key,key)
 assert(!JSON.stringify(lobby).includes(key))
 for(let i=2;i<10;i++)assert.equal((await (await connect({...join,character:i+1})).read('seat')).id,i)
 const extra=await connect(join)
 assert.match((await extra.read('error')).message,/full/)
 extra.send({...join,code:'AAAA'})
 assert.match((await extra.read('error')).message,/not found/)
 b.send({type:'start'})
 const initial=await b.read('state')
 const claimed=[2,15]
 for(const id of [3,4,5,6,7,8,9,10]){claimed.push(id);await nextPicks(claimed)}
 await nextPicks(claimed,true)
 watcher.close()
 assert.equal(new Set(initial.game.players.map(p=>p.id)).size,10)
 assert.equal(new Set(initial.game.players.map(p=>p.character)).size,10)
 extra.send(join)
 assert.match((await extra.read('error')).message,/started/)
 assert.equal(initial.host,1)
 assert.equal(initial.limit,1)
 assert.equal(initial.game.finish,19)
 assert.deepEqual(initial.game.itemPool,['Honey'])
 b.send({type:'settings',seq:initial.seq,items:{enabled:false}})
 b.send({type:'sync'})
 assert.deepEqual((await b.read('state')).game.itemPool,['Honey'])
 await c.read('state')
 const d=await connect({...pick,type:'create',format:'gauntlet'},true)
 const nextCode=(await d.read('seat')).code
 const e=await connect({...join,code:nextCode},true)
 await e.read('seat')
 d.send({type:'start'})
 let snapshot=await d.read('state')
 await e.read('state')
 async function step(peers){
  const messages=await Promise.all(peers.map(peer=>peer.read(['turn','state'])))
  // Confirm private inventory is delivered only to its owner, then compare
  // the public views and collect each peer's own slot for the shared test driver.
  for(const group of [m=>m.game.players,...(messages[0].events||[]).map((_,i)=>m=>m.events[i].players)]){
   for(const p of group(messages[0])){
    if(!p.bag?.length)continue
    const owner=peers.findIndex(peer=>peer.id===p.id)
    if(owner<0)continue
    const own=group(messages[owner]).find(q=>q.id===p.id)
    assert.equal(typeof own.bag[0],'string')
    assert.equal(own.itemIds.length,1)
    for(const [i,msg] of messages.entries()){
     if(i===owner)continue
     const other=group(msg).find(q=>q.id===p.id)
     assert.deepEqual(other.bag,[null])
     assert.deepEqual(other.itemIds,[])
     assert.equal(other.pendingItem,undefined)
     if(own.pendingItem)other.pendingItem=true
     other.bag=own.bag
     other.itemIds=own.itemIds
    }
   }
  }
  for(const message of messages)assert.deepEqual(message,messages[0])
  return messages[0]
 }
 async function finishAction(peers,message){
  while(message.busy)message=await step(peers)
  return message
 }
 const actor=snapshot.game.players[0].id?e:d,other=actor===d?e:d
 actor.send({type:'roll',steady:5,seq:snapshot.seq})
 const invalid=await actor.read('state')
 assert.equal(invalid.game.moves,0)
 assert.equal(invalid.seq,snapshot.seq)
 actor.send({type:'roll',steady:2,seq:snapshot.seq})
 const rolling=await step([d,e])
 assert.equal(rolling.events[0].kind,'result')
 assert.equal(rolling.events[0].d,2)
 assert.equal(rolling.events[0].fixed,true)
 assert.equal(rolling.game.players[0].stats.rolls,0)
 assert(Math.abs(rolling.deadline-rolling.events[0].startsAt-1100)<.001)
 // Legacy acknowledgements cannot speed up the race. Silent peers cannot delay it.
 for(const peer of [d,e])peer.send({type:'ack',seq:rolling.seq})
 other.send({type:'clock',sent:42})
 const clock=await other.read('clock')
 assert.equal(clock.sent,42)
 assert(clock.serverTime>=rolling.serverTime)
 const hop=await step([d,e])
 assert.equal(hop.events[0].kind,'hop')
 assert.equal(hop.events[0].startsAt,rolling.deadline)
 assert(Math.abs(hop.deadline-hop.events[0].startsAt-720)<.001)
 assert(hop.serverTime>=rolling.deadline&&hop.serverTime<rolling.deadline+500)
 assert.equal(hop.game.players[0].x,1)
 // Older clients cannot use items or change the race with stale messages.
 other.send({type:'item',item:'Boost',index:0,seq:hop.seq})
 other.send({type:'sync'})
 const current=await other.read('state')
 assert.equal(current.seq,hop.seq)
 assert.equal(current.deadline,hop.deadline)
 assert.deepEqual(current.events,hop.events)
 const next=await step([d,e])
 assert.equal(next.events[0].startsAt,hop.deadline)
 assert.equal(next.game.players[0].x,2)
 assert(next.serverTime>=hop.deadline&&next.serverTime<hop.deadline+500)
 assert(current.game.players.every(p=>!('bag' in p)))
 snapshot=await finishAction([d,e],next)
 assert.equal(snapshot.game.players[0].x,4)
 assert.equal(snapshot.game.moves,1)
 const push={type:'debug',command:'back',target:snapshot.game.players[0].id,tiles:1,seq:snapshot.seq}
 e.send(push)
 e.send({type:'sync'})
 assert.equal((await e.read('state')).game.players[0].x,4)
 d.send(push)
 snapshot=await finishAction([d,e],await step([d,e]))
 assert.equal(snapshot.game.players[0].x,3)
 assert.equal(snapshot.game.moves,1)
 for(let round=1;round<=3;round++){
  for(let i=0;i<20;i++){
   const id=snapshot.game.players[snapshot.game.turn].id
   const [actor,other]=id?[e,d]:[d,e]
   const seq=snapshot.seq
   other.send({type:'roll',seq})
   const x=snapshot.game.players[snapshot.game.turn].x
   actor.send({type:'roll',seq,steady:id===0?([0,4,18].includes(x)?2:3):undefined})
   snapshot=await finishAction([d,e],await step([d,e]))
   if(snapshot.game.finished){
    assert.equal(snapshot.rounds.length,round)
    assert.deepEqual(snapshot.rounds[round-1].rows.map(p=>p.score),[6,3])
    break
   }
  }
  assert(snapshot.game.finished)
  if(round<3){
   assert(snapshot.nextRoundAt>snapshot.serverTime)
   const end=snapshot.nextRoundAt
   // A guest cannot shorten the timer. The host can advance the whole room.
   const skip={type:'nextRound',seq:snapshot.seq,roundId:snapshot.roundId}
   if(round===1)e.send(skip)
   else {d.send(skip);d.send(skip)}
   snapshot=await step([d,e])
   assert(round===1?snapshot.serverTime>=end:snapshot.serverTime<end)
   assert.equal(snapshot.nextRoundAt,0)
   assert.equal(snapshot.rounds.length,round)
   assert.equal(snapshot.game.moves,0)
  }
 }
 // A skip cannot bypass final standings or create a fourth round.
 assert.equal(snapshot.nextRoundAt,0)
 d.send({type:'nextRound',seq:snapshot.seq})
 d.send({type:'sync'})
 assert.equal((await d.read('state')).rounds.length,3)
 // Only the host can return the room to its lobby. Seats and settings survive.
 e.send({type:'rematch',seq:snapshot.seq})
 e.send({type:'sync'})
 assert.equal((await e.read('state')).rounds.length,3)
 d.send({type:'rematch',seq:snapshot.seq})
 const again=await d.read('lobby')
 assert.deepEqual(again,await e.read('lobby'))
 assert.equal(again.members.length,2)
 d.send({type:'profile',name:'Renamed',character:1})
 assert.equal((await d.read('lobby')).members[0].name,'Renamed')
 d.send({type:'settings',items:{enabled:true,selected:['Slow Leader','Power up','Reroll']}})
 await d.read('lobby')
 d.send({type:'start'})
 const fresh=await step([d,e])
 assert.equal(fresh.rounds.length,0)
 assert.equal(fresh.game.players.find(p=>p.id===0).character,1)
 assert.deepEqual(fresh.game.itemPool,['Power up','Reroll'])
 const give={type:'debug',command:'give',target:0,item:'Power up'}
 let state=fresh
 d.send({...give,seq:state.seq})
 state=await finishAction([d,e],await step([d,e]))
 const previousId=state.game.players.find(p=>p.id===0).itemIds[0]
 d.send({...give,seq:state.seq})
 state=await finishAction([d,e],await step([d,e]))
 const owner=state.game.players.find(p=>p.id===0)
 assert.equal(owner.itemIds.length,1)
 assert.notEqual(owner.itemIds[0],previousId)
 d.send({type:'item',index:0,item:'Power up',itemId:previousId,seq:state.seq})
 await d.read('itemRejected')
 const use=d.send({type:'item',index:0,item:'Power up',itemId:owner.itemIds[0],seq:state.seq})
 d.send(use)
 d.send({...use,requestId:use.requestId+1})
 state=await finishAction([d,e],await step([d,e]))
 const after=state.game.players.find(p=>p.id===0)
 assert.equal(after.power,3)
 assert.deepEqual(after.itemIds,[])
 // The server offers one retry and commits the replacement roll for both peers.
 const retryActor=state.game.players[state.game.turn].id
 const peer=[d,e][retryActor]
 d.send({...give,seq:state.seq,item:'Reroll',target:retryActor})
 state=await finishAction([d,e],await step([d,e]))
 peer.send({type:'item',index:0,item:'Reroll',itemId:state.game.players[state.game.turn].itemIds[0],seq:state.seq})
 state=await finishAction([d,e],await step([d,e]))
 peer.send({type:'roll',seq:state.seq})
 state=await finishAction([d,e],await step([d,e]))
 assert(state.game.players[state.game.turn].retryChoice)
 assert.notEqual(state.choice,null)
 peer.send({type:'roll',retry:true,seq:state.seq})
 state=await finishAction([d,e],await step([d,e]))
 assert.equal(state.choice,null)
 assert.equal(state.game.players.find(p=>p.id===retryActor).stats.rolls,2)
 // A host can switch between formats, and the lap setting survives a reconnect.
 const loopHost=await connect({...pick,type:'create',laps:true,board:{}})
 const loopSeat=await loopHost.read('seat')
 assert.equal((await loopHost.read('lobby')).rounds,1)
 loopHost.send({type:'settings',format:'gauntlet'})
 assert.equal((await loopHost.read('lobby')).rounds,3)
 loopHost.send({type:'settings',format:'laps'})
 assert.equal((await loopHost.read('lobby')).rounds,1)
 loopHost.send({type:'addBot'})
 await loopHost.read('lobby')
 loopHost.send({type:'start'})
 const lapState=await loopHost.read('state')
 assert.equal(lapState.limit,1)
 assert.equal(lapState.game.finish,40)
 loopHost.ws.close()
 const loopReturn=await connect({type:'resume',code:loopSeat.code,token:loopSeat.token})
 assert.equal((await loopReturn.read('state')).game.laps,true)
 loopReturn.ws.close()
 const large=await connect({...pick,type:'create'})
 await large.read('lobby')
 for(let i=1;i<=9;i++){
  large.send({type:'addBot'})
  const roster=(await large.read('lobby')).members
  assert.equal(roster.length,i+1)
  assert.equal(roster[i].name,'Bot '+i)
 }
 large.send({type:'addBot'})
 assert.match((await large.read('error')).message,/full/)
 large.ws.close()
 const host=await connect({...pick,type:'create',rounds:1,items:{enabled:true,selected:['Boost']}})
 await host.read('lobby')
 host.send({type:'addBot'})
 const added=await host.read('lobby')
 assert.equal(added.rounds,1)
 assert.equal(added.members[1].bot,true)
 assert.notEqual(added.members[1].character,added.members[0].character)
 host.send({type:'removeBot',id:added.members[1].id})
 assert.equal((await host.read('lobby')).members.length,1)
 host.send({type:'addBot'})
 await host.read('lobby')
 host.send({type:'start'})
 let game=await host.read('state')
 assert.equal(game.limit,1)
 assert.deepEqual(game.game.itemPool,['Boost'])
 if(game.game.players[game.game.turn].id===0){
  host.send({type:'roll',seq:game.seq})
  game=await finishAction([host],await step([host]))
 }
 const botMove=await host.read('state')
 assert.equal(botMove.events[0].actor,1)
 assert.equal(botMove.game.moves,game.game.moves+1)
 // A normal host cannot use debug commands. Opt in on reconnect.
 const normal=await connect({...pick,type:'create',board:{},items:{enabled:true,selected:['Boost']}})
 const burstSeat=await normal.read('seat')
 const peers=[normal]
 for(let i=1;i<6;i++)peers.push(await connect({...join,code:burstSeat.code,character:i+6}))
 await Promise.all(peers.slice(1).map(peer=>peer.read('seat')))
 normal.send({type:'start'})
 let burst=await step(peers)
 normal.send({...give,item:'Boost',seq:burst.seq})
 normal.send({type:'sync'})
 assert.equal((await normal.read('state')).game.players.find(p=>p.id===0).bag.length,0)
 peers[0]=await connect({type:'resume',code:burstSeat.code,token:burstSeat.token},true)
 burst=await peers[0].read('state')
 for(let id=0;id<peers.length;id++){
  peers[0].send({...give,item:'Boost',target:id,seq:burst.seq})
  burst=await finishAction(peers,await step(peers))
 }
 // All clients act on the same snapshot. Reveals and moves must agree.
 peers.forEach((peer,id)=>{
  const itemId=burst.game.players.find(p=>p.id===id).itemIds[0]
  peer.send({type:'item',index:0,item:'Boost',itemId,origin:0,seq:burst.seq})
 })
 const revealed=[],moved=[]
 do{
  burst=await step(peers)
  const event=burst.events?.[0]
  if(event?.kind==='item')revealed.push(event.id)
  if(event?.kind==='hop'&&event.end)moved.push(event.ids[0])
 }while(burst.busy)
 assert.equal(new Set(revealed).size,peers.length)
 assert.deepEqual(moved,revealed)
 assert(burst.game.players.every(p=>p.x===3&&p.stats.used===1&&!p.bag.length))
 for(const peer of peers)peer.ws.close()
 // A stale origin keeps the item. A valid tap waits for the destination, survives
 // sync and fires once, even when delivered two hops late or repeated.
 for(const delay of [0,2]){
  const host=await connect({...pick,type:'create',board:{},items:{enabled:true,selected:['Honey']}},true)
  const guest=await connect({...join,code:(await host.read('seat')).code,character:1})
  await guest.read('seat')
  host.send({type:'start'})
  const pair=[host,guest]
  let s=await step(pair)
  host.send({...give,item:'Honey',seq:s.seq})
  s=await finishAction(pair,await step(pair))
  const itemId=s.game.players[0].itemIds[0]
  host.send({type:'roll',steady:3,seq:s.seq})
  do{s=await step(pair)}while(s.events[0]?.kind!=='hop')
  const tap={type:'item',index:0,item:'Honey',itemId,seq:s.seq,origin:3}
  host.send({...tap,seq:s.seq-1,origin:0})
  assert.equal((await host.read('itemRejected')).reason,'moved')
  for(let i=0;i<delay;i++)s=await step(pair)
  host.send(tap)
  assert.equal((await host.read('itemQueued')).itemId,itemId)
  host.send(tap)
  await host.read('itemRejected')
  host.send({type:'sync'})
  const sync=await host.read('state')
  assert.equal(sync.seq,s.seq)
  assert(sync.game.players[0].pendingItem)
  assert.equal(sync.game.players[0].stats.used,0)
  s=await step(pair)
  for(const x of [2,3].slice(delay)){
   assert.equal(s.events[0].kind,'hop')
   assert.equal(s.game.players[0].x,x)
   assert.equal(s.game.players[0].stats.used,0)
   s=await step(pair)
  }
  assert.equal(s.events[0].kind,'honey')
  assert.equal(s.events[0].origin,3)
  assert.equal(s.events[0].to,2)
  s=await step(pair)
  assert.equal(s.events[0].kind,'puddle')
  assert.deepEqual(s.game.puddles,[2])
  s=await finishAction(pair,s)
  assert.equal(s.game.players[0].x,3)
  assert.equal(s.game.players[0].stats.used,1)
  host.ws.close();guest.ws.close()
 }
 // The skill intro and explanation must each occupy a server-scheduled step.
 const gravity=await connect({...pick,type:'create',character:4})
 const friend=await connect({...join,code:(await gravity.read('seat')).code,character:7})
 await friend.read('seat')
 gravity.send({type:'start'})
 const pair=[gravity,friend]
 const initialGravity=await step(pair)
 pair[initialGravity.game.players[0].id].send({type:'roll',seq:initialGravity.seq})
 const kinds=[]
 let prev
 for(;;){
  const update=await step(pair)
  if(!update.busy)break
  const event=update.events[0]
  if(prev)assert.equal(event.startsAt,prev.deadline)
  kinds.push(event.gravity===undefined?event.kind:'pull')
  prev=update
 }
 assert.deepEqual(kinds.slice(kinds.indexOf('skill'),kinds.indexOf('skill')+3),['skill','explain','pull'])
 assert(kinds.includes('gravityBonus'))
 // Both clients see Raccoon's raw result before the player commits.
 const dane=await connect({...pick,type:'create',character:3,board:{}})
 const daneCode=(await dane.read('seat')).code
 const player=await connect({...join,code:daneCode,character:7})
 assert.equal((await player.read('seat')).code,daneCode)
 const duo=[dane,player]
 dane.send({type:'start'})
 let flipState=await step(duo)
 const daneRound=flipState.roundId
 for(const flip of [true,false]){
  if(!flip){
   player.send({type:'roll',seq:flipState.seq})
   flipState=await finishAction(duo,await step(duo))
  }
  const startX=flipState.game.players[0].x
  const index=flipState.game.turn
  const roller=duo[flipState.game.players[index].id]
  roller.send({type:'roll',seq:flipState.seq})
  flipState=await finishAction(duo,await step(duo))
  const raw=flipState.game.players[index].lastRoll
  assert.equal(flipState.choice,raw)
  assert.equal(flipState.game.players[index].x,startX)
  roller.send({type:'roll',flip,seq:flipState.seq})
  flipState=await finishAction(duo,await step(duo))
  assert.equal(flipState.game.players[index].x,startX+(flip?7-raw:raw))
  assert.equal(flipState.game.players[index].stats.rolls,flip?1:2)
  assert.equal(flipState.choice,null)
 }
 // A guest can leave an active race without a host handoff or round reset.
 assert.equal(flipState.game.moves,3)
 player.send({type:'leave'})
 const left=await dane.read('presence')
 assert.equal(left.host,dane.id)
 assert(left.members.find(m=>m.id===player.id).bot)
 dane.send({type:'sync'})
 const ongoing=await dane.read('state')
 assert.equal(ongoing.roundId,daneRound)
 assert.equal(ongoing.game.moves,flipState.game.moves)
 dane.ws.close()
 const leader=await connect({...pick,type:'create'})
 const seat=await leader.read('seat')
 const guest=await connect({...join,code:seat.code})
 const guestSeat=await guest.read('seat')
 leader.send({type:'start'})
 const atStart=await step([leader,guest])
 leader.send({type:'away'})
 let presence=await guest.read('presence')
 assert(!presence.members[0].online)
 assert.equal(presence.host,0)
 while(!presence.members[0].auto)presence=await guest.read('presence')
 assert.equal(presence.host,1)
 leader.send({type:'sync'})
 const back=await leader.read('state')
 assert.equal(back.host,1)
 assert(!back.members[0].auto)
 const disconnected=once(leader.ws,'close')
 guest.send({type:'kick',id:0})
 assert.equal((await disconnected)[0],4003)
 const reclaimed=await connect({type:'resume',token:seat.token,code:seat.code})
 assert.equal((await reclaimed.read('seat')).playerId,seat.playerId)
 const returnedState=await reclaimed.read('state')
 assert(!returnedState.members[0].auto)
 assert.equal(returnedState.roundId,atStart.roundId)
 assert.equal(returnedState.host,1)
 guest.send({type:'leave'})
 let migrated
 do{migrated=await reclaimed.read('presence')}while(migrated.host!==0)
 assert(migrated.members[1].bot)
 const expired=await connect({type:'resume',token:guestSeat.token,code:seat.code})
 assert.match((await expired.read('error')).message,/expired/)
 const newRoom=await connect({...pick,type:'create',key:seat.key})
 assert.equal((await newRoom.read('seat')).playerId,seat.playerId)
 const ownerRoom=await connect({...pick,character:6,type:'create',board:{4:{to:10}}})
 const reservedCode=(await ownerRoom.read('seat')).code
 const reserve=await connect({...join,code:reservedCode})
 const reserveSeat=await reserve.read('seat')
 assert.deepEqual((await ownerRoom.read('lobby')).board,{4:{to:10}})
 await ownerRoom.read('lobby')
 reserve.send({type:'settings',board:{4:{to:20}}})
 reserve.send({type:'sync'})
 await reserve.read('lobby')
 assert.deepEqual((await reserve.read('lobby')).board,{4:{to:10}})
 await ownerRoom.read('lobby')
 ownerRoom.send({type:'settings',board:{4:{to:12},19:{to:21}}})
 assert.deepEqual((await ownerRoom.read('lobby')).board,{4:{to:12}})
 reserve.ws.close()
 await ownerRoom.read('lobby')
 ownerRoom.send({type:'start'})
 const reservedState=await ownerRoom.read('state')
 assert.equal(reservedState.game.players.length,2)
 assert.equal(reservedState.game.players.find(p=>p.id===0).character,6)
 assert.deepEqual(reservedState.game.board,{4:{to:12}})
 const resume=await connect({type:'resume',code:reservedCode,token:reserveSeat.token})
 const resumedBoard=await resume.read('state')
 assert.equal(resumedBoard.roundId,reservedState.roundId)
 assert.deepEqual(resumedBoard.game.board,reservedState.game.board)
 const missing=await connect({type:'resume',code:'AAAA',token})
 assert.equal((await missing.read('error')).reason,'roomGone')
 const exited=once(server,'exit')
 const lobbyClosed=once(newRoom.ws,'close')
 server.kill('SIGTERM')
 await ownerRoom.read('noRematch')
 assert.equal((await lobbyClosed)[0],4010)
 for(const type of ['create','join']){
  const refused=await connect({...join,type,code:reservedCode})
  assert.equal((await once(refused.ws,'close'))[0],4010)
 }
 resume.ws.close()
 const during=await connect({type:'resume',code:reservedCode,token:reserveSeat.token})
 await during.read('noRematch')
 assert.equal((await during.read('state')).roundId,reservedState.roundId)
 during.send({type:'sync'})
 await during.read('state')
 assert.equal((await once(during.ws,'close'))[0],4010)
 assert.deepEqual(await exited,[0,null])
 console.log('Room, reconnect, access, turn, scoring and shutdown tests passed')
}
test().finally(()=>{clearTimeout(timeout);if(server.exitCode===null)server.kill('SIGKILL')})
