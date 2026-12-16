let online=null,picked=0,modeId=0,nickname=''
try{nickname=localStorage.getItem('nickname')||''}catch{}
const inviteCode=()=>location.pathname.match(/^\/r\/([a-z]{4})\/?$/i)?.[1].toUpperCase()
function changeBots(delta){
 soloBots=Math.min(racers.length-1,Math.max(1,soloBots+delta))
 $('botCount').textContent=soloBots===1?'1 bot':soloBots+' bots'
 $('removeBot').disabled=soloBots===1
 $('addBot').disabled=soloBots===racers.length-1
}
function mode(id){
 modeId=id
 document.querySelectorAll('.modes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 $('code').parentElement.hidden=id!==2
 $('soloBotsRow').hidden=id!==0
 changeBots(0)
 $('launch').textContent=['Start race →','Create room →','Join room →'][id]
 $('problem').textContent=''
}
function configurePicker(){
 $('modes').innerHTML=location.protocol==='file:'?'<a href="http://localhost:4173/">Open multiplayer</a>':['Solo','Create room','Join room'].map((label,i)=>`<button onclick="mode(${i})">${label}</button>`).join('')
 $('nick').value=nickname
 $('code').value=inviteCode()||''
 $('code').oninput=e=>{
  const raw=e.target.value.toUpperCase()
  e.target.value=raw.match(/\/R\/([A-Z]{4})/)?.[1]||raw.replace(/[^A-Z]/g,'').slice(0,4)
 }
 for(const input of [$('nick'),$('code')])input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('launch').click()}
 mode(inviteCode()?2:0)
 choose(who)
 $('launch').onclick=()=>{
  const name=$('nick').value.trim(),code=$('code').value
  if(modeId&&!name){$('problem').textContent='Enter a nickname.';$('nick').focus();return}
  if(Array.from(name).length>24){$('problem').textContent='Choose a name up to 24 characters.';return}
  if(modeId===2&&!/^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/.test(code)){
   $('problem').textContent='Enter four consonants, like BCDF.';$('code').focus();return
  }
  nickname=name
  try{localStorage.setItem('nickname',name)}catch{}
  who=picked
  if(!modeId){
   if(inviteCode())history.replaceState(null,'','/')
   return start()
  }
  connect({type:modeId===1?'create':'join',code,name,character:who})
 }
}
function openInvite(){
 start();setup(true)
 const code=inviteCode()
 let token
 try{token=sessionStorage.getItem(code)}catch{}
 if(token)connect({type:'resume',code,token})
}
function transmit(data){
 if(online?.socket.readyState===1)online.socket.send(JSON.stringify({seq:online.seq,...data}))
}
function confirmLeave(){
 if(!online.token||confirm('Leave this room? You’ll give up your seat.')){
  transmit({type:'leave'})
  try{sessionStorage.removeItem(online.code)}catch{}
  online.socket.close()
  online=null
  location.replace('/')
 }
}
function connect(request){
 const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
 const room=online??={busy:true}
 room.socket=socket
 if($('launch')){
  $('problem').textContent=request.type==='resume'?'Reconnecting…':'Connecting…'
  $('modal').querySelectorAll('input,button,select').forEach(b=>b.disabled=true)
 }
 const timeout=setTimeout(()=>{if(!room.connected)socket.close()},7000)
 socket.onopen=()=>transmit(request)
 function fail(message,expired=false){
  online=null
  socket.close()
  if(expired)try{sessionStorage.removeItem(request.code)}catch{}
  if(!$('launch'))return location.replace('/')
  $('modal').querySelectorAll('input,button,select').forEach(b=>b.disabled=false)
  $('problem').textContent=message
 }
 socket.onclose=e=>{
  clearTimeout(timeout)
  if(online?.socket!==socket)return
  if(e.code===4001)return fail('Your seat is open in another tab.')
  if(!room.token)return fail('Could not connect. Reload to retry.')
  room.connected=false
  $('connection').textContent='Reconnecting…'
  if($('lobbyStatus'))$('lobbyStatus').textContent='Reconnecting…'
  if($('startRoom'))$('startRoom').disabled=true
  if(started&&!frame)draw()
  setTimeout(()=>{if(online===room)connect({type:'resume',code:room.code,token:room.token})},1200)
 }
 socket.onmessage=e=>{
  if(online?.socket!==socket)return
  const data=JSON.parse(e.data)
  switch(data.type){
  case 'error':
   if(!room.connected)return fail(data.message,request.type==='resume')
   if($('lobbyStatus'))$('lobbyStatus').textContent=data.message
   else $('connection').textContent=data.message
   break
  case 'seat':
   clearTimeout(timeout)
   Object.assign(room,data,{connected:true})
   try{sessionStorage.setItem(room.code,room.token)}catch{}
   history.replaceState(null,'','/r/'+room.code)
   $('connection').textContent=''
   document.querySelector('.restart').textContent='Leave room'
   started=false
   break
  case 'lobby':showLobby(data);break
  case 'state':receiveState(data);break
  case 'itemRejected':draw();break
  case 'turn':
   if(data.seq===room.seq){
    frame=null;events=[];$('splash').replaceChildren()
    setOnlineGame(data)
    unlockTurn(data)
   }
   break
  }
 }
}
function showLobby({members,host,rounds}){
 const mine=host===online.id,enough=members.filter(m=>m.bot||m.online).length>=2
 function seatAction(m){
  if(m.bot&&mine)return `<button class=plain aria-label="Remove ${m.name}" onclick="transmit({type:'removeBot',id:${m.id}})">Remove</button>`
  return `<small>${m.bot?'Bot':!m.online?'Offline':m.id===host?'Host':''}</small>`
 }
 popup(`<div class=brand><i></i>Tumble Track</div>
 <small>Room code</small><h2>${online.code}</h2>
 <div class=invite><input readonly aria-label="Invite link" id=invite onclick="this.select()"><button onclick="copyInvite(this)">Copy link</button></div>
 <div class=seats>${members.map(m=>`<div>${face(m)}<b>${m.name}${m.id===online.id?' · You':''}<small>${racers[m.character][0]}</small></b>${seatAction(m)}</div>`).join('')}</div>
 ${mine&&members.length<6?`<button id=addRoomBot onclick="transmit({type:'addBot'})">+ Add bot</button>`:''}
 <small id=lobbyStatus>${members.length}/6 racers · ${rounds} rounds${mine?'':' · Waiting for host'}</small>
 ${mine?'<button class=primary id=startRoom '+(enough?'':'disabled')+'>Start race →</button>':''}
 <button class=plain onclick="confirmLeave()">Leave room</button>`)
 $('modal').className='lobby'
 if(mine)$('startRoom').onclick=()=>transmit({type:'start'})
 const link=new URL(location.href)
 if(['localhost','127.0.0.1','[::1]'].includes(link.hostname))link.hostname=online.lanHost
 $('invite').value=link.href
}
async function copyInvite(button){
 const input=$('invite')
 try{await navigator.clipboard.writeText(input.value);button.textContent='Copied!'}
 catch{input.select();button.textContent=document.execCommand('copy')?'Copied!':'Select & copy'}
}
function setOnlineGame(s){
 game=Object.assign(Object.create(Race.prototype),s.game)
 me=player(online.id);who=me.character
 choice=game.current===me?s.choice:null
}
function receiveState(s){
 const first=online.seq===undefined||s.rounds.length!==series.rounds.length||!s.game.moves&&game.over
 if(first||$('modal').classList.contains('lobby')||$('launch')){
  clearItems();clearResults();closeDialog();$('modal').replaceChildren()
  $('confetti').replaceChildren();demo=false;scoreDemo=false
 }
 online.host=s.host;online.seq=s.seq;online.busy=s.busy
 setOnlineGame(s)
 series=new Series(game.players.map(p=>p.id),s.limit)
 series.rounds=s.rounds
 events=s.events;frame=null;started=true
 $('splash').replaceChildren()
 if(events.length&&!document.hidden)return nextFrame()
 events=[]
 if(s.busy){clearItems();announce('');draw();return playbackDone()}
 if(game.over){
  started=false
  if(document.body.classList.contains('results'))return
  draw();showWinner(game.standings()[0])
  clearTimeout(scoreTimer)
  scoreTimer=setTimeout(()=>{if(!$('modal').open)tally()},3000)
 }else unlockTurn(s)
}
function playbackDone(){
 if(!online.busy)return
 transmit({type:'ack'})
}
function unlockTurn(s){
 clearItems()
 online.busy=false;online.until=performance.now()+s.remaining
 left=s.remaining/1000
 announce(choice===null?'':resultHTML(me.id,choice,false))
 draw()
}
function onlineRoll(three){
 if(!online.connected||online.busy||game.current!==me)return
 online.busy=true
 transmit({type:'roll',three})
 draw()
}
function onlineItem(i,button){
 const item=(frame?.players.find(p=>p.id===me.id)||me).bag[i]
 if(!online.connected||!item||button.disabled)return
 button.disabled=true;$('controls').dataset.view=''
 transmit({type:'item',index:i,item})
}
document.addEventListener('visibilitychange',()=>{
 if(!online?.connected||!started)return
 if(document.hidden&&frame){
  events=[];frame=null;$('splash').replaceChildren()
  playbackDone()
 }else if(!document.hidden)transmit({type:'sync'})
})
