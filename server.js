const {createServer}=require('node:http')
const {readFileSync}=require('node:fs')
const {randomInt,randomBytes}=require('node:crypto')
const {WebSocketServer}=require('ws')
const {Race,enableCatchUpLimit,enableDryTracks,enableWildRacers,enableTileNumbers,playableIds,removeGroupMoves,positionalItem,modifier,flippedRoll,racers,maxPlayers,cleanBoard,itemRules,Playback,stepDuration,escapeName}=require('./race')
const {limits,identity,active,elect,presence,markAway,markHere}=require('./room-life')
const {Series,ROUNDS}=require('./series')
const lanHost=require('node:os').hostname().split('.')[0]+'.local'
const environment=process.env.GAME_ENV||'production'
const {client,enabled,effective,featureEnabled}=require('./protocol')
const wildRacers=featureEnabled('wild-racers',environment)
if(wildRacers)enableWildRacers()
if(featureEnabled('remove-group-moves',environment))removeGroupMoves()
if(featureEnabled('one-based-tiles',environment))enableTileNumbers()
const dryTracks=featureEnabled('dry-tracks',environment)
if(dryTracks)enableDryTracks()
const limitCatchUp=featureEnabled('limit-catch-up',environment)
if(limitCatchUp)enableCatchUpLimit()
const playable=playableIds(featureEnabled)
const template=readFileSync(__dirname+'/index.html','utf8')
const characterGrid=featureEnabled('character-grid',environment)
const supportsBotSelection=r=>characterGrid&&r.members.every(m=>m.bot||m.characterGrid)
const simpleSlow=featureEnabled('simple-slow',environment)
const singleOnly=featureEnabled('single-race-only',environment)
const newsEnabled=featureEnabled('whats-new',environment)
const served=newsEnabled?template:template
 .replace(/<!-- NEWS_START -->[\s\S]*?<!-- NEWS_END -->/g,'')
 .replace(/\/\* NEWS_DATA \*\/.*?\/\* END_NEWS_DATA \*\//,'[]')
const html=Buffer.from(served.replaceAll('/assets/mad-dash/__ENV__/','/assets/mad-dash/'+environment+'/'))
// The shell is identical for every room. Revalidate on each visit so a release
// always refreshes the client, but unchanged pages transfer no body.
const zlib=require('node:zlib')
const etag='W/"'+require('node:crypto').createHash('sha256').update(html).digest('hex')+'"'
const compressed={
 br:zlib.brotliCompressSync(html,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:8}}),
 gzip:zlib.gzipSync(html)
}
const mediaRoot='/assets/mad-dash/'+environment+'/'
const mediaTypes={webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg'}
const media=new Map()
if(require('node:fs').existsSync(__dirname+'/media')){
 for(const file of require('node:fs').readdirSync(__dirname+'/media')){
  if(/^[a-f0-9]{64}\.(webp|woff2|mp3)$/.test(file))media.set(mediaRoot+file,readFileSync(__dirname+'/media/'+file))
 }
}
const alphabet='BCDFGHJKLMNPQRSTVWXYZ'
const rooms=new Map()
function newCode(){
 let code
 do{code=Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(code))
 return code
}
const server=createServer((req,res)=>{
 if(req.url.startsWith('/assets/')){
  const bytes=media.get(req.url)
  if(!bytes||!['GET','HEAD'].includes(req.method))return res.writeHead(404,{'Cache-Control':'no-store'}).end()
  return res.writeHead(200,{'Content-Type':mediaTypes[req.url.split('.').pop()],'Content-Length':bytes.length,
   'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}).end(bytes)
 }
 const lookup=/^\/picks\/([A-Z]{4})$/.exec(req.url)
 if(lookup){
  const room=rooms.get(lookup[1])
  return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(room&&!room.game?room.members.map(m=>m.character):[]))
 }
 if(req.url==='/version.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({environment,protocol:client.protocol,features:allowed,revision:process.env.GAME_REVISION}))
 if(req.url==='/healthz')return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end('ok')
 if(!/^\/(?:index\.html|r\/[a-z]{4}\/?)?(?:\?.*)?$/i.test(req.url))return res.writeHead(404).end()
 res.setHeader('Cache-Control','private, no-cache')
 res.setHeader('Vary','Accept-Encoding')
 res.setHeader('ETag',etag)
 if(['GET','HEAD'].includes(req.method)&&req.headers['if-none-match']?.split(/,\s*/).includes(etag))return res.writeHead(304).end()
 const accept=req.headers['accept-encoding']||''
 const encoding=['br','gzip'].find(name=>accept.split(',').some(value=>value.trim().toLowerCase()===name))
 if(encoding)res.setHeader('Content-Encoding',encoding)
 const body=compressed[encoding]||html
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':body.length,'Referrer-Policy':'no-referrer'}).end(body)
})
const allowed=enabled(environment)
const iosOrigin=environment==='development'?'capacitor://dev.maddash.bevsoft.com':'capacitor://maddash.bevsoft.com'
const roomItems=r=>effective(r.items,r.members,allowed)
const minimumBuild=Number(process.env.MIN_IOS_BUILD||0)
const storeId=process.env.IOS_APP_STORE_ID
if(!Number.isSafeInteger(minimumBuild)||minimumBuild<0||minimumBuild&&!/^[1-9]\d*$/.test(storeId)){
 throw Error('Use a nonnegative MIN_IOS_BUILD and provide a numeric IOS_APP_STORE_ID when enabled')
}
const sockets=new WebSocketServer({server,maxPayload:4096,verifyClient:({origin,req})=>!origin||origin===iosOrigin||origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
// A filled slot is public, but only its owner receives the draw and use ID.
// Apply the same view to turn updates, animation snapshots and reconnects.
function send(ws,msg){
 if(ws?.readyState!==1)return
 if(msg.game){
  const visible=p=>p.id===ws.member.id||!p.bag?.length?p:{...p,bag:[null],itemIds:[],pendingItem:undefined}
  msg={...msg,game:{...msg.game,players:msg.game.players.map(visible)},
   events:msg.events?.map(f=>({...f,players:f.players.map(visible)}))}
 }
 ws.send(JSON.stringify(msg))
}
function error(ws,message){send(ws,{type:'error',message})}
function broadcast(r,msg){for(const m of r.members)send(m.ws,msg)}
// Keep the listener open for returning racers until the last series finishes.
let shutdownAt=0,closing=false
function disableRematch(ws){
 send(ws,{type:'noRematch'})
}
function finishShutdown(){
 if(closing)return
 closing=true
 for(const r of rooms.values())clearTimeout(r.timer)
 for(const ws of sockets.clients)ws.close(4010,'Server unavailable')
 server.close(()=>process.exit(0))
 // Bound the close handshake even if a client stops responding.
 setTimeout(()=>process.exit(0),1500).unref()
}
function drain(){
 if(shutdownAt)return
 shutdownAt=Date.now()+limits.shutdown
 for(const ws of sockets.clients){
  if(!ws.room)continue
  disableRematch(ws)
  if(!ws.room.game)ws.close(4010,'Server unavailable')
 }
 setTimeout(finishShutdown,limits.shutdown).unref()
}
process.on('SIGTERM',drain)
process.on('SIGINT',drain)
// Pre-join sockets only receive public character IDs, never seats or room state.
function sendPicks(ws,r){
 const taken=r?.members.map(m=>m.character)??[]
 const key=taken.join(',')+'|'+!!r?.game
 if(ws.lastPicks===key)return
 ws.lastPicks=key
 send(ws,{type:'picks',taken,started:!!r?.game})
}
function publishPicks(r){
 for(const ws of sockets.clients)if(ws.watchCode===r.code)sendPicks(ws,r)
}
function lobby(r){
 publishPicks(r)
 broadcast(r,{type:'lobby',...(characterGrid?{characterGrid:supportsBotSelection(r)}:{}),seq:r.seq,board:r.board,items:roomItems(r),format:r.format,rounds:r.limit,...presence(r)})
}
function changed(r){
 elect(r)
 if(r.game)broadcast(r,{type:'presence',...presence(r)})
 else lobby(r)
}
function updateControl(r,m){
 if(!r.game||r.busy||r.game.over||r.game.current.id!==m.id)return
 publishTurn(r,10000)
}
function publishTurn(r,remaining){
 r.deadline=performance.now()+(botTurn(r)?1000:remaining)
 schedule(r)
 broadcast(r,{type:'turn',seq:r.seq,game:r.game,choice:r.choice,...timing(r)})
}
function rematch(r){
 clearTimeout(r.timer)
 r.game=r.series=r.frame=r.order=r.playback=null
 r.seq++;r.deadline=r.nextRoundAt=0
 r.members=r.members.filter(m=>!m.retired)
 for(const m of r.members)m.auto=false
 changed(r)
}
function timing(r){
 const now=performance.now()
 return {serverTime:now,deadline:r.deadline,remaining:Math.max(0,r.deadline-now)}
}
function state(r){
 return {type:'state',...presence(r),roundId:r.roundId,seq:r.seq,events:r.busy?[r.frame]:[],limit:r.limit,choice:r.choice,busy:r.busy,
  ...timing(r),game:r.game,rounds:r.series.rounds.map(({rows})=>({rows}))}
}
// One replaceable timer per room. Each step is anchored to the previous deadline,
// so late callbacks don't add delay to every remaining hop.
function schedule(r){
 clearTimeout(r.timer)
 if(!r.deadline||!r.members.some(m=>m.ws))return
 r.timer=setTimeout(()=>advanceDue(r),Math.max(1,Math.ceil(r.deadline-performance.now())))
}
function advanceDue(r){
 if(performance.now()<r.deadline)return schedule(r)
 if(r.busy)settle(r)
 else if(!r.game.over){
  const p=r.game.current,index=botTurn(r)?r.game.botItem(p):-1
  if(index>=0)resolve(r,{type:'item',id:p.id,index,item:p.bag[index]})
  else resolve(r,{type:'roll',auto:true})
 }
}
const seatIds=Array.from({length:maxPlayers},(_,i)=>i)
function freeSeat(r){return seatIds.find(id=>!r.members.some(m=>m.id===id))}
function botTurn(r){return r.members.some(m=>(m.bot||m.auto)&&m.id===r.game.current.id)}
function begin(r){
 const roster=r.members.map(({id,character,name})=>({id,character,name}))
 if(!r.series){
  for(let i=roster.length-1;i>0;i--){const j=randomInt(i+1);[roster[i],roster[j]]=[roster[j],roster[i]]}
  r.order=roster
  r.series=new Series(roster.map(p=>p.id),r.limit)
 }else r.order.push(r.order.shift())
 r.game=new Race(r.order,Math.random,(msg,info={})=>{
  if(info.pouch&&info.item==='Power up'&&r.choice!==null&&r.game.current.id===info.id&&r.game.current.power===3)r.choice++
  r.frames.push({msg,actor:r.game.current.id,puddles:[...r.game.puddles],players:structuredClone(r.game.standings()),...info})
 },roomItems(r),r.board,r.format==='laps',r.simpleSlow)
 if(r.game.pouchPool)r.game.pouchPool=effective({enabled:true,selected:r.game.pouchPool},r.members,allowed).selected
 publishPicks(r)
 r.frames=[];r.itemBatch=null;r.playback=new Playback();r.choice=null;r.busy=false;r.seq++
 r.roundId=r.seq;r.nextRoundAt=0
 r.deadline=performance.now()+(botTurn(r)?1000:10000)
 schedule(r)
 broadcast(r,state(r))
}
function resolve(r,action){
 const g=r.game,p=g.current
 const remaining=r.busy?r.remaining:Math.max(0,r.deadline-performance.now())
 if(action.type==='debug'){
  if(!r.playback.start(g.debugSteps(action)))return false
 }else if(action.type==='item'){
  const q=g.players.find(q=>q.id===action.id)
  if(!q||q.bag?.[action.index]!==action.item)return false
  const power=q.power
  // Consume each item immediately. Insert continuations below earlier items
  // in the same burst, but above the interrupted turn, so first arrival moves first.
  const batch=r.itemBatch??{seq:r.seq,depth:r.playback.stack.length}
  if(!r.playback.start(g.useSteps(q,action.index),batch.depth))return false
  r.itemBatch=batch
  if(p===q&&r.choice!==null&&!power&&p.power)r.choice+=modifier(p,1)
 }else{
  const picking=r.choice!==null
  const bot=botTurn(r)
  const retry=picking&&action.retry
  if(action.retry&&(!picking||!p.retryChoice)||picking&&action.steady!==undefined||action.flip&&(!picking||p.character!==3))return false
  const steps=bot&&!picking?g.botSteady():action.steady
  const fixed=steps!==undefined
  const d=retry?g.roll(true):fixed?g.steady(steps):picking?(action.flip?flippedRoll(p):r.choice):bot?g.botMove():g.roll()
  if(d===null)return false
  if((!picking||retry)&&!fixed&&(p.character===3||p.retryChoice)&&!action.auto){
   r.choice=d
   r.playback.start(g.showRollSteps(d))
  }else{
   const display=!picking||retry?{fixed}:d!==r.choice?{fixed:true}:null
   r.choice=null
   r.playback.start(g.playSteps(d,display))
  }
 }
 if(action.type!=='item')r.itemBatch=null
 r.remaining=action.type==='roll'?10000:remaining
 sendStep(r)
 return true
}
function sendStep(r,start=performance.now(),frame=r.frames.shift()){
 r.seq++
 r.busy=true
 r.frame={...frame,startsAt:start}
 const landing=r.playback.hopping.length?r.deadline:0
 if(frame.kind==='hop'){
  r.playback.hopping=frame.ids
  if(frame.gravity===undefined){
   const id=frame.ids[0],x=r.game.players.find(p=>p.id===id).x
   if(frame.link||Math.abs(x-frame.from)===1){r.moveSeq=r.seq;r.mover=id}
  }else r.mover=null
 }else if(frame.kind==='land'||frame.kind==='finish')r.mover=null
 r.deadline=Math.max(landing,start+stepDuration(frame))
 schedule(r)
 broadcast(r,state(r))
}
function settle(r){
 r.itemBatch=null
 const start=r.deadline
 if(r.frame.kind==='skill'){
  return sendStep(r,start,{...r.frame,kind:'explain',description:r.frame.msg,msg:''})
 }
 if(r.playback.resume())return sendStep(r,start)
 r.busy=false
 r.frame=null
 const g=r.game
 if(g.over){
  r.series.record(g)
  if(!r.series.complete)r.nextRoundAt=performance.now()+limits.round
  r.deadline=0
  broadcast(r,state(r))
  return
 }
 if(g.current.place){g.advance();r.choice=null;r.remaining=10000}
 publishTurn(r,r.remaining)
}
function leave(ws,explicit){
 const {room:r,member:m}=ws
 if(!r||m.ws!==ws)return
 markAway(m)
 m.ws=null
 if(explicit){
  if(!r.game)r.members=r.members.filter(v=>v!==m)
  else{
   m.token=null;m.bot=true;m.retired=true;m.auto=false
   updateControl(r,m)
  }
 }
 if(!r.members.some(q=>q.ws)){
  r.emptySince=Date.now()
  if(r.game){
   clearTimeout(r.timer)
   r.pausedAt=performance.now()
  }
 }
 changed(r)
}
function kick(r,m){
 const socket=m.ws
 if(!r.game){
  r.members=r.members.filter(v=>v!==m)
  m.token=null;m.ws=null
 }else{
  // A mid-race removal is a handoff, not a revoked seat.
  markAway(m)
  m.ws=null;m.auto=true
  updateControl(r,m)
 }
 changed(r)
 socket?.close(r.game?4003:4004,r.game?'Bot took over':'Removed from lobby')
}
function taken(ws,r,character,except){
 if(!r.members.some(m=>m!==except&&m.character===character))return false
 send(ws,{type:'error',reason:'taken',taken:r.members.map(m=>m.character),message:racers[character][0]+(characterGrid?' is taken. Choose another character.':' is taken. Choose another racer.')})
 return true
}
function enter(ws,a){
 if(ws.ios&&minimumBuild&&(!Number.isSafeInteger(a.iosBuild)||a.iosBuild<minimumBuild)){
  send(ws,{type:'updateRequired',storeId})
  return ws.close(4006,'Update required')
 }
 if(a.protocol!==client.protocol)return error(ws,ws.ios?'Update Mad Dash to play online. Solo is still available.':'Refresh this page to play the latest version.')
 if(shutdownAt&&a.type!=='resume')return ws.close(4010,'Server unavailable')
 const name=escapeName(a.name)
 if(a.type!=='resume'&&(!name||Array.from(a.name.trim()).length>24||!playable.includes(a.character)))return error(ws,(characterGrid?'Enter your nickname and choose a character.':'Enter your nickname and choose a racer.'))
 let r=rooms.get(a.code)
 if((a.limitCatchUp===true)!==(r?.limitCatchUp??limitCatchUp)||(a.dryTracks===true)!==(r?.dryTracks??dryTracks)||(a.wildRacers===true)!==(r?.wildRacers??wildRacers)||(a.simpleSlow===true)!==(r?.simpleSlow??simpleSlow))return error(ws,'Refresh Mad Dash to use the same race rules as this room.')
 if(a.type==='create'){
  if(rooms.size>=500)return error(ws,'Room limit reached. Try again later.')
  const format=singleOnly?'single':['laps','gauntlet'].includes(a.format)?a.format:a.laps===true?'laps':'single'
  r={code:newCode(),members:[],seq:0,format,wildRacers,simpleSlow,dryTracks,limitCatchUp,
   get limit(){return this.format==='gauntlet'?ROUNDS:1},board:cleanBoard(a.board,format==='laps'),items:itemRules(a.items)}
  rooms.set(r.code,r)
 }
 if(shutdownAt&&!r?.game)return ws.close(4010,'Server unavailable')
 if(!r&&a.type==='resume')return send(ws,{type:'error',reason:'roomGone',message:'This room has closed. Start a new room to play again.'})
 if(!r)return error(ws,'Room not found. Check the four letters or ask for a fresh link.')
 const profile=identity(a.key)
 let m
 if(a.type==='resume'){
  m=r.members.find(q=>q.token&&q.token===a.token)
  if(!m)return error(ws,'Your seat expired. Join again to take a new seat.')
 }else{
  m=r.members.find(q=>q.playerId===profile.playerId&&q.token)
  if(!m){
   if(r.game)return error(ws,'This race has started. Ask for the next room.')
   if(r.members.length>=maxPlayers)return error(ws,'This room is full.')
   if(taken(ws,r,a.character))return
   m={...profile,name,character:a.character,id:freeSeat(r),token:randomBytes(24).toString('hex'),lastRequest:0}
   r.members.push(m)
  }
 }
 const features=client.features.filter(name=>Array.isArray(a.features)&&a.features.includes(name))
 if(r.game&&(r.game.pouchPool??r.game.itemPool).some(name=>client.features.includes(name)&&!features.includes(name)))return error(ws,'Update Mad Dash to rejoin this race.')
 m.features=features
 m.characterGrid=a.characterGrid===true
 if(m.ws)m.ws.close(4001,'Seat opened elsewhere')
 const takeover=m.auto
 markHere(m)
 m.ws=ws;ws.room=r;ws.member=m
 delete r.emptySince
 elect(r)
 send(ws,{type:'seat',lanHost,code:r.code,id:m.id,token:m.token,key:m.key,playerId:m.playerId,lastRequest:m.lastRequest})
 if(shutdownAt)disableRematch(ws)
 if(r.game){
  if(r.pausedAt!==undefined){
   const pause=performance.now()-r.pausedAt
   if(r.deadline)r.deadline+=pause
   if(r.busy)r.frame.startsAt+=pause
   if(r.nextRoundAt)r.nextRoundAt+=pause
   delete r.pausedAt
   schedule(r)
  }
  if(takeover)updateControl(r,m)
  send(ws,state(r))
 }
 changed(r)
}
function hostAction(ws,r,a){
 if(a.type==='settings'){
  if(!singleOnly){
   if(['single','gauntlet','laps'].includes(a.format))r.format=a.format
   else if(typeof a.laps==='boolean')r.format=a.laps?'laps':'single'
  }
  r.board=cleanBoard(a.board===undefined?r.board:a.board,r.format==='laps')
  if(a.items!==undefined)r.items=itemRules(a.items)
 }else if(a.type==='addBot'){
  const id=freeSeat(r)
  if(id===undefined)return error(ws,'This room is full.')
  const name=seatIds.map(n=>'Bot '+(n+1)).find(name=>!r.members.some(m=>m.name===name))
  const free=playable.filter(i=>!r.members.some(m=>m.character===i))
  r.members.push({id,name,character:free[randomInt(free.length)],bot:true})
 }else if(a.type==='botCharacter'&&supportsBotSelection(r)){
  const bot=r.members.find(q=>q.bot&&q.id===a.id)
  if(!bot||!playable.includes(a.character))return error(ws,'Choose an available character.')
  if(taken(ws,r,a.character,bot))return
  bot.character=a.character
 }else if(a.type==='removeBot'){
  r.members=r.members.filter(q=>!q.bot||q.id!==a.id)
 }else if(a.type==='start'){
  // Keep reserved seats if someone briefly drops just as the host starts.
  if(r.members.length<2)return error(ws,'Wait for another player.')
  return begin(r)
 }else return
 lobby(r)
}
function handle(ws,a){
 if(closing||!a||typeof a.type!=='string')return
 const {room:r,member:m}=ws
 if(!r){
  if(['create','join','resume'].includes(a.type))enter(ws,a)
  return
 }
 if(m.ws!==ws)return
 if(a.type==='clock'&&Number.isFinite(a.sent))return send(ws,{type:'clock',sent:a.sent,serverTime:performance.now()})
 if(a.type==='away'){markAway(m);changed(r);return}
 if(a.type==='sync'){
  const takeover=m.auto,wasAway=m.away
  markHere(m)
  if(takeover)updateControl(r,m)
  if(wasAway)changed(r)
  else if(!r.game)lobby(r)
  if(r.game)send(ws,state(r))
  return
 }
 if(a.type==='leave'){leave(ws,true);ws.close();return}
 // WebSockets preserve order. Keep the high-water mark on the seat across reconnects.
 if(!Number.isSafeInteger(a.requestId)||a.requestId<=m.lastRequest)return
 m.lastRequest=a.requestId
 if(!active(m)||shutdownAt&&(!r.game||a.type==='rematch'))return
 if(a.type==='kick'&&r.host===m.id){
  const target=r.members.find(q=>q.id===a.id&&q!==m&&!q.bot)
  if(target)kick(r,target)
  return
 }
 if(a.type==='profile'){
  if(!escapeName(a.name)||Array.from(a.name.trim()).length>24)return error(ws,'Choose a name of 1–24 characters.')
  if(!r.game&&a.character!==undefined&&!playable.includes(a.character))return error(ws,(characterGrid?'Choose an available character.':'Choose an available racer.'))
  if(!r.game&&taken(ws,r,a.character,m))return
  m.name=escapeName(a.name)
  if(!r.game&&a.character!==undefined)m.character=a.character
  if(r.game){
   for(const list of [r.order,r.game.players,r.frame?.players,...r.series.rounds.map(round=>round.rows)]){
    const player=list?.find(p=>p.id===m.id)
    if(player)player.name=m.name
   }
  }
  changed(r)
  return
 }
 if(!r.game)return r.host===m.id?hostAction(ws,r,a):undefined
 if(r.deadline&&performance.now()>=r.deadline)advanceDue(r)
 if(a.roundId!==r.roundId)return
 // A burst of item reveals advances seq without advancing the underlying move.
 // Accept that whole burst plus the usual one-step network grace.
 const recentItem=a.type==='item'&&Number.isSafeInteger(a.seq)&&a.seq<=r.seq&&
  a.seq>=r.roundId&&(a.seq>=(r.itemBatch?.seq??r.seq)-1||
   // A tap can cross several hops. Only extend grace for the same move.
   positionalItem(a.item)&&a.seq>=r.moveSeq&&r.mover===m.id)
 if(a.seq!==r.seq&&!recentItem){
  if(a.type==='item')send(ws,{type:'itemRejected'})
  return
 }
 if(r.game.over&&!r.busy){
  if(r.host!==m.id)return
  if(a.type==='nextRound'&&r.nextRoundAt&&!r.series.complete)begin(r)
  else if(a.type==='rematch'&&r.series.complete)rematch(r)
  return
 }
 if(r.game.over)return
 const p=r.game.current
 if(a.type==='debug'&&ws.debug&&m.id===r.host){
  if(!resolve(r,a))error(ws,(characterGrid?'Debug action unavailable. Check the character and try again.':'Debug action unavailable. Check the racer and try again.'))
 }else if(a.type==='item'&&a.index===0&&typeof a.item==='string'){
  const q=r.game.players.find(p=>p.id===m.id)
  const index=q.itemIds?.indexOf(a.itemId)??-1
  if(index<0||q.place||q.pendingItem||q.bag[index]!==a.item)return send(ws,{type:'itemRejected'})
  if(positionalItem(a.item)&&a.origin!==(q.moveTo??q.x))return send(ws,{type:'itemRejected',reason:'moved'})
  if(r.playback.queueOnLanding(r.game,q,index))return send(ws,{type:'itemQueued',itemId:a.itemId})
  const action={type:'item',index,id:m.id,item:a.item}
  if(!resolve(r,action))send(ws,{type:'itemRejected'})
 }else if(a.type==='roll'&&!r.busy&&m.id===p.id){
  if(!resolve(r,{type:'roll',flip:a.flip===true,retry:a.retry===true,steady:a.steady}))send(ws,state(r))
 }
}
sockets.on('connection',(ws,req)=>{
 ws.ios=req.headers.origin===iosOrigin
 ws.debug=new URLSearchParams(req.url.split('?')[1]||'').has('debug')
 ws.alive=true
 ws.on('pong',()=>ws.alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>leave(ws,false))
 const watch=/^\/picks\/([BCDFGHJKLMNPQRSTVWXYZ]{4})$/.exec(req.url)
 if(watch){
  ws.watchCode=watch[1]
  sendPicks(ws,rooms.get(ws.watchCode))
  return
 }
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
 if(closing)return
 const now=Date.now()
 if(shutdownAt&&![...rooms.values()].some(r=>r.game&&!r.series.complete&&
  (r.emptySince===undefined||now-r.emptySince<limits.bot&&r.members.some(m=>m.token))))return finishShutdown()
 for(const r of rooms.values()){
  if(r.emptySince!==undefined){
   if(now-r.emptySince>=limits.empty){
    rooms.delete(r.code)
    for(const ws of sockets.clients)if(ws.watchCode===r.code)sendPicks(ws)
   }
   continue
  }
  let dirty=elect(r,now)
  if(!r.game){
   const n=r.members.length
   r.members=r.members.filter(m=>m.bot||m.ws||now-m.gone<limits.lobby)
   if(n!==r.members.length)dirty=true
  }else{
   for(const m of r.members){
    if(!m.bot&&!m.auto&&!active(m)&&now-m.gone>=limits.bot){
     m.auto=true;dirty=true;updateControl(r,m)
    }
   }
   if(!r.busy&&r.game.over&&!r.series.complete&&performance.now()>=r.nextRoundAt)begin(r)
  }
  if(dirty)changed(r)
 }
},100).unref()
server.listen(Number(process.env.PORT||4173),process.env.HOST,()=>process.send?.(server.address().port))
