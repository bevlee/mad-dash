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

// Sting must show the shared tile before the two-tile push begins.
{
 const calls=[]
 const previewSource=fs.readFileSync('skill-preview.js','utf8')
 const animate=vm.runInNewContext(previewSource.slice(previewSource.indexOf('function animateAbility('))+'\nanimateAbility',
  {hopAnimation,hopDuration,stepDuration:require('./race').stepDuration,reducedMotion:()=>false})
 const element=name=>({animate:(frames,options)=>calls.push({name,frames,...options})})
 for(const stride of [32,36]){
  calls.length=0
  const track={
   querySelector:element,getAnimations:()=>[],hasAttribute:key=>key==='data-sting',dataset:{steps:'2'},
   querySelectorAll:()=>[0,1,2].map(i=>({...element(i),getBoundingClientRect:()=>({left:i*stride})}))
  }
  animate({querySelector:()=>track})
  const arrival=calls.find(c=>c.name==='.caster svg'),push=calls.find(c=>c.name==='.mover svg')
  assert(arrival.frames[0].transform.startsWith('translate(-'+stride+'px,10px)'))
  assert.match(arrival.frames.at(-1).transform,/translate\(0px,0px\)/)
  assert.equal(push.fill,'backwards')
  assert(push.delay>arrival.delay+arrival.duration)
  assert(push.frames[0].transform.startsWith('translate('+2*stride+'px,'))
 }
}

// Check the illustrated moves independently of CSS and the current race.
{
 const js=fs.readFileSync('skill-preview.js','utf8')
 const routes=vm.runInNewContext(js.slice(js.indexOf('const previewRoutes='),js.indexOf('function routeExample('))+';previewRoutes')
 for(const [id,route] of Object.entries(routes)){
  for(const path of [route.actor,route.other].filter(Boolean)){
   assert.equal(path.length,route.actor.length)
   assert(path.every((tile,i)=>tile>=0&&tile<route.count&&(!i||Math.abs(tile-path[i-1])<=1)),id)
  }
 }
 const {7:seal,8:pig,9:donkey,19:pouch,21:bounce}=routes
 const {1:dog,10:elephant,16:cat,17:hedgehog,18:bat}=routes
 assert.equal(cat.other[cat.impact],cat.actor[0]-1)
 assert.equal(cat.actor[cat.impact+1],cat.actor[0])
 assert.equal(cat.actor.at(-1),cat.actor[0]+2)
 assert.equal(cat.other.at(-1),cat.other[cat.impact])
 assert.equal(dog.actor[dog.impact],dog.other[dog.impact])
 for(const path of [dog.actor,dog.other])assert.equal(path.at(-1),path[dog.impact]+2)
 assert.equal(elephant.other.at(-2),elephant.other[0]+1)
 assert.equal(elephant.actor.at(-1),elephant.actor[elephant.impact]+1)
 assert.equal(hedgehog.other.at(-1),hedgehog.mark-1)
 assert(bat.other[bat.impact]>bat.actor[bat.impact])
 assert.equal(bat.actor.at(-1),bat.actor[0]+1)
 assert(seal.actor[seal.impact]>seal.other[seal.impact])
 assert.equal(seal.actor.at(-1)-seal.actor[seal.impact],2)
 assert.equal(seal.other.at(-1)-seal.other[0],-1)
 assert.equal(donkey.actor[donkey.impact]-donkey.actor[0],1)
 assert.equal(donkey.other.at(-1)-donkey.other[0],-3)
 for(const [example,bonus] of [[pig,3],[pouch,3],[bounce,2]]){
  assert.equal(example.actor[example.impact],example.mark)
  assert.equal(example.actor.at(-1)-example.mark,bonus)
 }
}
