// @ts-check
// Increment the wire revision for incompatible changes outside race.js and series.js.
const fs=require('node:fs')
const rules=require('node:crypto').createHash('sha256')
for(const file of ['race.js','series.js'])rules.update(fs.readFileSync(__dirname+'/'+file)).update('\0')
const protocol='1-'+rules.digest('hex').slice(0,16)
/** @typedef {Record<'development'|'production',Record<string, boolean>>} Flags */
/** @type {Flags} */
const config=require('./features.json')
// Only these original items predate capability negotiation. Never add new items here.
const baseline=['Boost','Power up','Cleanse','Grounded','Catch up','Feather','Backstep','Bubble']
/** @param {string} name @param {string} environment @param {Flags} settings */
function flagValue(name,environment,settings){
 if(environment!=='development'&&environment!=='production')throw Error('Invalid game environment')
 const flags=settings[environment]
 if(!flags||typeof flags!=='object'||Array.isArray(flags))throw Error('Invalid feature configuration')
 if(!Object.hasOwn(flags,name))return environment==='development'
 if(typeof flags[name]!=='boolean')throw Error('Invalid feature flag '+name)
 return flags[name]
}
/** @param {string} name */
function featureEnabled(name,environment=process.env.GAME_ENV||'production',settings=config){
 return flagValue(name,environment,settings)
}
for(const env of /** @type {const} */ (['development','production'])){
 for(const name of Object.keys(config[env]))featureEnabled(name,env)
}
/** @param {string[]} names */
function policy(names,settings=config){
 const features=names.filter(name=>!baseline.includes(name))
 const client={protocol,features}
 /** @param {string} env */
 const enabled=env=>features.filter(name=>featureEnabled(name,env,settings))
 return {client,enabled}
}
/** @param {{enabled:boolean,selected:string[]}} items
 * @param {{bot?:boolean,features?:string[]}[]} members @param {string[]} allowed */
function effective(items,members,allowed){
 const selected=items.selected.filter(name=>baseline.includes(name)||
  allowed.includes(name)&&members.every(m=>m.bot||m.features?.includes(name)))
 return {enabled:items.enabled&&selected.length>0,selected}
}
function clientScript(settings=config){
 const data=JSON.stringify(settings).replaceAll('<','\\u003c')
 return `
const gameEnvironment=['dev.race.bevsoft.com','dev.maddash.bevsoft.com','localhost','127.0.0.1','[::1]'].includes(location.hostname)?'development':'production'
const featureEnabled=(name)=>flagValue(name,gameEnvironment,gameFlags)
const gameFlags=${data}
${flagValue}
const originalItems=${JSON.stringify(baseline)}
for(let i=itemNames.length-1;i>=0;i--){
 if(!originalItems.includes(itemNames[i])&&!featureEnabled(itemNames[i]))itemNames.splice(i,1)
}
`
}
module.exports={...policy(require('./race').itemNames),effective,featureEnabled,policy,clientScript}
