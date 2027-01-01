// Embedded by build.js so the file:// version has the same sounds as multiplayer.
declare const clips: Record<string,string>
declare const started: boolean
declare const itemMoves: Record<string,number>
declare function $(id:string): HTMLElement

type Track = {key:string, offset:number, loading?:boolean, buffer?:AudioBuffer}
type Playing = {track:Track, voice:AudioBufferSourceNode, volume:GainNode, start:number, duration:number}
const sounds=new Map<string,Promise<AudioBuffer|null>>(),playing=new Set<AudioBufferSourceNode>()
let audioContext:AudioContext,soundEpoch=0
let soundOn=stored('turnChime')!=='off'
const savedMusic=stored('music')
let musicOn=savedMusic?savedMusic==='on':soundOn
const tracks:Record<"menu"|"music",Track>={menu:{key:'menu',offset:0},music:{key:'music',offset:0}}
async function decodeClip(key:string){
 const value=clips[key]
 if(!value)return null
 if(!value.startsWith('https://'))return audioContext.decodeAudioData(Uint8Array.from(atob(value),c=>c.charCodeAt(0)).buffer)
 for(const url of [value,new URL(value).pathname]){
  try{
   const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)})
   if(response.ok)return await audioContext.decodeAudioData(await response.arrayBuffer())
  }catch{} // Retry through the game origin when the CDN is unavailable.
 }
 return null
}
let currentTrack:Playing|null=null
function toggleMusic(){
 musicOn=!musicOn
 remember('music',musicOn?'on':'off')
 if(musicOn)enableChime()
 else syncMusic()
}
function desiredTrack(){
 if(!musicOn||document.hidden)return null
 const menu=$('modal').matches('.picker[open],.lobby[open]')
 return menu?tracks.menu:started&&!document.body.classList.contains('results')?tracks.music:null
}
async function loadMusic(target:Track){
 if(target.loading||target.buffer)return
 target.loading=true
 const buffer=await decodeClip(target.key).catch(()=>null)
 target.loading=false
 if(buffer){target.buffer=buffer;syncMusic()}
}
function syncMusic(){
 if(!audioContext)return
 const target=desiredTrack()
 if(target)void loadMusic(target)
 if(currentTrack){
  if(currentTrack.track===target)return
  const {voice,volume,start}=currentTrack
  const now=audioContext.currentTime
  currentTrack.track.offset=(now-start)%currentTrack.duration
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
 currentTrack={track:target,voice,volume,start:audioContext.currentTime-target.offset,duration:target.buffer.duration}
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
async function playEffect(key:string,level=.28,delay=0){
 if(!soundOn||document.hidden)return
 const decoded=sounds.get(key)
 if(!decoded)return
 const epoch=soundEpoch,when=audioContext.currentTime+delay
 const clip=await decoded
 if(!clip||epoch!==soundEpoch||audioContext.state!=='running'||audioContext.currentTime>when+.2)return
 const source=audioContext.createBufferSource(),volume=audioContext.createGain()
 source.buffer=clip
 volume.gain.value=level
 source.connect(volume).connect(audioContext.destination)
 playing.add(source)
 source.onended=()=>playing.delete(source)
 source.start(when)
}
const cues={
 gamble:['select',.22],land:null,explain:null,gravityBonus:null,debug:null,puddle:null,
 spin:['shake',.32],push:['back',.17],pickup:['pickup',.19],honey:['banana'],
 clear:['forward'],blocked:['shield',.22],slowed:['dizzy',.21],finish:['finish',.35]
} as const
type SoundFrame =
 | {kind:keyof typeof cues}
 | {kind:'result',fixed:boolean}
 | {kind:'hop',gravity?:number,link?:boolean,to:number,from:number,end?:boolean}
 | {kind:'tile',delta:number}
 | {kind:'skill',title:string}
 | {kind:'item',item:string}

function hopSound(f:Extract<SoundFrame,{kind:'hop'}>){
 if(f.gravity!==undefined)return playEffect('gravity',.32)
 if(f.link)return playEffect(f.to>f.from?'forward':'back')
 void playEffect('hop',.09)
 if(f.end)void playEffect('land',.22,.55)
 return
}
function itemSound(item:string){
 if(item==='Bubble')return playEffect('shield')
 if(item==='Backstep')return playEffect('back')
 return playEffect(itemMoves[item]?'boost':'select',.24)
}
function raceSound(f:SoundFrame){
 switch(f.kind){
 case 'result':return playEffect(f.fixed?'select':'roll',.32)
 case 'hop':return hopSound(f)
 case 'tile':return playEffect(f.delta>0?'forward':'back')
 case 'skill':return playEffect(f.title==='Leap Frog'?'leap':'select',.22)
 case 'item':return itemSound(f.item)
 }
 const cue=cues[f.kind]
 if(cue)return playEffect(cue[0],cue[1])
 return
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
