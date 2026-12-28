// Increment the wire revision for incompatible changes outside race.js and series.js.
const fs=require('node:fs')
const rules=require('node:crypto').createHash('sha256')
for(const file of ['race.js','series.js'])rules.update(fs.readFileSync(__dirname+'/'+file)).update('\0')
const protocol='1-'+rules.digest('hex').slice(0,16)
const features=['Honey','Reroll']
const client={protocol,features}
function enabled(env){
 const config=require('./features.json')[env]
 if(!config||features.some(name=>typeof config[name]!=='boolean'))throw Error('Invalid feature configuration')
 return features.filter(name=>config[name])
}
function effective(items,members,allowed){
 const selected=items.selected.filter(name=>!features.includes(name)||
  allowed.includes(name)&&members.every(m=>m.bot||m.features?.includes(name)))
 return {enabled:items.enabled&&selected.length>0,selected}
}
module.exports={client,enabled,effective}
