// Embedded by build.js so the file:// version has the same sounds as multiplayer.
const clips=/* SOUND_DATA */{}
const sounds=new Map(),playing=new Set()
let audioContext,soundEpoch=0
let soundOn=stored('turnChime')!=='off'
function enableChime(){
 if(!soundOn||!window.AudioContext)return
 try{
  audioContext??=new AudioContext()
  if(audioContext.state!=='running')audioContext.resume().catch(()=>{})
  if(!sounds.size){
   for(const [key,encoded] of Object.entries(clips)){
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    sounds.set(key,audioContext.decodeAudioData(bytes.buffer).catch(()=>null))
   }
  }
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
 case 'banana':return playEffect('banana')
 case 'item':
  if(f.item==='Bubble')return playEffect('shield')
  if(f.item==='Backstep')return playEffect('back')
  return playEffect(itemMoves[f.item]?'boost':'select',.24)
 case 'clear':return playEffect('forward')
 case 'blocked':return playEffect('shield',.22)
 case 'dizzy':return playEffect('dizzy',.21)
 case 'finish':return playEffect('finish',.35)
 }
}
function toggleChime(){
 soundOn=!soundOn
 remember('turnChime',soundOn?'on':'off')
 if(soundOn){enableChime();playEffect('select')}
 else silenceEffects()
 showChime()
}
document.addEventListener('click',enableChime,{capture:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)silenceEffects()})
