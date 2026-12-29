// Embedded by build.js so the file:// version has the same sounds as multiplayer.
const clips=/* SOUND_DATA */{}
const sounds=new Map(),playing=new Set()
let audioContext,soundEpoch=0
let soundOn=stored('turnChime')!=='off'
const savedMusic=stored('music')
let musicOn=savedMusic?savedMusic==='on':soundOn
const tracks={menu:{key:'menu',offset:0},music:{key:'music',offset:0}}
async function decodeClip(key){
 const value=clips[key]
 if(!value.startsWith('https://'))return audioContext.decodeAudioData(Uint8Array.from(atob(value),c=>c.charCodeAt(0)).buffer)
 for(const url of [value,new URL(value).pathname]){
  try{
   const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)})
   if(response.ok)return await audioContext.decodeAudioData(await response.arrayBuffer())
  }catch{} // Retry through the game origin when the CDN is unavailable.
 }
 return null
}
let currentTrack
function toggleMusic(){
 musicOn=!musicOn
 remember('music',musicOn?'on':'off')
 if(musicOn)enableChime()
 else syncMusic()
}
function syncMusic(){
 const menu=$('modal').matches('.picker[open],.lobby[open]')
 const next=menu?tracks.menu:started&&!document.body.classList.contains('results')?tracks.music:null
 const target=musicOn&&!document.hidden?next:null
 if(target&&audioContext&&!target.loading&&!target.buffer){
  target.loading=true
  decodeClip(target.key).then(buffer=>{
   target.loading=false
   if(buffer){target.buffer=buffer;syncMusic()}
  }).catch(()=>{target.loading=false})
 }
 if(currentTrack===target)return
 if(currentTrack){
  const {voice,volume,start}=currentTrack
  const now=audioContext.currentTime
  currentTrack.offset=(now-start)%voice.buffer.duration
  const fade=target?.buffer ? .35 : .04
  volume.gain.setTargetAtTime(0,now,fade/5)
  voice.stop(now+fade)
  currentTrack=null
 }
 if(!target?.buffer||audioContext.state!=='running')return
 const voice=audioContext.createBufferSource(),volume=audioContext.createGain()
 voice.buffer=target.buffer
 voice.loop=true
 volume.gain.value=0
 volume.gain.setTargetAtTime(.16,audioContext.currentTime,.1)
 voice.connect(volume).connect(audioContext.destination)
 Object.assign(target,{voice,volume,start:audioContext.currentTime-target.offset})
 currentTrack=target
 voice.start(0,target.offset)
}
const musicObserver=new MutationObserver(syncMusic)
musicObserver.observe($('modal'),{attributes:true,attributeFilter:['open','class']})
musicObserver.observe(document.body,{attributes:true,attributeFilter:['class']})

function enableChime(){
 if((!soundOn&&!musicOn)||!window.AudioContext)return
 try{
  if(!audioContext){
   audioContext=new AudioContext()
   audioContext.onstatechange=syncMusic
  }
  if(audioContext.state!=='running')audioContext.resume().catch(()=>{})
  if(!sounds.size){
   for(const key of Object.keys(clips)){
    if(!Object.hasOwn(tracks,key))sounds.set(key,decodeClip(key).catch(()=>null))
   }
  }
  syncMusic()
 }catch{} // Gameplay remains available without Web Audio.
}
function silenceEffects(){
 soundEpoch++
 for(const voice of playing)voice.stop()
 playing.clear()
}
async function playEffect(key,level=.28,delay=0){
 if(!soundOn||document.hidden||!sounds.has(key))return
 const epoch=soundEpoch,when=audioContext.currentTime+delay
 const clip=await sounds.get(key)
 if(!clip||epoch!==soundEpoch||document.hidden||audioContext.state!=='running'||audioContext.currentTime>when+.2)return
 const source=audioContext.createBufferSource(),volume=audioContext.createGain()
 source.buffer=clip
 volume.gain.value=level
 source.connect(volume).connect(audioContext.destination)
 playing.add(source)
 source.onended=()=>playing.delete(source)
 source.start(when)
}
function raceSound(f){
 switch(f.kind){
 case 'spin':return playEffect('shake',.32)
 case 'result':return playEffect(f.fixed?'select':'roll',.32)
 case 'hop':
  if(f.gravity!==undefined)return playEffect('gravity',.32)
  if(f.link)return playEffect(f.to>f.from?'forward':'back')
  playEffect('hop',.09)
  if(f.end)playEffect('land',.22,.55)
  break
 case 'tile':return playEffect(f.delta>0?'forward':'back')
 case 'skill':return playEffect(f.title==='Leap Frog'?'leap':'select',.22)
 case 'push':return playEffect('back',.17)
 case 'pickup':return playEffect('pickup',.19)
 case 'honey':return playEffect('banana')
 case 'item':
  if(f.item==='Bubble')return playEffect('shield')
  if(f.item==='Backstep')return playEffect('back')
  return playEffect(itemMoves[f.item]?'boost':'select',.24)
 case 'clear':return playEffect('forward')
 case 'blocked':return playEffect('shield',.22)
 case 'slowed':return playEffect('dizzy',.21)
 case 'finish':return playEffect('finish',.35)
 }
}
function toggleChime(){
 soundOn=!soundOn
 remember('turnChime',soundOn?'on':'off')
 remember('music',musicOn?'on':'off')
 if(soundOn){enableChime();playEffect('select')}
 else silenceEffects()
}
document.addEventListener('click',enableChime,{capture:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)silenceEffects();syncMusic()})
