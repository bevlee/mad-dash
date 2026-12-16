const {Race,points}=require('./race')
const assert=require('node:assert/strict')
const make=(ids=[0,1,2,3,4,5])=>new Race(ids,()=>.99)
let g=make(),[a,b,c,d,e,f]=g.players
assert.deepEqual(g.players.map(p=>points(6,p.i+1)),[10,7,5,3,2,1])
a.x=4;g.move(a,-2);assert.equal(a.x,4);assert.equal(a.bag.length,2)
g.move(a,-1);assert.equal(a.bag.length,2)
assert.equal(a.bag.includes('Catch up'),false)
g.draw(f);assert.equal(f.bag[0],'Catch up')
b.x=8;g.move(f,11);assert.equal(f.x,11)
g.move(c,7);assert(c.stun);g.turn=2;g.play(4);assert(!c.stun);assert.equal(c.x,7)
g.move(b,12);g.move(d,25);assert.equal(g.finished,2)
a.bag=['Leader stun'];g.use(a,0);assert(f.stun)
g.move(e,20);assert(g.over)
assert.deepEqual(g.standings().map(p=>p.score),[10,7,5,3,2,1])
g=make();g.players[1].x=7;g.play(3);assert.equal(g.players[1].x,6);assert.equal(g.players[0].x,4)
assert.equal(g.roll(),7);g.turn=2;assert.equal(g.roll(),4)
g.turn=4;g.play(6);assert.equal(g.players[0].x,4);assert.equal(g.players[2].x,1)
g=make([1,3,5,4]);g.move(g.players[0],20);g.move(g.players[1],20)
assert.deepEqual(g.standings().map(p=>p.score),[8,5,2,2])
g=make([3,1]);g.current.bag=['Power up'];g.use(g.current,0)
assert.equal(g.roll(),7);g.play(3);assert.equal(g.players[0].power,2)
g=make([2,1,3,4]);c=g.current;c.x=6;g.draw(c)
assert.deepEqual(c.bag,['Cleanse'])
g.use(c,0);assert.equal(c.bag.length,1);assert.equal(g.botItem(c),-1)
g.move(c,1);assert(c.stun);assert.equal(g.botItem(c),0)
g.use(c,0);assert(!c.stun);assert.equal(c.bag.length,0)
g.play(3);assert.equal(c.x,10)
let seed=36
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let n=2;n<=6;n++){
 let turns=0,wins=Array(6).fill(0)
 for(let i=0;i<2000;i++){
  const ids=[0,1,2,3,4,5]
  for(let j=5;j>0;j--){const k=Math.floor(rand()*(j+1));[ids[j],ids[k]]=[ids[k],ids[j]]}
  g=new Race(ids.slice(0,n),rand)
  for(let j=0;!g.over&&j<300;j++){
   const p=g.current
   const k=g.botItem(p)
   if(k>=0){g.use(p,k);if(p.place)g.advance();continue}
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
race.stun(racer,'Leader stun')
racer.bag=['Cleanse']
race.use(racer,0)
assert.deepEqual(status.at(-1),['clear',false])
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
dice.current.power=1
assert.equal(dice.roll(),3)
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
mirror.current.bag.push('Boost')
assert.equal(mirror.players[0].bag.length,0)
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

// Three equal item dice resolve in order, even behind an existing peel.
const throws=[]
const bananas=new Race([1,2,4],()=>.2,(_,event)=>throws.push(event))
const [bob,charlie,edward]=bananas.players
bob.x=12;bob.bag=['Banana'];bob.power=3
bananas.peels=[10]
bananas.use(bob,0)
assert.deepEqual(throws[0].dice,[2,2,2])
assert.deepEqual(throws.filter(e=>e.bounce).map(e=>e.to),[10,10,9,10,9,8])
assert.deepEqual(bananas.peels,[10,9,8,7])
assert.equal(bob.power,3)
assert.equal(bob.stats.rolls,0)
assert.equal(bob.bag.length,0)
bananas.move(charlie,9)
assert(charlie.stun)
assert.equal(charlie.x,12) // +3 still applies, crossing 7, 8 and 10 is safe
assert.deepEqual(bananas.peels,[10,8,7])
bananas.move(edward,7)
assert.equal(edward.stats.stuns,1)
assert.equal(throws.filter(e=>e.kind==='stun').length,2)
assert.deepEqual(bananas.peels,[10,8])
const edge=new Race([2,1],()=>0)
edge.current.x=19
edge.peels=Array.from({length:18},(_,i)=>i+1)
edge.current.bag=['Banana']
edge.use(edge.current,0)
assert.equal(edge.peels.length,19)
assert.equal(edge.peels.at(-1),0)
edge.peels=[];edge.current.x=2;edge.current.bag=['Banana']
edge.use(edge.current,0)
assert.deepEqual(edge.peels,[1,0])
edge.current.x=0;edge.current.bag=['Banana']
edge.use(edge.current,0)
assert.deepEqual(edge.peels,[1,0])

// Overshoots stop at Start. Only a second peel on Start falls off.
const landings=[]
const overshoot=new Race([2,1],()=>.99,(_,event)=>{
 if(event.kind==='peel')landings.push([event.to,event.fellOff])
})
overshoot.current.x=2
overshoot.throwBananas(overshoot.current)
assert.deepEqual(landings,[[0,false],[0,true],[0,true]])
assert.deepEqual(overshoot.peels,[0])
assert(!overshoot.players[1].stun)
overshoot.move(overshoot.current,-4)
assert(overshoot.current.stun)
assert.deepEqual(overshoot.peels,[])
overshoot.current.x=6
overshoot.throwBananas(overshoot.current)
assert.deepEqual(overshoot.peels,[0])

const debugRace=new Race([0,0,1],()=>.2)
const subject=debugRace.players[1]
const gift={target:subject.id,command:'give',item:'Banana'}
assert(debugRace.debug(gift))
assert(debugRace.debug(gift))
assert(!debugRace.debug({...gift,item:'Boost'}))
assert(debugRace.debug({...gift,item:'Boost',slot:1}))
assert(!debugRace.debug({...gift,item:'fake',slot:0}))
assert.deepEqual(subject.bag,['Banana','Boost'])
assert.deepEqual(debugRace.current.bag,[])
subject.x=10;subject.bag=[]
const push={target:subject.id,command:'back',tiles:3}
for(const tiles of [-1,0,1.2,Infinity,'3'])assert(!debugRace.debug({...push,tiles}))
assert(debugRace.debug(push))
assert.equal(subject.x,7)
assert(subject.stun)
assert.equal(subject.bag.length,1)
assert(debugRace.debug({...push,tiles:1000}))
assert.equal(subject.x,0)
assert.equal(debugRace.moves,0)
assert(!debugRace.debug(push))

// An interrupt starts immediately, then the suspended action continues on the new board.
const {Playback}=require('./race')
function interruptRace(){
 const events=[],steps=new Playback()
 const race=new Race([2,1],()=>.2,(_,info)=>events.push(info))
 const [mover,other]=race.players
 assert(steps.start(race.playSteps(4)))
 assert.equal(mover.x,1)
 return {race,steps,events,mover,other}
}
{
 const {race,steps,mover,other,events}=interruptRace()
 other.x=6;other.bag=['Banana']
 steps.start(race.useSteps(other,0))
 assert.equal(events.at(-1).kind,'banana')
 assert.equal(mover.x,1)
 while(steps.resume()){}
 assert.equal(mover.x,4)
 assert(mover.stun)
 assert.deepEqual(race.peels,[3,2])
 assert.equal(race.current,other)
 assert.equal(race.moves,1)
}
{
 const {race,steps,mover,other}=interruptRace()
 mover.bag=['Cleanse','Power up'];other.bag=['Leader stun']
 steps.start(race.useSteps(other,0))
 assert(mover.stun)
 steps.start(race.useSteps(mover,0))
 assert(!mover.stun)
 steps.start(race.useSteps(mover,0))
 assert.equal(mover.power,3)
 while(steps.resume()){}
 assert(!mover.stun)
 assert.equal(mover.power,3)
 assert.equal(mover.x,4)
}
for(const [item,position] of [['Boost',7],['Catch up',12]]){
 const {race,steps,mover,other}=interruptRace()
 mover.bag=[item]
 steps.start(race.useSteps(mover,0))
 while(steps.resume()){}
 assert.equal(mover.x,position)
 assert.equal(race.current,other)
 assert.equal(race.moves,1)
}
{
 const {race,steps,mover,other}=interruptRace()
 other.x=18;other.bag=['Boost']
 steps.start(race.useSteps(other,0))
 while(steps.resume()){}
 assert(race.over)
 assert.equal(other.place,1)
 assert.equal(mover.x,1)
}
