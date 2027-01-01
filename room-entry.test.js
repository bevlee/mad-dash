const assert=require('node:assert/strict')
const vm=require('node:vm')
const ts=require('typescript')
const source=require('node:fs').readFileSync('room-entry.ts','utf8')
const enter=vm.runInNewContext(ts.transpile(source,{target:ts.ScriptTarget.ES2022})+';roomEntry')
const player={name:'Sam',character:1}
const settings={format:'single',board:{1:'box'},items:{enabled:true,selected:['Honey']}}
const request=(mode,code='BCDF',token,name=player.name)=>structuredClone(enter(mode,{...player,name},settings,code,token))
assert.deepEqual(request(0,'',undefined,''),{type:'solo'})
assert.deepEqual(request(1,'BCDF','old'),{type:'create',...player,...settings})
assert.deepEqual(request(2),{type:'join',code:'BCDF',...player})
assert.deepEqual(request(2,'BCDF','saved'),{type:'resume',code:'BCDF',token:'saved'})
assert.equal(request(2,'ABCD','saved').field,'code')
assert.equal(request(2,'BCDF',undefined,'').field,'nick')
assert.equal(request(1,'',undefined,'🐢'.repeat(24)).type,'create')
assert.equal(request(1,'',undefined,'🐢'.repeat(25)).field,'nick')

const values=new Map()
const browser={
 get localStorage(){throw Error('Storage blocked')},
 sessionStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
}
const {remember,stored,forgetRoom}=vm.runInNewContext(ts.transpile(source)+';({remember,stored,forgetRoom})',{window:browser,sessionStorage:browser.sessionStorage})
remember('seat-BCDF','token')
remember('lastRoom','BCDF')
assert.equal(stored('seat-BCDF'),'token')
forgetRoom('BCDF')
assert.equal(stored('seat-BCDF'),undefined)
assert.equal(stored('lastRoom'),undefined)
