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
