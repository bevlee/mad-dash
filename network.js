// The bundled iOS page has a local custom origin. Web and LAN games stay same-host.
const bundledIOS=location.protocol==='capacitor:'
const clientProtocol=/* CLIENT_PROTOCOL */null
const raceHost=location.hostname==='dev.maddash.bevsoft.com'?'dev.race.bevsoft.com':'race.bevsoft.com'
const socketOrigin=bundledIOS?'wss://'+raceHost:(location.protocol==='https:'?'wss://':'ws://')+location.host
const inviteOrigin=bundledIOS?'https://'+raceHost:location.origin
// Capacitor injects these native plugins into the bundled page before its scripts run.
const nativePlugins=bundledIOS?window.Capacitor?.Plugins:null
const iosBuild=nativePlugins?.App?.getInfo().then(info=>Number(info.build)).catch(()=>0)
// Device capabilities affect local controls only, never the room rules.
const capabilities={
 platform:bundledIOS?'iOS':location.protocol==='file:'?'Offline web':'Web',
 haptics:typeof nativePlugins?.Haptics?.impact==='function',
 share:typeof nativePlugins?.Share?.share==='function'||typeof navigator.share==='function'
}
function tapFeedback(){
 if(capabilities.haptics&&stored('haptics')!=='off')nativePlugins.Haptics.impact({style:'LIGHT'}).catch(()=>{})
}
async function shareRoom(button){
 const link=$('invite').value
 try{
  const invite={title:'Mad Dash',text:'Join my Mad Dash race · '+online.code,url:link}
  if(nativePlugins?.Share?.share)await nativePlugins.Share.share(invite)
  else await navigator.share(invite)
 }catch(error){
  if(error.name!=='AbortError'&&!/cancel/i.test(error.message))button.textContent='Share failed · use copy'
 }
}
const debugQuery=debugMode?'?debug':''
let online=null,picked=playable[0],modeId=0,nickname=''
try{nickname=localStorage.getItem('nickname')||''}catch{}
const inviteCode=()=>location.pathname.match(/^\/r\/([a-z]{4})\/?$/i)?.[1].toUpperCase()
// Solo opponents keep their character until the player changes it.
const soloCharacters=[playable[1]]
function soloMembers(){
 return [{character:picked,name:'You'},...soloCharacters.map((character,id)=>({id,character,name:'Bot '+(id+1),bot:true}))]
}
function characterCard(id,action){
 return `<button type=button class=pick ${lockOccupied?'aria-description="'+skillSummary(id)+'"':''} style="--tone:${racers[id][1]}" data-character="${id}" onclick="${action}">${face({id})}<b>${racers[id][0]}</b><small>${abilities[id]}</small></button>`
}
function ownerBadge(button,label,kind){
 button.querySelector('.ownerBadge')?.remove()
 if(!label)return
 const badge=document.createElement('span')
 badge.className='ownerBadge '+kind
 badge.textContent=label
 button.append(badge)
}
function botCountLabel(count){
 if(featureEnabled('bot-count-badge'))return `Bots <span class=botCountBadge>${count}</span>`
 return 'Bots · '+count+(simpleActions?'':' ›')
}
const lockOccupied=characterGrid&&featureEnabled('lock-occupied-characters')
if(lockOccupied)document.documentElement.classList.add('lockOccupied')
function refreshOwners(){
 if(!characterGrid||!$('botCountButton'))return
 const solo=modeId===0
 $('botCountButton').hidden=!solo
 $('botCountButton').innerHTML=botCountLabel(soloCharacters.length)
 const members=solo?soloMembers():[{character:picked,name:'You'}]
 for(const button of $('modal').querySelectorAll('.picks .pick')){
  const id=+button.dataset.character,m=members.find(q=>q.character===id)
  ownerBadge(button,m?.name,m?.bot?'bot':'mine')
  if(lockOccupied&&solo)button.disabled=!!m?.bot
  const status=lockOccupied&&m?.bot?m.name:button.disabled?'Taken':m?.bot?m.name+' · Change character':m?.name
  button.setAttribute('aria-label',[racers[id][0],abilities[id],status].filter(Boolean).join(' · '))
 }
}
function selectCharacter(id){
 const bot=soloCharacters.indexOf(id)
 if(characterGrid&&modeId===0&&bot!==-1){
  if(!lockOccupied)openBots(bot)
  return
 }
 choose(id)
 tapFeedback()
 playEffect('select',.2)
}
function lobbyCharacters(members,mine){
 const bots=members.filter(m=>m.bot)
 const header=`<div class=characterHeading><h2>Pick your character</h2>${mine?`<button class=botCountButton onclick="openBots()">${botCountLabel(bots.length)}</button>`:''}</div>`
 return header+'<div class="seats picks lobbyCharacters">'+playable.map(id=>characterCard(id,`pickLobbyCharacter(${id})`)).join('')+'</div>'
}
function markLobbyCharacters(){
 for(const button of $('modal').querySelectorAll('.lobbyCharacters .pick')){
  const m=online.members.find(q=>q.character===+button.dataset.character)
  const self=m?.id===online.id
  button.setAttribute('aria-pressed',self)
  if(!m)continue
  // The server escapes names for HTML. Decode into text before displaying a badge.
  const name=document.createElement('span')
  name.innerHTML=m.name
  const label=self?'You':name.textContent
  ownerBadge(button,label,self?'mine':m.bot?'bot':'player')
  const status=m.bot?'Bot':!m.online?'Away':m.id===online.host?'Host':''
  if(status&&!m.bot)button.querySelector('.ownerBadge').textContent=label+' · '+status
  button.title=[label,status,racers[m.character][0]].filter(Boolean).join(' · ')
  button.disabled=!self&&(lockOccupied||online.host!==online.id)
 }
}
function pickLobbyCharacter(id){
 if(!online?.characterGrid||online.roundId!==undefined)return
 const m=online.members.find(q=>q.character===id)
 if(m&&m.id!==online.id){
  if(lockOccupied||online.host!==online.id)return
  return m.bot?openBots(m.id):removePlayer(m.id)
 }
 editProfile()
 $('repick').value=id
}
const returnToParent=featureEnabled('return-to-parent')
function finishBotEditor(){
 const panel=$('profile')
 if(panel.querySelector('.botEditor[data-from-list]'))openBots()
 else panel.close()
}
const keepBotList=featureEnabled('keep-bot-list')
function openBots(botId,fromList=false){
 if(!characterGrid||(online?(!online.characterGrid||online.host!==online.id||online.roundId!==undefined):modeId!==0))return
 const members=online?online.members:soloMembers()
 const bots=members.filter(m=>m.bot)
 const current=bots.find(m=>m.id===botId)
 const panel=$('profile')
 const rows=current?'':bots.map(m=>`<button class=botRow onclick="openBots(${m.id},true)">${face({id:m.character})}<b>${m.name}<small>${racers[m.character][0]}</small></b>›</button>`).join('')
 function updateList(list){
  const added=bots.length>list.childElementCount
  list.innerHTML=rows
  panel.querySelector('.primary').disabled=members.length>=maxPlayers
  if(added)list.scrollTop=list.scrollHeight
 }
 const list=panel.querySelector('.botList')
 if(!current&&panel.open&&list)return updateList(list)
 panel.innerHTML=`<div class=botEditor ${current&&fromList&&returnToParent?'data-from-list':''}><div class=bar><h2>${current?'Choose for '+current.name:'Bots'}</h2><button class=plain onclick="finishBotEditor()">Done</button></div>
 ${current?'<div class="picks botChoices">'+playable.map(id=>characterCard(id,`setBotCharacter(${current.id},${id})`)).join('')+'</div>':
 keepBotList?'<div class=botList></div>':rows}
 ${current?`<button class="plain removeOpponent" onclick="removeOpponent(${current.id})" ${!online&&bots.length===1?'disabled':''}>Remove ${current.name}</button>`:
 `<button class=primary onclick="addOpponent()" ${members.length>=maxPlayers?'disabled':''}>+ Add bot</button>`}
 </div>`
 if(current){
  panel.querySelector('.botEditor').dataset.bot=current.id
  for(const button of panel.querySelectorAll('.pick')){
   const m=members.find(q=>q.character===+button.dataset.character)
   button.disabled=!!m&&m!==current
   button.setAttribute('aria-pressed',m===current)
   if(m)ownerBadge(button,m===current?'Current':m.bot?m.name:'Taken',m===current?'mine':'bot')
  }
 }
 panel.setAttribute('aria-label',current?'Choose a character for '+current.name:'Bots')
 panel.oncancel=panel.querySelector('.botEditor[data-from-list]')?e=>{
  e.preventDefault()
  finishBotEditor()
 }:null
 panel.onclose=()=>panel.removeAttribute('aria-label')
 if(!panel.open)panel.showModal()
 if(keepBotList&&!current)updateList(panel.querySelector('.botList'))
 panel.scrollTop=0
 panel.querySelector('.plain').focus({preventScroll:true})
}
function changeOpponent(action,id,character){
 if(!characterGrid)return
 if(online){
  if(!online.characterGrid||online.host!==online.id||online.roundId!==undefined)return
  if(!online.connected||!transmit({type:action,id,character})){
   $('lobbyStatus').textContent='Reconnecting…'
  }
 }else{
  if(modeId!==0)return
  if(action==='addBot'&&soloCharacters.length<maxPlayers-1){
   const free=playable.filter(i=>i!==picked&&!soloCharacters.includes(i))
   soloCharacters.push(free[Math.floor(Math.random()*free.length)])
  }else if(action==='removeBot'&&soloCharacters.length>1)soloCharacters.splice(id,1)
  else if(action==='botCharacter'&&soloCharacters[id]!==undefined&&playable.includes(character)&&character!==picked&&!soloCharacters.includes(character))soloCharacters[id]=character
  soloBots=soloCharacters.length
  refreshOwners()
  updateOptions()
 }
 if(keepBotList&&action==='addBot'){
  // Online lists refresh when the host receives the updated lobby.
  if(!online)openBots()
  return
 }
 finishBotEditor()
}
function addOpponent(){changeOpponent('addBot')}
function removeOpponent(id){changeOpponent('removeBot',id)}
function setBotCharacter(id,character){changeOpponent('botCharacter',id,character)}
function changeBots(delta){
 soloBots=Math.min(maxPlayers-1,Math.max(1,soloBots+delta))
 $('botCount').textContent=soloBots===1?'1 bot':soloBots+' bots'
 $('removeBot').disabled=soloBots===1
 $('addBot').disabled=soloBots===maxPlayers-1
 updateOptions()
}
const singleOnly=featureEnabled('single-race-only')
let selectedFormat='single'
const formatLabels={single:'Single Race',gauntlet:'Gauntlet · 3 races',laps:'Laps · 2 laps'}
function modePicker(format){
 if(singleOnly)return ''
 if(featureEnabled('race-mode-menu')){
  const choices=Object.entries(formatLabels).map(([key,label])=>
   `<button type=button value="${key}" aria-pressed="${format===key}" onclick="chooseFormat(this)"><span>${label}</span></button>`).join('')
  const help=featureEnabled('race-mode-help')?helpButton('Explain race modes','explainRaceModes'):''
  const title=`<div class=formatLabel><span id=formatTitle>Race mode</span>${help}</div>`
  if(featureEnabled('touch-race-mode')&&matchMedia('(pointer: coarse)').matches){
   return `<div class="raceFormat touchFormat">${title}
    <select aria-labelledby=formatTitle onchange="setRaceFormat(this.value);tapFeedback()">
    ${Object.entries(formatLabels).map(([key,label])=>`<option value="${key}" ${key===format?'selected':''}>${label}</option>`).join('')}
    </select></div>`
  }
  return `<div class=raceFormat>${title}
   <details class=formatMenu onkeydown="formatKeys(event,this)" ontoggle="positionFormats(this)">
    <summary aria-labelledby="formatTitle formatValue"><span id=formatValue>${formatLabels[format]}</span></summary>
    <div class=formatChoices role=group aria-labelledby=formatTitle>${choices}</div>
   </details></div>`
 }
 return `<label class=raceFormat>Race mode <select onchange="setRaceFormat(this.value)">${Object.entries(formatLabels).map(([key,label])=>`<option value=${key} ${format===key?'selected':''}>${label}</option>`).join('')}</select></label>`
}
function positionFormats(menu){
 if(!menu.open)return
 const bounds=menu.closest('dialog').getBoundingClientRect()
 const field=menu.getBoundingClientRect()
 const footer=menu.closest('dialog').querySelector('.launchBar')?.getBoundingClientRect()
 const below=(footer?.top??bounds.bottom)-field.bottom
 const above=field.top-bounds.top
 menu.classList.toggle('openAbove',below<menu.querySelector('.formatChoices').offsetHeight+10&&above>below)
}
function chooseFormat(button){
 const menu=button.closest('details')
 const format=button.value
 const changed=format!==(online?.format??selectedFormat)
 if(changed){
  setRaceFormat(format)
  if(!online){
   for(const option of menu.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option.value===selectedFormat))
   $('formatValue').textContent=formatLabels[selectedFormat]
  }
 }
 menu.open=false
 menu.querySelector('summary').focus({preventScroll:true})
 if(changed)tapFeedback()
}
function formatKeys(event,menu){
 if(event.key==='Escape'&&menu.open){
  event.preventDefault()
  menu.open=false
  menu.querySelector('summary').focus()
 }else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
  event.preventDefault()
  menu.open=true
  const buttons=[...menu.querySelectorAll('button')]
  const index=buttons.indexOf(event.target)
  const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:index<0?buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true'):
   (index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length
  buttons[next].focus()
 }
}
if(featureEnabled('race-mode-menu')){
 function dismissFormat(event){
  const menu=document.querySelector('dialog[open] .formatMenu[open]')
  if(menu&&!menu.contains(event.target))menu.open=false
 }
 document.addEventListener('pointerdown',dismissFormat,true)
 document.addEventListener('focusin',dismissFormat)
}
function setRaceFormat(format){
 if(singleOnly)return
 const current=online?.board||selectedBoard
 const board=presets(format==='laps')[boardName(current)]??current
 if(online)return transmit({type:'settings',format,board})
 selectedBoard=board
 selectedFormat=format
 if($('trackChoices'))syncGameSettings()
 else if($('boardOption'))boardOption($('boardOption'),selectedBoard)
 updateOptions()
}
const rememberItems=featureEnabled('remember-items')
let createItems=itemRules((rememberItems&&savedJSON('gameItems'))||{enabled:true})
function updateOptions(){
 const info=$('optionInfo')
 if(!info)return
 const rules=online?.items||createItems
 const count=modeId===0&&!online&&!characterGrid?soloBots+(soloBots===1?' bot · ':' bots · '):''
 const goal=$('pickerGoal')
 if(goal){
  goal.hidden=modeId===2?singleOnly||iconMenu:numberedFromOne&&selectedFormat==='single'
  goal.innerHTML=goal.hidden?'':modeId===2?'The host chooses the race mode.':selectedFormat==='laps'?lapGoal:selectedFormat==='gauntlet'?gauntletGoal:raceGoal
 }
 const format=topSettings&&!singleOnly?formatLabels[selectedFormat].split(' · ')[0]+' · ':''
 info.textContent=format+count+boardName(online?.board||selectedBoard)+' · Items '+(rules.enabled?'on':'off')
}
function renderItemOptions(container,rules){
 const count=rules.selected.length
 const summary=rules.enabled?(count===itemNames.length?'All '+itemNames.length:count+' of '+itemNames.length):'Off'
 container.innerHTML=`<div class=ruleLine>
  <label>Items <input class=switch type=checkbox role=switch ${rules.enabled?'checked':''}></label>
  <button type=button class=plain>Customise · ${summary} ›</button></div>`
 container.querySelector('input').onchange=e=>saveItems({enabled:e.target.checked,selected:count?rules.selected:itemNames})
 container.querySelector('button').onclick=()=>openItemSettings(rules)
}
function saveItems(rules){
 const clean=itemRules(rules)
 if(online){
  if(!online.connected){$('lobbyStatus').textContent='Reconnecting…';return}
  if(!transmit({type:'settings',items:clean}))return
 }else{
  createItems=clean
  updateOptions()
  if(!settingsPopup)renderItemOptions($('createRules'),clean)
 }
 if(rememberItems){
  createItems=clean
  remember('gameItems',JSON.stringify(clean))
 }
}
function itemChoices(rules){
 const effects={...itemEffects,Bubble:bubbleDescription(online?.board??selectedBoard),'Catch up':shortCatchUp?itemEffects['Catch up']:'+5 tiles for the bottom three','Honey':items.Honey,'Cleanse':'Only drawn while Slowed'}
 return `<div class=bar><small id=enabledCount aria-live=polite></small><button class=plain id=selectAll>Select all</button></div>
 <div class=itemOptions>${itemNames.map(name=>`<label>${itemIcon(name)}<span><b>${effectText(name)}</b><small>${effectText(effects[name])}</small></span><input type=checkbox role=switch class=switch value="${name}" ${rules.enabled&&rules.selected.includes(name)?'checked':''}></label>`).join('')}</div>`
}
function showItemList(open){
 $('trackPanel').hidden=open
 $('itemsPanel').hidden=!open
 $('backSettings').hidden=!open
 $('settingsTitle').textContent=open?'Choose items':'Game settings'
 $('itemSettings').scrollTop=0
 const target=open?$('backSettings'):$('enableItems').checked?$('chooseItems'):$('enableItems')
 target.focus({preventScroll:true})
}
function syncGameSettings(){
 const rules=online?.items??createItems
 const board=online?.board??selectedBoard
 if(!singleOnly&&online&&$('trackPanel').dataset.format!==online.format){
  $('trackPanel').dataset.format=online.format
  $('trackPanel').querySelector('.raceFormat').outerHTML=modePicker(online.format)
 }
 const active=boardName(board)
 if(active==='Custom')$('customChoice').track=board
 $('customChoice').hidden=!$('customChoice').track&&!savedJSON('customBoard')
 for(const input of $('trackChoices').querySelectorAll('input'))input.checked=input.value===active
 const bubble=$('itemsPanel').querySelector('input[value="Bubble"]')
 if(bubble)bubble.closest('label').querySelector('small').innerHTML=effectText(bubbleDescription(board))
 $('enableItems').checked=rules.enabled
 $('chooseItems').disabled=!rules.enabled
 const count=rules.selected.length
 const boxes=Object.values(board).includes('box')
 $('itemHint').textContent=!boxes?'Add a gift tile in Edit track to use items.':rules.enabled?'Pass or land on a gift tile to collect an item.':'Gift tiles act like regular tiles.'
 $('itemCount').textContent=rules.enabled?count+' of '+itemNames.length:''
 $('enabledCount').textContent=count+' of '+itemNames.length+' enabled'
 $('selectAll').disabled=count===itemNames.length
 for(const box of $('itemsPanel').querySelectorAll('input'))box.checked=rules.selected.includes(box.value)
 if(!rules.enabled&&!$('itemsPanel').hidden)showItemList(false)
}
function openGameSettings(){
 if(!settingsPopup||(online?online.host!==online.id||online.roundId!==undefined:modeId===2))return
 const panel=$('itemSettings'),rules=online?.items??createItems
 const ladder=`<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(10 34) rotate(-54)" stroke-linecap="round">${linkArt(true,34,6)}</g></svg>`
 const choice=(name,icon,copy)=>`<label ${name==='Custom'?'id=customChoice':''}>
  <span class=trackSymbol aria-hidden=true>${icon}</span><span><b>${name}</b><small>${copy}</small></span>
  <input type=radio name=trackChoice value="${name}"></label>`
 panel.innerHTML=`<div class="gameSettingsHead bar">
 <button class=plain id=backSettings aria-label="Back to Game settings" hidden>‹</button>
 <h2 id=settingsTitle>Game settings</h2><button class=primary id=doneSettings>Done</button></div>
 <div id=trackPanel data-format="${online?.format??selectedFormat}">
 ${!characterGrid&&!online&&modeId===0?botControls:''}
 ${online||topSettings?modePicker(online?.format??selectedFormat):''}
 <div class="bar trackHeading"><h3 id=trackHeading>Track</h3><button class=plain id=editTrack>Edit track${simpleActions?'':' <span aria-hidden=true>›</span>'}</button></div>
 <div id=trackChoices role=radiogroup aria-labelledby=trackHeading>
 ${choice('Classic','+2','Move ahead, slide back and dodge mud.')}
 ${choice('Snakes &amp; Ladders',ladder,'Climb ladders and slide down snakes.')}
 ${choice('Custom','✎','Play on your saved track.')}
 </div>
 <label class=itemToggle><span>Items<small id=itemHint></small></span><input class=switch id=enableItems type=checkbox role=switch aria-label="Enable items" aria-describedby=itemHint></label>
 <button id=chooseItems>Choose items <span id=itemCount></span>${simpleActions?'':'<span aria-hidden=true>›</span>'}</button></div>
 <div id=itemsPanel hidden>${itemChoices(rules)}</div>`
 if(!characterGrid&&!online&&modeId===0)changeBots(0)
 panel.onclose=()=>{if(!panel.open)panel.replaceChildren()}
 $('doneSettings').onclick=()=>{
  if(returnToParent&&!$('itemsPanel').hidden)showItemList(false)
  else panel.close()
 }
 $('backSettings').onclick=()=>showItemList(false)
 $('chooseItems').onclick=()=>showItemList(true)
 panel.oncancel=e=>{
  if(!$('itemsPanel').hidden){e.preventDefault();showItemList(false)}
 }
 $('editTrack').onclick=()=>openLevel(online?.board??selectedBoard,true)
 $('trackChoices').onchange=e=>{
  const laps=(online?.format??selectedFormat)==='laps'
  const name=e.target.value
  const board=name==='Custom'?($('customChoice').track??savedJSON('customBoard')):presets(laps)[name]
  if(!board||!saveTrack(cleanBoard(board,laps)))syncGameSettings()
 }
 function apply(enabled,selected){
  saveItems({enabled,selected})
  if(!online||!online.connected)syncGameSettings()
 }
 const selected=()=>[...$('itemsPanel').querySelectorAll('input:checked')].map(box=>box.value)
 $('enableItems').onchange=e=>{
  const names=selected()
  apply(e.target.checked,names.length?names:itemNames)
 }
 $('itemsPanel').onchange=()=>{
  const names=selected()
  apply(names.length>0,names)
 }
 $('selectAll').onclick=()=>apply(true,itemNames)
 syncGameSettings()
 panel.showModal()
 panel.scrollTop=0
}
function openItemSettings(rules){
 const panel=$('itemSettings')
 panel.innerHTML=`<div class=bar><h2 id=settingsTitle>Item settings</h2><button class=plain id=cancelRules>Cancel</button></div>
 <label class=masterRule>Enable items <input class=switch id=enableItems type=checkbox role=switch ${rules.enabled?'checked':''}></label>
 ${itemChoices(rules)}
 <button id=saveRules class=primary>Save settings</button>`
 let remembered=rules.selected
 const checks=[...panel.querySelectorAll('.itemOptions input')]
 const selected=()=>checks.filter(box=>box.checked).map(box=>box.value)
 function refresh(){
  const count=selected().length
  $('enabledCount').textContent=$('enableItems').checked?count+' of '+checks.length+' enabled':'Items off'
  $('selectAll').disabled=count===checks.length&&$('enableItems').checked
  panel.querySelector('.itemOptions').classList.toggle('inactive',!$('enableItems').checked)
 }
 function all(){checks.forEach(box=>box.checked=true);$('enableItems').checked=true;refresh()}
 $('enableItems').onchange=()=>{
  const enabled=$('enableItems').checked
  if(!enabled)remembered=selected()
  checks.forEach(box=>box.checked=enabled&&(!remembered.length||remembered.includes(box.value)))
  refresh()
 }
 checks.forEach(box=>box.onchange=()=>{
  remembered=selected()
  $('enableItems').checked=remembered.length>0
  refresh()
 })
 $('selectAll').onclick=all
 $('cancelRules').onclick=()=>panel.close()
 $('saveRules').onclick=()=>{
  panel.close()
  saveItems({enabled:$('enableItems').checked,selected:$('enableItems').checked?selected():remembered})
 }
 refresh()
 panel.showModal()
}
let pickSocket,pickRetry
function markTaken(ids){
 const buttons=$('modal').querySelectorAll('.pick')
 if(!buttons.length)return
 buttons.forEach((button,index)=>{
  const i=playable[index]
  button.disabled=ids.includes(i)
  button.title=button.disabled?'Taken':skillSummary(i)
  button.setAttribute('aria-label',racers[i][0]+(button.disabled?' · Taken':' · '+abilities[i]))
 })
 if(ids.includes(picked)){
  const previous=picked
  choose(playable.find(id=>!ids.includes(id)))
  $('pickNotice').dataset.taken=previous
  $('pickNotice').textContent=racers[previous][0]+' is taken. '+racers[picked][0]+' selected.'
 }else if(!ids.includes(Number($('pickNotice').dataset.taken)))$('pickNotice').textContent=''
 refreshOwners()
}
function stopPicks(){
 clearTimeout(pickRetry)
 const old=pickSocket
 pickSocket=null
 old?.close()
}
function refreshPicks(reset=false){
 stopPicks()
 if(online||!$('modal').open||!$('code'))return
 if(reset){markTaken([]);$('launch').disabled=false;$('problem').textContent=''}
 const code=$('code').value
 if(modeId!==2||!/^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/.test(code)||stored('seat-'+code))return
 const socket=pickSocket=new WebSocket(socketOrigin+'/picks/'+code)
 socket.onmessage=e=>{
  if(pickSocket!==socket||online)return
  const data=JSON.parse(e.data)
  if(data.type!=='picks')return
  markTaken(data.taken)
  $('launch').disabled=data.started
  if(data.started)$('problem').textContent='This race has started. Wait for the next lobby.'
  else if($('problem').textContent.startsWith('This race has started'))$('problem').textContent=''
 }
 socket.onclose=()=>{
  if(socket!==pickSocket)return
  pickSocket=null
  pickRetry=setTimeout(refreshPicks,1500)
 }
}
$('modal').addEventListener('close',()=>{if(!$('modal').open)stopPicks()})
function mode(id){
 modeId=id
 refreshPicks(true)
 if(characterGrid&&id===0&&soloCharacters.includes(picked)){
  choose(lockOccupied?playable.find(i=>!soloCharacters.includes(i)):picked)
 }
 document.querySelectorAll('.modes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 $('code').parentElement.hidden=id!==2
 $('optional').hidden=id!==0
 if(!topSettings&&!singleOnly)$('modal').querySelector('.raceFormat').hidden=id===2
 $('options').hidden=id===2
 if(settingsPopup)updateOptions()
 else{
  $('options').open=false
  $('soloBotsRow').hidden=id!==0
  $('boardOption').hidden=$('createRules').hidden=id===2
  if(id!==2)boardOption($('boardOption'),selectedBoard)
  if(id!==2)renderItemOptions($('createRules'),createItems)
  changeBots(0)
 }
 $('launch').textContent=['Start race','Create room','Join room'][id]+actionArrow
 $('problem').textContent=''
}
function stored(key){
 for(const storage of ['localStorage','sessionStorage']){
  try{const value=window[storage].getItem(key);if(value)return value}catch{}
 }
}
function remember(key,value){
 for(const storage of ['localStorage','sessionStorage']){
  try{if(value)window[storage].setItem(key,value);else window[storage].removeItem(key)}catch{}
 }
}
function forgetRoom(code){
 remember('seat-'+code,null)
 if(stored('lastRoom')===code)remember('lastRoom',null)
 try{sessionStorage.removeItem(code)}catch{}
}
function configurePicker(){
 const lastRoom=stored('lastRoom')
 if(!inviteCode()&&/^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/.test(lastRoom)&&stored('seat-'+lastRoom)){
  const href=`/r/${lastRoom}${debugQuery}`
  if(featureEnabled('rejoin-button')){
   $('modes').insertAdjacentHTML('beforebegin',`<a class="rejoinGame" href="${href}">Rejoin game <span>${lastRoom}</span></a>`)
  }else{
   $('modes').insertAdjacentHTML('afterend',`<a class=plain href="${href}">Rejoin ${lastRoom}${actionArrow}</a>`)
  }
 }
 $('modes').innerHTML=location.protocol==='file:'?'<a href="http://localhost:4173/">Open multiplayer</a>':['Solo','Create room','Join room'].map((label,i)=>`<button onclick="mode(${i})">${label}</button>`).join('')
 $('nick').value=nickname
 $('code').value=inviteCode()||''
 $('code').oninput=e=>{
  const raw=e.target.value.toUpperCase()
  e.target.value=raw.match(/\/R\/([A-Z]{4})/)?.[1]||raw.replace(/[^A-Z]/g,'').slice(0,4)
  refreshPicks(true)
 }
 for(const input of [$('nick'),$('code')])input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('launch').click()}
 mode(inviteCode()?2:0)
 choose(lockOccupied&&modeId===0&&soloCharacters.includes(who)?picked:who)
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
   if(inviteCode())history.replaceState(null,'','/'+debugQuery)
   start()
   if(!stored('quickTourSeen')){
    rules(true)
    remember('quickTourSeen','yes')
   }
   return
  }
  const token=modeId===2&&stored('seat-'+code)
  if(token)return connect({type:'resume',code,token})
  connect({type:modeId===1?'create':'join',code,name,character:who,format:modeId===1?selectedFormat:undefined,board:modeId===1?selectedBoard:undefined,items:modeId===1?createItems:undefined})
 }
}
function openInvite(){
 start();setup(true)
 const code=inviteCode()
 let token=stored('seat-'+code)
 if(!token)try{token=sessionStorage.getItem(code)}catch{}
 if(token)connect({type:'resume',code,token})
}
function transmit(data){
 if(online?.socket.readyState!==1)return false
 online.socket.send(JSON.stringify({seq:online.seq,roundId:online.roundId,requestId:++online.requestId,...data}))
 return true
}
// Compare monotonic clocks. Prefer recent samples with low round-trip delay.
function serverTime(){return performance.now()+online.offset}
function sampleClock(){
 if(online?.connected)transmit({type:'clock',sent:performance.now()})
}
function updateClock(room,data){
 const now=performance.now(),delay=now-data.sent
 room.samples.push({delay,offset:data.serverTime-(now+data.sent)/2})
 if(room.samples.length>5)room.samples.shift()
 room.offset=room.samples.reduce((a,b)=>a.delay<b.delay?a:b).offset
}
setInterval(()=>{
 if(!online?.connected||document.hidden)return
 if(performance.now()-online.lastSeen>15000)return reconnect()
 sampleClock()
},5000)
function reconnect(){
 if(!online?.token||online.finished||online.handoff)return
 const room=online
 clearTimeout(room.retry)
 room.connected=false
 $('connection').textContent='Reconnecting…'
 room.socket.close()
 connect({type:'resume',code:room.code,token:room.token})
}
function wake(){
 if(!online?.token||online.finished||online.handoff||document.hidden)return
 if(!online.connected||online.socket.readyState!==1||performance.now()-online.lastSeen>10000)return reconnect()
 online.samples=[]
 sampleClock();transmit({type:'sync'})
}
window.addEventListener('online',wake)
window.addEventListener('pageshow',e=>{if(e.persisted)wake()})
window.addEventListener('pagehide',()=>{if(online?.connected)transmit({type:'away'})})
function stopOutageNotice(room){
 clearTimeout(room.outage)
 room.outage=null
 $('offline').close()
}
let codeTimer
function showRoomTools(code=''){
 clearTimeout(codeTimer)
 $('copyCode').classList.remove('copied')
 $('roomTools').hidden=!code
 $('roomCode').textContent=code
 $('codeLabel').textContent='Room'
 $('copyCode').setAttribute('aria-label','Copy room code '+code)
 document.querySelector('.restart').hidden=!!code
}
async function copyRoomCode(){
 const code=$('roomCode').textContent
 if(!code)return
 let label='Copied'
 try{await navigator.clipboard.writeText(code)}
 catch{
  const selection=window.getSelection()
  selection.selectAllChildren($('roomCode'))
  label='Copy'
  try{if(document.execCommand('copy')){selection.removeAllRanges();label='Copied'}}catch{}
 }
 if(code!==$('roomCode').textContent)return
 $('codeLabel').textContent=label
 clearTimeout(codeTimer)
 $('copyCode').classList.toggle('copied',label==='Copied')
 codeTimer=setTimeout(()=>{
  $('codeLabel').textContent='Room'
  $('copyCode').classList.remove('copied')
 },1800)
}
function backToStart(){
 if(online){
  stopOutageNotice(online)
  clearTimeout(online.retry)
  online.socket.close()
  online=null
 }
 $('guide').close();$('levelEditor').close();$('itemSettings').close();$('profile').close()
 $('roundStatus').hidden=true
 history.replaceState(null,'','/'+debugQuery)
 $('connection').textContent=''
 showRoomTools()
 start();setup(true)
}
function showOutage(){
 const panel=$('offline')
 const unreachable=navigator.onLine&&performance.now()-online.disconnectedAt>=15000
 $('offlineTitle').textContent=unreachable?'Can’t reach the server':'Connection lost'
 $('offlineMessage').textContent=unreachable?'Still trying. You can also choose Rejoin later if the room is open.':'Reconnecting automatically…'
 if(!panel.open)panel.showModal()
}
function watchOutage(room){
 if(room.outage)return
 room.disconnectedAt=performance.now()
 room.outage=setTimeout(()=>{
  if(online!==room||room.connected||room.handoff||series.complete)return
  showOutage()
  room.outage=setTimeout(()=>{
   if(online===room&&$('offline').open)showOutage()
  },13000)
 },2000)
}
function confirmLeave(fromSettings=false){
 if(fromSettings&&(!featureEnabled('settings-leave')||$('modal').matches('.picker[open]')))return
 if(!fromSettings&&(!online||online.finished))return backToStart()
 const racing=online?.roundId!==undefined&&!series?.complete
 const label=fromSettings?'Leave game':'Leave room'
 $('leaveTitle').textContent=label+'?'
 $('leaveNow').textContent=label
 $('leaveDetail').textContent=!online||online.finished?'You’ll return to the main menu.':racing?'A bot will take your place. You won’t be able to rejoin this game.':
  online.host===online.id&&online.members.some(m=>m.id!==online.id&&m.online&&!m.bot)?'Another player will become host.':'You’ll return to the start screen.'
 const prompt=$('leavePrompt')
 prompt.returnValue=''
 const room=online
 prompt.onclose=()=>{
  if(prompt.returnValue!=='leave'||online!==room)return
  if(fromSettings)$('preferences').close()
  if(!room||room.finished)return backToStart()
  transmit({type:'leave'})
  forgetRoom(room.code)
  clearTimeout(room.retry)
  room.socket.close()
  online=null
  location.replace('/'+debugQuery)
 }
 prompt.showModal()
}
function connect(request){
 stopPicks()
 const socket=new WebSocket(socketOrigin+'/'+debugQuery)
 const room=online??={busy:true,requestId:0,attempt:0}
 if(request.type==='resume')Object.assign(room,{token:request.token,code:request.code})
 room.socket=socket
 if($('launch')){
  $('problem').textContent=request.type==='resume'?'Reconnecting…':'Connecting…'
  $('modal').querySelectorAll('input,button,select').forEach(b=>b.disabled=true)
 }
 const timeout=setTimeout(()=>{if(!room.connected)socket.close()},7000)
 socket.onopen=async()=>{
  const build=bundledIOS?await iosBuild:undefined
  if(online?.socket===socket)transmit({...request,...clientProtocol,characterGrid,simpleSlow,key:stored('playerKey'),iosBuild:build})
 }
 function closed(unavailable){
  stopOutageNotice(room)
  clearTimeout(timeout)
  socket.close()
  showRoomTools()
  if(room.code)forgetRoom(room.code)
  $('connection').textContent=''
  if(room.roundId!==undefined&&series.complete){
   room.connected=false;room.finished=true
   updateRematch()
   return
  }
  online=null
  started=false
  $('roundStatus').hidden=true
  clearResults();clearItems();$('levelEditor').close();$('itemSettings').close();$('profile').close()
  $('confetti').replaceChildren()
  popup(`<div class=brand><i></i>Mad Dash</div>
   <h2>${unavailable?'Server unavailable':'This room has closed'}</h2>
   <p>${unavailable?'Play solo or try multiplayer later.':'Create a new room and share its code to race again.'}</p>
   <button class=primary onclick="backToStart()">Back to start</button>`)
  $('modal').className='roomClosed'
  $('modal').querySelector('button').focus()
 }
 function fail(message,expired=false){
  showRoomTools()
  stopOutageNotice(room)
  online=null
  socket.close()
  if(expired)forgetRoom(request.code)
  if(!$('launch')){
   $('roundStatus').hidden=true
   started=false;clearResults();$('levelEditor').close();$('itemSettings').close();$('profile').close()
   popup('<h2>Room closed</h2><p id=failedRoom></p><a href="/">Back to start</a>')
   $('failedRoom').textContent=message
   $('modal').oncancel=e=>e.preventDefault()
   return
  }
  $('modal').querySelectorAll('input,button,select').forEach(b=>b.disabled=false)
  $('problem').textContent=message
  refreshPicks()
 }
 socket.onclose=e=>{
  clearTimeout(timeout)
  if(online?.socket!==socket)return
  if(room.finished)return
  if(e.code===4010)return closed(true)
  if(e.code===4001)return fail('Your seat is open in another tab.')
  if(e.code===4004){forgetRoom(room.code);return fail('You were removed from the lobby.')}
  if(e.code===4003){
   started=false;clearTimeout(scoreTimer)
   room.connected=false;room.handoff=true
   $('guide').close();$('levelEditor').close();$('itemSettings').close();$('profile').close()
   popup('<h2>A bot took over</h2><p>Rejoin anytime to take back control.</p><button class=primary id=reclaim>Rejoin race</button><button class=plain onclick="confirmLeave()">Leave</button>')
   $('modal').className='lobby'
   $('reclaim').onclick=()=>{room.handoff=false;reconnect()}
   return
  }
  if(!room.token)return navigator.onLine?closed(true):fail('You’re offline. Check your connection and try again.')
  room.connected=false
  $('connection').textContent='Reconnecting…'
  if($('lobbyStatus'))$('lobbyStatus').textContent='Reconnecting…'
  if($('startRoom'))$('startRoom').disabled=true
  if(started&&!frame)draw()
  watchOutage(room)
  room.retry=setTimeout(()=>{if(online===room)reconnect()},Math.min(6000,700*2**room.attempt++))
 }
 socket.onmessage=e=>{
  if(online?.socket!==socket)return
  room.lastSeen=performance.now()
  const data=JSON.parse(e.data)
  switch(data.type){
  case 'updateRequired':{
   if(!bundledIOS||!/^\d+$/.test(data.storeId))break
   clearTimeout(timeout)
   backToStart()
   popup(`<div class=brand><i></i>Mad Dash</div><h2>Update to play online</h2>
    <p>You can still race against bots on this version.</p>
    <a class=primary href="https://apps.apple.com/app/id${data.storeId}">Update on the App Store</a>
    <button onclick="backToStart()">Play Solo</button>`)
   $('modal').className='roomClosed'
   return
  }
  case 'noRematch':
   room.noRematch=true
   updateRematch()
   break
  case 'error':
   if(data.reason==='roomGone')return closed(false)
   if(!room.connected){
    fail(data.message,request.type==='resume')
    if(data.taken)markTaken(data.taken)
    return
   }
   if($('lobbyStatus'))$('lobbyStatus').textContent=data.message
   else $('connection').textContent=data.message
   break
  case 'clock':updateClock(room,data);break
  case 'seat':
   stopOutageNotice(room)
   clearTimeout(timeout)
   Object.assign(room,data,{connected:true,requestId:data.lastRequest,attempt:0,samples:[],offset:undefined})
   sampleClock()
   remember('playerKey',room.key)
   remember('seat-'+room.code,room.token)
   remember('lastRoom',room.code)
   if(document.hidden)transmit({type:'away'})
   history.replaceState(null,'','/r/'+room.code+debugQuery)
   $('connection').textContent=''
   showRoomTools(room.code)
   started=false
   break
  case 'lobby':showLobby(data);updateRoomFeatures();break
  case 'presence':presenceChanged(data);break
  case 'state':receiveState(data);updateRoomFeatures();break
  case 'itemQueued':
   if(me?.itemIds?.[0]===data.itemId){
    me.pendingItem=true
    renderItemSlot(me)
   }
   break
  case 'itemRejected':
   showItemRejection(data.reason==='moved')
   break
  case 'turn':
   if(data.seq===room.seq){
    frame=null;events=[]
    setOnlineGame(data)
    unlockTurn(data)
   }
   break
  }
 }
}
function refreshRepick(){
 const select=$('repick')
 for(const option of select.options){
  const id=+option.value
  option.disabled=online.members.some(m=>m.id!==online.id&&m.character===id)
  option.textContent=racers[id][0]+' · '+abilities[id]+(option.disabled?' (taken)':'')
 }
 if(select.selectedOptions[0]?.disabled){
  select.value=member(online.id).character
  $('profileError').textContent=characterCopy('That racer was just taken. Choose another.')
 }
}
// Lobby previews are local to each player. Only the host's settings send updates.
const lobbyResize=new ResizeObserver(entries=>{
 for(const {target} of entries)if(target.isConnected&&online)drawLinks(target,online.board)
})
$('modal').addEventListener('close',()=>{if(!$('modal').open)lobbyResize.disconnect()})
function lobbyPreview(board,rules,format,previous){
 const laps=format==='laps',pool=rules.enabled?rules.selected:[]
 const grid=$('roomGrid'),list=$('roomItems'),hint=$('roomHint')
 const mapButton=$('mapButton'),itemsButton=$('itemsButton')
 const name=boardName(board)
 mapButton.textContent=settingsPopup?'Track · '+name:name==='Snakes & Ladders'?name:name+' board'
 const racer=member(online.id)
 const active=x=>board[x]==='box'&&!rules.enabled?undefined:board[x]
 grid.classList.toggle('circuit',laps)
 grid.innerHTML=previewCells(laps,x=>{
  const t=active(x)
  return {t,label:tileDetails(x,t,board,rules.enabled)[0]}
 })
 list.innerHTML=pool.map(name=>`<button type=button aria-pressed=false data-item="${name}">${itemIcon(name)}<span>${name}</span></button>`).join('')
 const selected={tile:previous.tile,item:pool.includes(previous.item)?previous.item:pool[0]}
 function inspect(){
  const items=!list.hidden
  const buttons=items?list:grid
  const key=items?'item':'tile'
  let info
  grid.querySelector('.linkEnd')?.classList.remove('linkEnd')
  for(const button of buttons.querySelectorAll('button')){
   const value=items?button.dataset.item:button.dataset.x
   const pressed=value===selected[key]
   button.setAttribute('aria-pressed',pressed)
   if(!pressed)continue
   if(items)info=[value,itemDescription(value,racer,board)]
   else{
    const x=Number(value),t=active(x)
    if(t?.to!==undefined)grid.querySelector('[data-x="'+(laps?t.to%20:t.to)+'"]').classList.add('linkEnd')
    const [title,description]=tileDetails(x,t,board,rules.enabled)
    info=['Tile '+tileNumber(x,laps)+' · '+title,description]
   }
  }
  hint.innerHTML=info?`<b>${info[0]}</b> ${info[1]}`:'Tap a tile to see what it does.'
 }
 function switchView(items){
  mapButton.setAttribute('aria-pressed',!items)
  itemsButton.setAttribute('aria-pressed',items)
  grid.parentElement.hidden=items
  list.hidden=!items
  inspect()
 }
 grid.onclick=e=>{
  const tile=e.target.closest('[data-x]')
  if(tile){selected.tile=tile.dataset.x;inspect();hint.scrollIntoView({block:'nearest'})}
 }
 list.onclick=e=>{
  const button=e.target.closest('[data-item]')
  if(button){selected.item=button.dataset.item;inspect();hint.scrollIntoView({block:'nearest'})}
 }
 mapButton.onclick=()=>switchView(false)
 itemsButton.onclick=()=>switchView(true)
 switchView(!!pool.length&&previous.items)
 lobbyResize.observe(grid)
}
function showLobby({members,host,format,items:rules,board,seq,characterGrid:supported}){
 online.characterGrid=characterGrid&&supported===true
 if(online.roundId!==undefined)$('guide').close()
 if(online.roundId!==undefined){
  clearResults();clearItems();$('profile').close()
 }
 started=false
 Object.assign(online,{members,host,items:rules,board,format,roundId:undefined,seq,nextRoundAt:0})
 if($('profile').open&&$('repick'))refreshRepick()
 $('roundStatus').hidden=true
 const mine=host===online.id,enough=members.length>=2
 const editor=$('profile').querySelector('.botEditor')
 if(editor&&$('profile').open){
  if(!mine||!online.characterGrid)$('profile').close()
  else openBots(Number(editor.dataset.bot),editor.hasAttribute('data-from-list'))
 }
 const playersOpen=$('lobbyPlayers')?.open
 const expanded=$('options')?.open&&$('modal').classList.contains('lobby')
 const scroll=$('modal').classList.contains('lobby')?$('modal').scrollTop:0
 const previous={
  items:$('itemsButton')?.getAttribute('aria-pressed')==='true',
  tile:$('roomGrid')?.querySelector('[aria-pressed=true]')?.dataset.x,
  item:$('roomItems')?.querySelector('[aria-pressed=true]')?.dataset.item,
  seats:$('modal').querySelector('.seats')?.scrollTop||0
 }
 lobbyResize.disconnect()
 function seatAction(m){
  if(m.bot&&mine)return `<button class=plain aria-label="Remove ${m.name}" onclick="transmit({type:'removeBot',id:${m.id}})">Remove</button>`
  const status=m.bot?'Bot':!m.online?'Away':m.id===host?'Host':''
  const action=m.id===online.id?'<button class=plain onclick="editProfile()">Edit</button>':mine?`<button class=plain onclick="removePlayer(${m.id})">Remove</button>`:''
  return `<small>${status}</small>${action}`
 }
 const guests=lockOccupied&&online.characterGrid&&mine?members.filter(m=>!m.bot&&m.id!==online.id):[]
 popup(`<div class=bar><div class=brand><i></i>Mad Dash</div><div class=pickerHelp>${settingsButton()}${simpleActions?helpButton('How to play','rules'):''}<button class=plain onclick="confirmLeave()">Leave</button></div></div>
 <div class=roomSummary>
  <div><small>Room code</small><h2>${online.code}</h2></div>
  <div class=roomCount><b>${members.length}/${maxPlayers} ${characterCopy('racers')}</b><small>${formatLabels[format]}</small></div>
  <div class=invite><input hidden readonly aria-label="Invite link" id=invite onclick="this.select()">${capabilities.share?'<button onclick="shareRoom(this)">Share</button>':''}<button onclick="copyInvite(this)">Copy invite link</button></div>
 </div>
 <small id=lobbyStatus role=status>${mine?'':'Waiting for host to start'}</small>
 <div class=roomLayout><div class=roomRoster>
 ${online.characterGrid?lobbyCharacters(members,mine):`<div class=seats>${members.map(m=>`<div>${face(m)}<b>${m.name}${m.id===online.id?' · You':''}<small>${racers[m.character][0]} · ${abilities[m.character]}</small></b>${seatAction(m)}</div>`).join('')}</div>`}
 ${mine?`<div class=roomTools>
  ${guests.length?`<details id=lobbyPlayers ${playersOpen?'open':''}><summary>Players</summary>
   <div class=seats>${guests.map(m=>`<div>${face(m)}<b>${m.name}<small>${racers[m.character][0]}</small></b>${seatAction(m)}</div>`).join('')}</div>
  </details>`:''}
  ${!online.characterGrid&&members.length<maxPlayers?'<button id=addRoomBot>+ Add bot</button>':''}
  ${settingsPopup?gameSettingsButton(true):`<details class=options id=options><summary>Game settings</summary>
   ${modePicker(format)}<div id=lobbyBoard></div><div id=lobbyRules></div>
  </details>`}</div>`:''}
 </div>
 <section class=roomPreview aria-label="Race preview">
  <div class="roomViews${settingsPopup?' trackViews':''}">
   <button id=mapButton aria-controls=roomGrid></button>
   <button id=itemsButton aria-controls=roomItems ${rules.enabled&&rules.selected.length?'':'disabled'}>Items${rules.enabled?' · '+rules.selected.length:settingsPopup?'':' · Off'}</button>
  </div>
  <div class=board><div id=roomGrid class=track></div></div>
  <div id=roomItems hidden></div>
  <div id=roomHint role=status></div>
 </section></div>
 ${simpleActions?'':'<button class=plain onclick="rules()">How to play</button>'}
 ${mine?(enough?'<div class=launchBar><button class=primary id=startRoom>Start race'+actionArrow+'</button></div>':'<p class=waiting>Invite a friend or add a bot to start.</p>'):''}`)
 $('modal').className='lobby'
 if(online.characterGrid)markLobbyCharacters()
 if(!mine){$('levelEditor').close();$('itemSettings').close()}
 if(mine){
  if(settingsPopup){
   if($('itemSettings').open)syncGameSettings()
  }else{
   boardOption($('lobbyBoard'),board)
   renderItemOptions($('lobbyRules'),rules)
   $('options').open=!!expanded
  }
  if($('addRoomBot'))$('addRoomBot').onclick=()=>transmit({type:'addBot'})
 }
 lobbyPreview(board,rules,format,previous)
 $('modal').querySelector('.seats').scrollTop=previous.seats
 $('modal').scrollTop=scroll
 if(mine&&enough)$('startRoom').onclick=()=>transmit({type:'start'})
 const link=new URL('/r/'+online.code,inviteOrigin)
 if(['localhost','127.0.0.1','[::1]'].includes(link.hostname))link.hostname=online.lanHost
 $('invite').value=link.href
}
async function copyInvite(button){
 const input=$('invite')
 try{await navigator.clipboard.writeText(input.value);button.textContent='Copied!'}
 catch{
  input.hidden=false
  input.select()
  if(document.execCommand('copy')){input.hidden=true;button.textContent='Copied!'}
  else button.textContent='Select & copy'
 }
}
function setOnlineGame(s){
 game=Object.assign(Object.create(Race.prototype),s.game)
 me=player(online.id);who=me.character
 choice=game.current===me?s.choice:null
}
function receiveState(s){
 const joining=!started||online.seq===undefined
 const first=s.roundId!==online.roundId||s.rounds.length!==series.rounds.length
 if(first){resetRollDetails();lastTurn=null;$('profile').close();$('guide').close()}
 if(first||$('modal').classList.contains('lobby')||$('launch')){
  $('levelEditor').close();$('itemSettings').close();clearItems();clearResults();closeDialog();$('modal').replaceChildren()
  $('confetti').replaceChildren();demo=false;scoreDemo=false
 }
 online.offset??=s.serverTime-performance.now()
 Object.assign(online,{roundId:s.roundId,host:s.host,members:s.members,seq:s.seq,busy:s.busy,nextRoundAt:s.nextRoundAt})
 updateRoundStatus()
 setOnlineGame(s)
 series=new Series(game.players.map(p=>p.id),s.limit)
 series.rounds=s.rounds
 events=s.events;frame=null;started=true
 if(s.busy){
  const step=events[0]
  // A returning player has no reliable previous board to animate a hop from.
  if(document.hidden||serverTime()>=s.deadline||(joining&&step.kind==='hop')){
   events=[];clearItems();announce('');draw();return
  }
  // Seek only animations created by this step. The server sends the next
  // position even if this tab can't finish rendering the current one.
  const previous=new Set(document.getAnimations())
  nextFrame()
  const elapsed=Math.max(0,serverTime()-step.startsAt)
  for(const animation of document.getAnimations()){
   if(!previous.has(animation))animation.currentTime=elapsed
  }
  return
 }
 if(game.over){
  started=false
  if(document.body.classList.contains('results')){updateRematch();return}
  if(joining&&series.complete)return allAwards()
  if(joining&&!series.complete){tally();finishTally();return}
  draw();showWinner(game.standings()[0])
  clearTimeout(scoreTimer)
  scoreTimer=setTimeout(showTally,3000)
 }else unlockTurn(s)
}
function unlockTurn(s){
 clearItems()
 online.busy=false;online.deadline=s.deadline
 left=(s.deadline-serverTime())/1000
 announce(choice===null?'':resultHTML(me.id,choice,false))
 draw()
}
function onlineRoll(flip,steady,retry=false){
 if(!online.connected||online.busy||game.current!==me)return
 online.busy=true
 transmit({type:'roll',flip,steady,retry})
 draw()
}
function onlineItem(i,button){
 const shown=frame?.players.find(p=>p.id===me.id)||me
 const item=shown.bag[i]
 if(!online.connected||!item||button.disabled)return
 delete online.itemNotice
 button.disabled=true
 transmit({type:'item',index:i,item,itemId:shown.itemIds[i],origin:positionalItem(item)?(shown.moveTo??shown.x):undefined})
}
document.addEventListener('visibilitychange',()=>{
 if(!online){if(!document.hidden)refreshPicks();return}
 if(document.hidden)transmit({type:'away'})
 else wake()
})

