const assert=require('node:assert/strict')
const vm=require('node:vm')
const {policy,effective,clientScript,featureEnabled}=require('./protocol')
const settings={development:{},production:{Honey:true}}
const selected=['Boost','Honey','Lightning']
const {client,enabled}=policy(selected,settings)
assert.deepEqual(client.features,['Honey','Lightning'])
const pool=(env,members)=>effective({enabled:true,selected},members,enabled(env)).selected
assert.deepEqual(pool('development',[client]),selected)
assert.deepEqual(pool('production',[client]),['Boost','Honey'])
assert.deepEqual(pool('development',[client,{features:['Honey']}]),['Boost','Honey'])
assert.deepEqual(pool('development',[client,{bot:true}]),selected)
assert.deepEqual(effective({enabled:true,selected:['Unlisted']},[client],[]).selected,[])
function browser(hostname){
 const context={location:{hostname},itemNames:selected.slice()}
 vm.runInNewContext(clientScript(settings)+';globalThis.ui=featureEnabled("New mode")',context)
 return [context.itemNames,context.ui]
}
for(const host of ['dev.race.bevsoft.com','dev.maddash.bevsoft.com','localhost'])assert.deepEqual(browser(host),[selected,true])
for(const host of ['race.bevsoft.com','maddash.bevsoft.com','other'])assert.deepEqual(browser(host),[['Boost','Honey'],false])
settings.production.Lightning=true
settings.production['New mode']=true
assert.deepEqual(browser('race.bevsoft.com'),[selected,true])
assert.deepEqual(pool('production',[client]),selected)
assert.deepEqual(pool('production',[client,{features:['Honey']}]),['Boost','Honey'])
settings.development.Lightning=false
assert.deepEqual(pool('development',[client]),['Boost','Honey'])
assert.throws(()=>featureEnabled('Lightning','production',{production:{Lightning:'true'}}))
console.log('Development defaults, explicit release, mixed clients and browser/iOS flags passed')

// Apply the same startup policy as the server in an isolated engine.
for(const env of ['development','production']){
 const source=require('node:fs').readFileSync('race.js','utf8')
 const {Race,removeGroupMoves}=vm.runInNewContext(source+';({Race,removeGroupMoves})')
 const removed=featureEnabled('remove-group-moves',env)
 if(removed)removeGroupMoves()
 for(const character of [0,4,10]){
  const race=new Race([{id:0,character},{id:1,character:1}],Math.random,undefined,{}, {})
  race.players[1].x=5
  race.play(3)
  const [actor,rival]=race.players
  assert.equal(actor.x,character===4&&!removed?4:3)
  assert.equal(rival.x,character===10?3:removed?5:4)
 }
}

const {playableIds,racers,maxPlayers}=require('./race')
const available=env=>playableIds(name=>featureEnabled(name,env))
assert.deepEqual(available('development'),[1,2,3,5,7,8,9,10,11,12,13,14,15,16])
assert.ok(available('development').length>=maxPlayers)
assert.deepEqual(available('production'),racers.map((_,id)=>id))
