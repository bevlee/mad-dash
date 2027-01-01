// @ts-check
// Shared labels identify a tested ruleset. Native build numbers are independent.
const {createHash}=require('node:crypto')
const fs=require('node:fs')
/** @param {string} code */
const hash=code=>createHash('sha256').update(code).digest('hex')
const {shared,development}=require('./version.json')
/** @param {string} code */
function identify(code){
 const fingerprint=hash(code)
 const known=[shared,development].find(v=>v.fingerprint===fingerprint)
 return {...(known||{version:'unversioned',rules:'Unregistered rules'}),id:fingerprint.slice(0,8)}
}
function local(){
 return identify(fs.readFileSync('race.js','utf8')+'\n'+fs.readFileSync('series.js','utf8'))
}
/** @param {string} html */
function fromPage(html){
 const code=html.match(/<script>\n([\s\S]*?)\n<\/script>/)?.[1]
 if(!code)throw Error('Unable to identify embedded rules')
 return identify(code)
}
module.exports={local,fromPage,shared}
