// @ts-check
// A successful socket connection alone cannot detect incompatible race snapshots.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
async function main(){
 const base=new URL(process.argv[2]||'https://race.bevsoft.com')
 const response=await fetch(base,{cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error('Could not load game: HTTP '+response.status)
 const web=await response.text()
 const app=fs.readFileSync('mobile/ios/App/App/public/index.html','utf8')
 for(const name of ['race.js','series.js']){
  const source=fs.readFileSync(name,'utf8')
  if(!app.includes(source))throw Error('Sync iOS before testing '+name)
  if(!web.includes(source))throw Error('Live '+name+' differs from the iOS build. Verify compatibility before distribution.')
 }
 console.log('Live browser and iOS race and series code match.')
 execFileSync(process.execPath,[require.resolve('./check-multiplayer.cjs'),base.origin],{stdio:'inherit'})
}
main().catch(err=>{console.error(err.message);process.exitCode=1})
