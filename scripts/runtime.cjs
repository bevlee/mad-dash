// Mount immutable release chunks in one namespace. The existing image supplies Node.
const fs=require('node:fs')
const [environment,revision,image,...chunks]=process.argv.slice(2)
if(!['development','production'].includes(environment)||!image.includes('@sha256:')||!chunks.length)throw Error('Invalid release')
const manifest=JSON.parse(fs.readFileSync(0))
const pod=manifest.spec.template.spec
const app=pod.containers.find(c=>c.name==='game')
app.image=image
app.env=[{name:'GAME_ENV',value:environment},{name:'GAME_REVISION',value:revision}]
pod.volumes.push({name:'bundle',projected:{sources:chunks.map(name=>({configMap:{name}}))}})
app.volumeMounts.push({name:'bundle',mountPath:'/bundle',readOnly:true})
app.command=['/bin/sh','-ec','cd /tmp && cat /bundle/part-* | tar xzf - && exec node server.js']
console.log(JSON.stringify(manifest))
