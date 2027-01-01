const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
assert.notEqual(require('../game-version').local().version,'unversioned','Register the current rules in version.json before distributing')
const app='mobile/ios/App/App'
const config=require('../mobile/capacitor.config.json')
const installed=JSON.parse(fs.readFileSync(app+'/capacitor.config.json'))
assert.equal(installed.appId,config.appId)
assert.deepEqual(installed.server,config.server)
assert.ok(!installed.server.url,'Release builds must use local game assets')
const digest=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
const expected=digest('mobile/www/index.html')
assert.equal(digest(app+'/public/index.html'),expected,'Capacitor copy is stale')
assert.equal(digest('index.html'),expected,'Web build is stale. Run npm run build and review the changes.')
console.log('Web and bundled iOS game match:',expected)
for(const plugin of ['AppPlugin','HapticsPlugin','SharePlugin']){
 assert.ok(installed.packageClassList?.includes(plugin),'Missing native plugin '+plugin)
}
