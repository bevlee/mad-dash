// Exercise the public protocol without starting a game or using real player seats.
const assert=require('node:assert/strict')
const WebSocket=require('ws')
const {once}=require('node:events')
const {server}=require('../mobile/capacitor.config.json')
const base=new URL(process.argv[2]||'https://race.bevsoft.com')
const environment=['dev.race.bevsoft.com','localhost','127.0.0.1'].includes(base.hostname)?'development':'production'
const limitCatchUp=require('../protocol').featureEnabled('limit-catch-up',environment)
const dryTracks=require('../protocol').featureEnabled('dry-tracks',environment)
const simpleSlow=require('../protocol').featureEnabled('simple-slow',environment)
const endpoint=new URL('/',base)
endpoint.protocol=base.protocol==='https:'?'wss:':'ws:'
const ios='capacitor://'+(base.hostname==='dev.race.bevsoft.com'?'dev.maddash.bevsoft.com':server.hostname)
const clients=[]
async function seat(origin,request){
 const socket=new WebSocket(endpoint,{origin,handshakeTimeout:7000})
 clients.push(socket)
 await once(socket,'open')
 const reply=once(socket,'message',{signal:AbortSignal.timeout(7000)})
 socket.send(JSON.stringify({...request,limitCatchUp,dryTracks,simpleSlow,wildRacers:require('../protocol').featureEnabled('wild-racers',environment),...require('../protocol').client,requestId:1}))
 const [raw]=await reply
 const msg=JSON.parse(raw)
 assert.equal(msg.type,'seat',msg.message||'Expected a seat')
 return msg
}
async function check(){
 const health=await fetch(new URL('/healthz',base),{signal:AbortSignal.timeout(7000)})
 assert.equal(health.status,200)
 assert.equal(await health.text(),'ok')
 const rejected=new WebSocket(endpoint,{origin:ios+'.invalid',handshakeTimeout:7000})
 clients.push(rejected)
 await assert.rejects(once(rejected,'open'),/Unexpected server response: 401/)
 const host=await seat(base.origin,{type:'create',name:'Browser check',character:2})
 assert.match(host.code,/^[A-Z]{4}$/)
 const guest=await seat(ios,{iosBuild:Number(process.env.BUILD_NUMBER||1),type:'join',code:host.code,name:'App check',character:1})
 assert.equal(guest.code,host.code)
 assert.notEqual(guest.id,host.id)
 console.log(base.host,'healthy. Browser and Capacitor joined one room. Invalid origin rejected.')
}
check().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>{
 for(const ws of clients.reverse()){
  if(ws.readyState===WebSocket.OPEN){
   ws.send(JSON.stringify({type:'leave',requestId:2}))
   ws.close()
  }
 }
})
