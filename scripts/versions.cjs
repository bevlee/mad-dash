const fs=require('node:fs')
const {local,fromPage,shared}=require('../game-version')
function print(name,game){
 console.log(name.padEnd(20),game.version,game.rules,game.id||game.fingerprint.slice(0,8))
}
async function main(){
 print('Latest shared',shared)
 print('Source',local())
 for(const [name,path] of [['Web bundle','index.html'],['iOS bundle','mobile/ios/App/App/public/index.html']]){
  if(fs.existsSync(path))print(name,fromPage(fs.readFileSync(path,'utf8')))
  else console.log(name,'not built')
 }
 const response=await fetch('https://race.bevsoft.com/',{signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error('Live version unavailable: HTTP '+response.status)
 print('Live web',fromPage(await response.text()))
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
