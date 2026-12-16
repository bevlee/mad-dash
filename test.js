const {Race,points,track}=require('./race')
const assert=require('node:assert/strict')
const make=(ids=[0,1,2,3,4,5])=>new Race(ids,()=>.99)
let g=make(),[a,b,c,d,e,f]=g.players
assert.deepEqual(g.players.map(p=>points(6,p.i+1)),[10,7,5,3,2,1])
a.x=4;g.move(a,-2);assert.equal(a.x,4)
b.x=8;g.move(f,11);assert.equal(f.x,11)
g.move(c,7);assert(c.stun);g.turn=2;g.play(4);assert(!c.stun);assert.equal(c.x,7)
g.move(b,12);g.move(d,25);assert.equal(g.finished,2)
g.move(e,20);assert(g.over)
assert.deepEqual(g.standings().map(p=>p.score),[10,7,5,3,2,1])
g=make();g.players[1].x=7;g.play(3);assert.equal(g.players[1].x,6);assert.equal(g.players[0].x,4)
assert.equal(g.roll(),7);g.turn=2;assert.equal(g.roll(),4)
g.turn=4;g.play(6);assert.equal(g.players[0].x,4);assert.equal(g.players[2].x,1)
g=make([1,3,5,4]);g.move(g.players[0],20);g.move(g.players[1],20)
assert.deepEqual(g.standings().map(p=>p.score),[8,5,2,2])
let seed=36
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let n=2;n<=6;n++){
 let turns=0,wins=Array(6).fill(0)
 for(let i=0;i<2000;i++){
  const ids=[0,1,2,3,4,5]
  for(let j=5;j>0;j--){const k=Math.floor(rand()*(j+1));[ids[j],ids[k]]=[ids[k],ids[j]]}
  g=new Race(ids.slice(0,n),rand)
  for(let j=0;!g.over&&j<300;j++){
   let r=g.botMove()
   g.play(r)
  }
  assert(g.over);assert.equal(g.finished,Math.ceil(n/2))
  turns+=g.moves;wins[g.standings()[0].id]++
 }
 console.log(n,turns/2000,wins)
}
// Replay the demo. Five ordinary hops precede the tile bonus and group pull.
const beats=[]
const demo=new Race([0,1,2,3,4,5],()=>0,(msg,info={})=>{
 beats.push({...info,positions:demo.players.map(p=>p.x)})
})
demo.players.forEach(p=>p.x=[1,4,10,13,4,17][p.id])
demo.turn=4
demo.play(5)
const skill=beats.findIndex(b=>b.title==='Gravity')
assert.deepEqual(beats.slice(0,skill).filter(b=>b.kind==='hop').map(b=>b.positions[4]),[5,6,7,8,9,10,11,12])
assert.equal(beats[skill+1].kind,'hop')
assert.deepEqual(beats[skill+1].positions,[2,5,11,12,12,16])
assert.deepEqual(demo.players.map(p=>p.x),[4,4,8,12,12,16])
assert(demo.players[5].stun)
// A stun survives forced movement and the skip announcement. Cleanse clears it immediately.
const status=[]
const race=new Race([1,2,3],()=>0,(_,info)=>status.push([info?.kind,race.players[0].stun]))
const racer=race.current
race.move(racer,7)
race.move(racer,1)
assert(racer.stun)
race.play(5)
assert.deepEqual(status.at(-1),['skip',true])
assert(!racer.stun)
assert.equal(racer.x,8)
const {Series,highlights}=require('./series')
const series=new Series([0,1,2,3],2)
for(const order of [[0,1,2,3],[1,0,3,2]]){
 const round=new Race(order)
 round.move(round.players[0],23)
 round.move(round.players[1],20)
 assert(series.record(round))
 assert(!series.record(round))
}
assert(series.complete)
assert.deepEqual(series.results(0).map(p=>p.total),[8,5,2,2])
assert.deepEqual(series.results(1).map(p=>p.total),[8,5,4,2])
assert.deepEqual(series.results().map(p=>p.total),[13,13,4,4])
assert.deepEqual(series.results().map(p=>p.rank),[1,1,3,3])
assert(highlights(series.results()).every(p=>p.best.length>0))
assert(highlights(series.results())[2].best[0].personal)
assert.equal(demo.players[4].stats.pulled,3)
assert.equal(demo.players[4].stats.pushed,2)
assert.equal(demo.players[5].stats.stuns,1)
assert.equal(demo.players[2].stats.back,3)
// Only actual die faces count, including Dane's original roll before Take Three.
const dice=new Race([1,2,3,5],()=>0)
assert.equal(dice.roll(),2)
assert.equal(dice.current.stats.ones,1)
dice.current.stun=true
assert.equal(dice.botMove(),0)
assert.equal(dice.current.stats.rolls,1)
dice.turn=1
assert.equal(dice.roll(),4)
assert.equal(dice.current.stats.rolls,0)
dice.turn=2
dice.random=()=>.99
assert.equal(dice.roll(),6)
dice.play(3)
assert.equal(dice.players[2].stats.sixes,1)
assert.equal(dice.players[2].stats.ones,0)
const lucky=highlights([[1,1,4],[1,1,6],[6,6,6],[1]].map(([...values])=>({
 ranks:[1],scores:[1],stats:{rolls:values.length,rollSum:values.reduce((a,b)=>a+b),ones:values.filter(v=>v===1).length,sixes:values.filter(v=>v===6).length}
})))
assert(lucky[0].best[0].tied)
assert.equal(lucky[0].best[1].title,'Cold Dice')
assert.equal(lucky[2].best[0].title,'High Roller')
assert(lucky[3].best[0].personal)
for(let face=1;face<=6;face++){
 const normal=new Race([0,1],()=>(face-.5)/6)
 assert.equal(normal.roll(),face)
 assert.equal(normal.current.stats.rollSum,face)
}

// A player's palette slot follows them through seat rotations, even in a mirror match.
const mirror=new Race(Array(6).fill(1),()=>0)
assert.equal(new Set(mirror.players.map(p=>p.id)).size,6)
assert.equal(new Set(mirror.players.map(p=>p.name)).size,6)
for(let i=0;i<6;i++){
 mirror.turn=i
 assert.equal(mirror.roll(),2)
}
const season=new Series(mirror.players.map(p=>p.id),2)
for(const p of mirror.players.slice(0,3))mirror.move(p,20)
assert(season.record(mirror))
assert(!season.record(mirror))
const reverse=new Race([...mirror.players].reverse())
for(const p of reverse.players.slice(0,3))reverse.move(p,20)
assert(season.record(reverse))
assert.deepEqual(season.results().map(p=>p.total),[12,12,9,9,7,7])
for(const p of season.results()){
 assert.equal(p.character,1)
 assert.equal(p.name,mirror.players.find(q=>q.id===p.id).name)
}


for(const x of [3,8,13,17]){
 const plain=new Race([2,1])
 plain.move(plain.current,x)
 assert.equal(track[x],undefined)
 assert.equal(plain.current.x,x)
 assert(!plain.current.stun)
 assert(!('bag' in plain.current))
}
const debugRace=new Race([0,0,1],()=>.2)
const subject=debugRace.players[1]
subject.x=10
const push={target:subject.id,command:'back',tiles:3}
for(const tiles of [-1,0,1.2,Infinity,'3'])assert(!debugRace.debug({...push,tiles}))
assert(debugRace.debug(push))
assert.equal(subject.x,7)
assert(subject.stun)
assert(debugRace.debug({...push,tiles:1000}))
assert.equal(subject.x,0)
assert.equal(debugRace.moves,0)
assert(!debugRace.debug(push))
