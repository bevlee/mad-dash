// @ts-check
const {randomBytes,createHash}=require('node:crypto')
const limits={host:10000,bot:30000,round:10000,lobby:45000,empty:900000,shutdown:720000}
/** @typedef {{id:number, name:string, character:number, bot?:boolean, ws?:object|null, away?:boolean, auto?:boolean, gone?:number, since?:number}} Member */
/** @typedef {{host:number|undefined, members:Member[], nextRoundAt?:number}} Room */
/** @param {unknown} input */
function identity(input){
 // A private browser credential proves continuity without an account database.
 const key=typeof input==='string'&&/^[a-f0-9]{64}$/.test(input)?input:randomBytes(32).toString('hex')
 return {key,playerId:createHash('sha256').update(key).digest('hex').slice(0,32)}
}
/** @param {Member} m */
function active(m){return !!m.ws&&!m.away}
/** @param {Room} r */
function elect(r,now=Date.now()){
 const previous=r.members.find(m=>m.id===r.host)
 if(previous&&!previous.bot&&(active(previous)||previous.gone!==undefined&&now-previous.gone<limits.host))return false
 const next=r.members.filter(active).sort((a,b)=>(a.since??0)-(b.since??0))[0]
 if(r.host===next?.id)return false
 r.host=next?.id
 return true
}
/** @param {Room} r */
function presence(r){
 return {host:r.host,members:r.members.map(m=>({
  id:m.id,name:m.name,character:m.character,bot:!!m.bot,online:active(m),
  auto:!!m.auto
 })),nextRoundAt:r.nextRoundAt||0}
}
/** @param {Member} m */
function markAway(m){
 if(!m.away)m.gone=Date.now()
 m.away=true
}
/** @param {Member} m */
function markHere(m){
 if(!active(m))m.since=performance.now()
 m.away=false
 m.auto=false
 delete m.gone
}
module.exports={limits,identity,active,elect,presence,markAway,markHere}
