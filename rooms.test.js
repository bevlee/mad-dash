const assert=require('node:assert/strict')
const {fork}=require('node:child_process')
const {once}=require('node:events')
const WebSocket=require('ws')
const server=fork(require.resolve('./server'),[],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'}})
const timeout=setTimeout(()=>{server.kill();throw Error('Room test timed out')},10000)
async function test(){
 const [port]=await once(server,'message')
 const address='127.0.0.1:'+port
 async function connect(request){
  const ws=new WebSocket('ws://'+address)
  const inbox=[]
  ws.on('message',bytes=>inbox.push(JSON.parse(bytes)))
  const send=data=>ws.send(JSON.stringify(data))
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
  return {ws,send,read}
 }
 const pick={name:'<B> & 🌈',character:2}
 const a=await connect({...pick,type:'create',rounds:2})
 const {code,token}=await a.read('seat')
 assert.match(code,/^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/)
 assert.equal((await fetch('http://'+address+'/r/'+code)).status,200)
 const join={...pick,type:'join',code}
 const b=await connect(join)
 const lobby=await b.read('lobby')
 assert.equal(lobby.rounds,3)
 assert.equal(lobby.members.length,2)
 assert.equal(lobby.members[0].name,'&lt;B&gt; &amp; 🌈')
 assert(!JSON.stringify(lobby).includes(token))
 a.ws.close()
 assert.equal((await b.read('lobby')).host,1)
 const c=await connect({type:'resume',code,token})
 assert.equal((await c.read('seat')).id,0)
 for(let i=2;i<6;i++)assert.equal((await (await connect(join)).read('seat')).id,i)
 const extra=await connect(join)
 assert.match((await extra.read('error')).message,/full/)
 extra.send({...join,code:'AAAA'})
 assert.match((await extra.read('error')).message,/not found/)
 b.send({type:'start'})
 const initial=await b.read('state')
 assert.equal(new Set(initial.game.players.map(p=>p.id)).size,6)
 assert(initial.game.players.every(p=>p.character===2))
 extra.send(join)
 assert.match((await extra.read('error')).message,/started/)
 assert.equal(initial.host,1)
 await c.read('state')
 const grant={type:'debug',target:0,command:'give',item:'Banana',seq:initial.seq}
 c.send(grant)
 c.send({type:'sync'})
 assert.deepEqual((await c.read('state')).game.players.find(p=>p.id===0).bag,[])
 b.send(grant)
 const granted=await b.read('state')
 assert.deepEqual(granted,await c.read('state'))
 assert.deepEqual(granted.game.players.find(p=>p.id===0).bag,['Banana'])
 assert.equal(granted.game.turn,initial.game.turn)
 const d=await connect({...pick,type:'create'})
 const nextCode=(await d.read('seat')).code
 const e=await connect({...join,code:nextCode})
 d.send({type:'start'})
 let snapshot=await d.read('state')
 await e.read('state')
 async function step(peers){
  const messages=await Promise.all(peers.map(peer=>peer.read(['turn','state'])))
  for(const message of messages)assert.deepEqual(message,messages[0])
  return messages[0]
 }
 async function finishAction(peers,message){
  while(message.busy){
   for(const peer of peers)peer.send({type:'ack',seq:message.seq})
   message=await step(peers)
  }
  return message
 }
 // Throw during the opponent's first hop, without acknowledging the hop.
 const actor=snapshot.game.players[0].id?e:d,other=actor===d?e:d
 const target=actor===d?1:0
 d.send({...grant,target,seq:snapshot.seq})
 snapshot=await finishAction([d,e],await step([d,e]))
 actor.send({type:'roll',seq:snapshot.seq})
 const rolling=await step([d,e])
 for(const peer of [d,e])peer.send({type:'ack',seq:rolling.seq})
 const hop=await step([d,e])
 assert.equal(hop.events[0].kind,'hop')
 assert.equal(hop.game.players[0].x,1)
 other.send({type:'item',index:0,item:'Banana',seq:hop.seq})
 const thrown=await step([d,e])
 assert.equal(thrown.events[0].kind,'banana')
 assert.equal(thrown.game.players[0].x,1)
 assert.deepEqual(thrown.game.players[1].bag,[])
 for(const peer of [d,e])peer.send({type:'ack',seq:hop.seq})
 snapshot=await finishAction([d,e],thrown)
 assert.equal(snapshot.game.players[0].x,4)
 assert.equal(snapshot.game.moves,1)
 assert.deepEqual(snapshot.game.peels,[0])
 for(let round=1;round<=3;round++){
  for(let i=0;i<20;i++){
   const id=snapshot.game.players[snapshot.game.turn].id
   const [actor,other]=id?[e,d]:[d,e]
   const seq=snapshot.seq
   other.send({type:'roll',seq})
   actor.send({type:'roll',seq})
   snapshot=await finishAction([d,e],await step([d,e]))
   if(snapshot.game.finished){
    assert.equal(snapshot.rounds.length,round)
    assert.deepEqual(snapshot.rounds[round-1].rows.map(p=>p.score),[6,3])
    break
   }
  }
  assert(snapshot.game.finished)
  if(round<3){
   for(const peer of [d,e])peer.send({type:'ready',seq:snapshot.seq})
   snapshot=await step([d,e])
   assert.equal(snapshot.game.moves,0)
  }
 }
 const host=await connect({...pick,type:'create',rounds:1})
 await host.read('lobby')
 host.send({type:'addBot'})
 const added=await host.read('lobby')
 assert.equal(added.rounds,3)
 assert.equal(added.members[1].bot,true)
 host.send({type:'removeBot',id:added.members[1].id})
 assert.equal((await host.read('lobby')).members.length,1)
 host.send({type:'addBot'})
 await host.read('lobby')
 host.send({type:'start'})
 let game=await host.read('state')
 assert.equal(game.limit,3)
 if(game.game.players[game.game.turn].id===0){
  host.send({type:'roll',seq:game.seq})
  game=await finishAction([host],await step([host]))
 }
 const botMove=await host.read('state')
 assert.equal(botMove.events[0].actor,1)
 assert.equal(botMove.game.moves,game.game.moves+1)
 console.log('Room, reconnect, access, turn and scoring tests passed')
}
test().finally(()=>{clearTimeout(timeout);server.kill()})
