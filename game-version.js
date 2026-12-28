// Shared labels identify a tested ruleset. Native build numbers are independent.
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const hash=code=>createHash('sha256').update(code).digest('hex')
const shared={version:'1.0.0',rules:'Banana & Dizzy',fingerprint:'44324dd43728cb801a621cc48e7acc247242228232c223899a31501f67c8d73f'}
const development={version:'1.1.0-dev',rules:'Honey & Slow',fingerprint:'5583b95198facf79dbd6cc6743d6ecd2986f0dad5264b3ead0165de657ab0447'}
function identify(code){
 const fingerprint=hash(code)
 const known=[shared,development].find(v=>v.fingerprint===fingerprint)
 return {...(known||{version:'unversioned',rules:'Unregistered rules'}),id:fingerprint.slice(0,8)}
}
function local(){
 return identify(fs.readFileSync('race.js','utf8')+'\n'+fs.readFileSync('series.js','utf8'))
}
function fromPage(html){
 const code=html.match(/<script>\n([\s\S]*?)\n<\/script>/)?.[1]
 if(!code)throw Error('Unable to identify embedded rules')
 return identify(code)
}
module.exports={local,fromPage,shared}
