const assert=require('node:assert/strict')
const vm=require('node:vm')
const ts=require('typescript')
const fs=require('node:fs')
const source=['session.ts','movement.ts'].map(file=>fs.readFileSync(file,'utf8')).join('\n')
const {RoomSession,hopAnimation,hopDuration}=vm.runInNewContext(
 ts.transpile(source,{target:ts.ScriptTarget.ES2022})+';({RoomSession,hopAnimation,hopDuration})')

const room=new RoomSession()
const state={roundId:42,busy:false,game:{over:false},deadline:100}
room.connection='connected'
assert.equal(room.beginRoll(),false)
room.sync(state)
assert.equal(room.deadline,100)
assert.equal(room.beginRoll(),true)
assert.equal(room.beginRoll(),false)
assert.equal(room.deadline,undefined)
room.sync({...state,busy:true,game:{over:true}})
assert.equal(room.busy,true)
room.connection='retrying'
assert.equal(room.roundId,42)
assert.equal(room.canResume,true)
room.connection='handoff'
assert.equal(room.canResume,false)
room.connection='connected'
assert.equal(room.unlock(200),true)
assert.equal(room.deadline,200)
room.sync({...state,game:{over:true}})
assert.equal(room.unlock(300),false)
assert.equal(room.beginRoll(),false)
room.lobby()
assert.equal(room.roundId,undefined)
assert.equal(room.unlock(400),false)
room.connection='closed'
assert.equal(room.canResume,false)

const board=hopAnimation({kind:'board',dx:-40,dy:0,height:13,scale:1})
const preview=hopAnimation({kind:'preview',dx:-40,steps:1,beat:720})
assert.equal(board.duration,preview.duration)
assert.deepEqual(board.frames.map(f=>f.offset),preview.frames.map(f=>f.offset))
const push=hopAnimation({kind:'preview',dx:40,steps:2,beat:720})
assert.equal(push.duration,720+hopDuration)
assert.match(push.frames[0].transform,/translate\(80px,/)
assert.match(push.frames[board.frames.length].transform,/translate\(40px,/)
assert.match(push.frames.at(-1).transform,/translate\(0px,0px\)/)
assert.equal(push.frames.at(-1).offset,1)
