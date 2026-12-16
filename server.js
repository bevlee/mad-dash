const {createServer}=require('node:http')
const {readFileSync}=require('node:fs')
const {randomInt,randomBytes}=require('node:crypto')
const {WebSocketServer}=require('ws')
const {Race,Playback,escapeName}=require('./race')
const {Series,ROUNDS}=require('./series')
const lanHost=require('node:os').hostname().split('.')[0]+'.local'
const html=readFileSync(__dirname+'/index.html')
const alphabet='BCDFGHJKLMNPQRSTVWXYZ'
const rooms=new Map()
function newCode(){
 let code
 do{code=Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(code))
 return code
}
const server=createServer((req,res)=>{
 if(!/^\/(?:index\.html|r\/[a-z]{4}\/?)?(?:\?.*)?$/i.test(req.url))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}).end(html)
})
const sockets=new WebSocketServer({server,maxPayload:4096,verifyClient:({origin,req})=>!origin||origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
function send(ws,msg){if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
function error(ws,message){send(ws,{type:'error',message})}
function broadcast(r,msg){for(const m of r.members)send(m.ws,msg)}
function lobby(r){
 broadcast(r,{type:'lobby',rounds:r.limit,host:r.host,members:r.members.map(({id,name,character,ws,bot})=>({id,name,character,bot,online:!!ws}))})
}
function state(r,events=[]){
 return {type:'state',host:r.host,seq:r.seq,events,limit:r.limit,choice:r.choice,busy:r.busy,
  remaining:Math.max(0,r.deadline-Date.now()),game:r.game,rounds:r.series.rounds.map(({rows})=>({rows}))}
}
function freeSeat(r){return [0,1,2,3,4,5].find(id=>!r.members.some(m=>m.id===id))}
function botTurn(r){return r.members.some(m=>m.bot&&m.id===r.game.current.id)}
function begin(r){
 const roster=r.members.map(({id,character,name})=>({id,character,name}))
 if(!r.series){
  for(let i=roster.length-1;i>0;i--){const j=randomInt(i+1);[roster[i],roster[j]]=[roster[j],roster[i]]}
  r.order=roster
  r.series=new Series(roster.map(p=>p.id),r.limit)
 }else r.order.push(r.order.shift())
 r.game=new Race(r.order,Math.random,(msg,info={})=>{
  r.frames.push({msg,actor:r.game.current.id,peels:[...r.game.peels],players:structuredClone(r.game.standings()),...info})
 })
 r.frames=[];r.playback=new Playback();r.choice=null;r.busy=false;r.seq++;r.ready=new Set()
 r.deadline=Date.now()+(botTurn(r)?1000:10000)
 broadcast(r,state(r))
}
function resolve(r,action){
 const g=r.game,p=g.current
 const remaining=r.busy?r.remaining:Math.max(0,r.deadline-Date.now())
 if(action.type==='debug'){
  if(!r.playback.start(g.debugSteps(action)))return false
 }else if(action.type==='item'){
  const q=g.players.find(q=>q.id===action.id)
  if(!q||q.bag[action.index]!==action.item)return false
  const power=q.power
  if(!r.playback.start(g.useSteps(q,action.index)))return false
  if(p===q&&r.choice!==null&&!power&&p.power)r.choice++
 }else{
  const picking=r.choice!==null
  const d=picking?(action.three?3:r.choice):botTurn(r)?g.botMove():g.roll()
  if(!p.stun&&!picking&&p.character===3&&d!==3&&!action.auto){
   r.choice=d
   r.playback.start(g.showRollSteps(d))
  }else{
   const display=!picking?{}:d!==r.choice?{fixed:true}:null
   r.choice=null
   r.playback.start(g.playSteps(d,display))
  }
 }
 r.remaining=action.type==='roll'?10000:remaining
 sendStep(r)
 return true
}
function sendStep(r){
 r.seq++
 r.busy=true
 r.waiting=new Set(r.members.filter(m=>m.ws).map(m=>m.id))
 // Interrupts invalidate acknowledgements for the previous animation.
 const frame=r.frames.shift()
 r.deadline=Date.now()+(frame.kind==='skill'?7500:4500)
 broadcast(r,state(r,[frame]))
}
function settle(r){
 if(r.playback.resume())return sendStep(r)
 r.busy=false
 const g=r.game
 if(g.over){
  r.series.record(g)
  r.deadline=0
  broadcast(r,state(r))
  return
 }
 if(g.current.place){g.advance();r.choice=null;r.remaining=10000}
 r.deadline=Date.now()+r.remaining
 if(botTurn(r))r.deadline=Date.now()+1000
 else if(g.current.stun&&!g.current.bag.includes('Cleanse'))r.deadline=Date.now()+1600
 broadcast(r,{type:'turn',seq:r.seq,game:g,choice:r.choice,remaining:r.deadline-Date.now()})
}
function leave(ws,explicit){
 const {room:r,member:m}=ws
 if(!r||m.ws!==ws)return
 m.ws=null;m.gone=Date.now()
 if(!r.game){
  if(explicit)r.members=r.members.filter(v=>v!==m)
  if(r.host===m.id)r.host=r.members.find(v=>v.ws)?.id
  lobby(r)
 }else{
  r.waiting?.delete(m.id)
  if(explicit)m.token=null
 }
}
function enter(ws,a){
 const name=escapeName(a.name)
 if(a.type!=='resume'&&(!name||!Number.isInteger(a.character)||a.character<0||a.character>5))return error(ws,'Enter your nickname and choose a racer.')
 let r=rooms.get(a.code)
 if(a.type==='create'){
  if(rooms.size>=500)return error(ws,'Room limit reached. Try again later.')
  r={code:newCode(),members:[],seq:0,limit:ROUNDS}
  rooms.set(r.code,r)
 }
 if(!r)return error(ws,'Room not found. Check the four letters or ask for a fresh link.')
 let m
 if(a.type==='resume'){
  m=r.members.find(q=>q.token&&q.token===a.token)
  if(!m)return error(ws,'Your seat expired. Join again to take a new seat.')
  if(m.ws)m.ws.close(4001,'Seat opened elsewhere')
 }else{
  if(r.game)return error(ws,'This race has started. Ask for the next room.')
  if(r.members.length>=6)return error(ws,'This room is full.')
  const id=freeSeat(r)
  m={name,character:a.character,id,token:randomBytes(24).toString('hex')}
  r.members.push(m)
 }
 m.ws=ws;ws.room=r;ws.member=m;r.host??=m.id
 send(ws,{type:'seat',lanHost,code:r.code,id:m.id,token:m.token})
 if(r.game)send(ws,state(r))
 else lobby(r)
}
function handle(ws,a){
 if(!a||typeof a.type!=='string')return
 const {room:r,member:m}=ws
 if(!r){
  if(['create','join','resume'].includes(a.type))enter(ws,a)
  return
 }
 if(m.ws!==ws)return
 if(a.type==='leave'){leave(ws,true);ws.close();return}
 if(!r.game){
  if(r.host!==m.id)return
  if(a.type==='addBot'){
   const id=freeSeat(r)
   if(id===undefined)return error(ws,'This room is full.')
   const name=[1,2,3,4,5,6].map(n=>'Bot '+n).find(name=>!r.members.some(m=>m.name===name))
   r.members.push({id,name,character:randomInt(6),bot:true})
   lobby(r)
  }else if(a.type==='removeBot'){
   r.members=r.members.filter(q=>!q.bot||q.id!==a.id)
   lobby(r)
  }else if(a.type==='start'){
   const online=r.members.filter(p=>p.ws||p.bot)
   if(online.length<2)return error(ws,'Wait for another player.')
   r.members=online;begin(r)
  }
  return
 }
 if(a.type==='sync')return send(ws,state(r))
 // Allow an item sent as a step changes, provided its slot still matches.
 if(a.seq!==r.seq&&!(a.type==='item'&&a.seq===r.seq-1)){
  if(a.type==='item')send(ws,{type:'itemRejected'})
  return
 }
 if(a.type==='ack'&&r.busy){
  r.waiting.delete(m.id)
  if(!r.waiting.size)settle(r)
  return
 }
 if(r.game.over&&!r.busy&&a.type==='ready'&&!r.series.complete){r.ready.add(m.id);return}
 if(r.game.over)return
 const p=r.game.current
 if(a.type==='debug'&&m.id===r.host){
  if(!resolve(r,a))error(ws,'Debug action unavailable. Check the racer and try again.')
 }else if(a.type==='item'&&[0,1].includes(a.index)&&typeof a.item==='string'){
  const action={type:'item',index:a.index,id:m.id,item:a.item}
  if(!resolve(r,action))send(ws,{type:'itemRejected'})
 }else if(a.type==='roll'&&!r.busy&&m.id===p.id){
  resolve(r,{type:'roll',three:a.three===true})
 }
}
sockets.on('connection',ws=>{
 ws.alive=true
 ws.on('pong',()=>ws.alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>leave(ws,false))
 ws.on('message',data=>{
  let msg
  try{msg=JSON.parse(data)}catch{return}
  handle(ws,msg)
 })
})
setInterval(()=>{
 for(const ws of sockets.clients){
  if(!ws.alive)ws.terminate()
  else{ws.alive=false;ws.ping()}
 }
},10000).unref()
setInterval(()=>{
 const now=Date.now()
 for(const r of rooms.values()){
  const connected=r.members.filter(m=>m.ws)
  if(!connected.length){
   if(!r.members.some(m=>now-m.gone<15*60000))rooms.delete(r.code)
   continue
  }
  if(!r.game){
   const n=r.members.length
   r.members=r.members.filter(m=>m.bot||m.ws||now-m.gone<45000)
   if(n!==r.members.length)lobby(r)
  }else if(r.busy){
   if(!r.waiting.size||now>=r.deadline)settle(r)
  }else if(r.game.over){
   if(!r.series.complete&&connected.every(m=>r.ready.has(m.id)))begin(r)
  }else if(now>=r.deadline){
   const p=r.game.current
   const index=botTurn(r)?r.game.botItem(p):-1
   if(index>=0)resolve(r,{type:'item',id:p.id,index,item:p.bag[index]})
   else resolve(r,{type:'roll',auto:true})
  }
 }
},100).unref()
server.listen(Number(process.env.PORT||4173),process.env.HOST,()=>process.send?.(server.address().port))