function member(id){return online?.members?.find(m=>m.id===id)}
function removePlayer(id){
 const action=online.roundId===undefined?'Remove this player from the lobby?':'Give this seat to a bot? The player can rejoin and take control again.'
 if(confirm(action)){
  transmit({type:'kick',id})
  if(online.roundId!==undefined)closeDialog()
 }
}
function editProfile(){
 $('profile').oncancel=null
 const mine=member(online.id),lobby=online.roundId===undefined
 $('profile').innerHTML=`<form id=profileForm><h2>Edit player</h2>
 <label>Nickname<input required id=rename autocomplete=nickname value="${mine.name}"></label>
 ${lobby?`<label>${characterCopy('Racer')}<select id=repick>${playable.map(id=>`<option value="${id}" ${mine.character===id?'selected':''}>${racers[id][0]} · ${abilities[id]}</option>`).join('')}</select></label>`:''}
 <small role=alert id=profileError></small>
 <div class=bar><button type=button class=plain onclick="$('profile').close()">Cancel</button><button class=primary>Save</button></div></form>`
 if(lobby)refreshRepick()
 $('profileForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('rename').value.trim()
  if(!name||Array.from(name).length>24){$('profileError').textContent='Choose a name of 1–24 characters.';return}
  if(!online.connected){$('profileError').textContent='Reconnecting…';return}
  transmit({type:'profile',name,character:lobby?+$('repick').value:undefined})
  nickname=name;remember('nickname',name)
  $('profile').close()
  if(!lobby&&!returnToParent)closeDialog()
 }
 $('profile').showModal()
}
function presenceChanged(data){
 const oldHost=online.host
 Object.assign(online,{host:data.host,members:data.members,nextRoundAt:data.nextRoundAt})
 if(online.roundId===undefined)return
 for(const list of [game.players,frame?.players,...series.rounds.map(r=>r.rows)]){
  for(const p of list||[])p.name=member(p.id)?.name??p.name
 }
 if(returnToParent&&$('modal').open&&$('modal').classList.contains('racerDetails')){
  const p=player(Number($('playerEffects').dataset.racer))
  if(p)$('modal').querySelector('.racerHeading>div').innerHTML=characterName(p)
 }
 if(oldHost!==data.host){
  $('debugButton').hidden=!canDebug()
  if($('modal').classList.contains('debugMenu')&&data.host!==online.id)closeDialog()
 }
 renderScores(frame?.players||game.standings(),frame?player(frame.actor):game.current,game.over&&!online.busy)
 updateRoundStatus()
 updateRematch()
}
function updateRoundStatus(){
 const status=$('roundStatus')
 status.hidden=!online?.nextRoundAt
 if(status.hidden)return
 const seconds=Math.max(0,Math.ceil((online.nextRoundAt-serverTime())/1000))
 $('roundText').textContent=seconds?'Next round in '+seconds+'s':'Starting next round…'
 $('startNextRound').hidden=online.host!==online.id
 $('startNextRound').disabled=!online.connected||!seconds
}
$('startNextRound').onclick=()=>{
 if(online?.connected&&online.nextRoundAt&&online.host===online.id)transmit({type:'nextRound'})
}
setInterval(()=>{if(online?.nextRoundAt)updateRoundStatus()},250)
function updateRematch(){
 const controls=$('rematch')
 if(!controls||!online)return
 if(online.finished||online.noRematch){controls.textContent=online.finished?'Room closed.':'';return}
 const host=member(online.host)
 controls.innerHTML=online.host===online.id?'<button class=primary onclick="transmit({type:\'rematch\'})">Play again</button>':
  `<small>${host?host.name+' can start a rematch.':'Choosing a host…'}</small>`
}
