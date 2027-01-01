const {Race,points,track,flippedRoll}=require('./race')
const assert=require('node:assert/strict')
const make=(ids=[0,1,2,3,4,5])=>new Race(ids,()=>.99)
let g=make(),[a,b,c,d,e,f]=g.players
assert.deepEqual(g.players.map(p=>points(6,p.i+1)),[10,7,5,3,2,1])
a.x=4;g.move(a,-2);assert.equal(a.x,4)
b.x=8;g.move(f,11);assert.equal(f.x,12) // Back to Dog, leap to 9, then take the +3.
g.move(c,7);assert(c.slowed);g.turn=2;g.play(3);assert(!c.slowed);assert.equal(c.x,8)
g.move(b,12);g.move(d,25);assert.equal(g.finished,2)
g.move(e,20);assert(g.over)
assert.deepEqual(g.standings().map(p=>p.score),[10,7,5,3,2,1])
g=make();g.players[1].x=7;g.play(3);assert.equal(g.players[1].x,6);assert.equal(g.players[0].x,3)
assert.equal(g.roll(),7);g.turn=2;assert.equal(g.roll(),6)
g.turn=4;g.play(6);assert.equal(g.players[0].x,4);assert.equal(g.players[2].x,1)
g=make([1,3,5,4]);g.move(g.players[0],20);g.move(g.players[1],20)
assert.deepEqual(g.standings().map(p=>p.score),[8,5,2,2])
// Absolute progress crosses the same physical line twice.
{
 const race=new Race([1,2],()=>0,undefined,{enabled:true},{2:2,5:'box',8:'slowed',10:{to:17}},true)
 const [a,b]=race.players
 race.move(a,20)
 assert.equal(a.place,0)
 assert.equal(race.space(a.x),0)
 race.move(a,-1)
 assert.equal(a.x,19)
 race.move(a,3)
 assert.equal(a.x,24)
 race.move(a,4)
 assert(a.slowed&&a.bag.length===1)
 race.move(b,18)
 assert.equal(race.active()[0],a)
 race.move(a,2)
 assert.equal(a.x,37)
 race.move(a,6)
 assert.equal(a.x,40)
 assert.equal(a.place,1)
 assert(race.over)
 const frog=new Race([5,1],()=>0,undefined,undefined,{},true)
 frog.players[1].x=1
 frog.move(frog.current,21)
 assert.equal(frog.current.x,22)
}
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
assert.deepEqual(demo.players.map(p=>p.x),[4,4,8,12,15,16])
assert(demo.players[5].slowed)
// Forced movement leaves Slowed pending until the next turn move.
const status=[]
const race=new Race([1,2,3],()=>0,(_,info)=>status.push([info?.kind,race.players[0].slowed]),undefined,{7:'mud'})
const racer=race.current
race.move(racer,7)
race.move(racer,1)
assert(racer.slowed)
status.length=0
race.play(5)
assert.deepEqual(status.filter(([kind])=>kind==='hop'),[['hop',0],['hop',0],['hop',0]])
assert.equal(racer.stats.dizzyLoss,2)
assert(!racer.slowed)
assert.equal(racer.x,11)
// The die stays raw for awards. Apply bonuses first and clamp the move,
// including fixed moves, without changing any subsequent board effects.
for(const [character,die,power,base,expected] of [
 [3,1,0,1,1],[3,6,0,6,3],[1,6,1,8,5],[2,1,0,1,1],[2,4,1,5,2]
]){
 const frames=[]
 const testRace=new Race([character,4],()=>(die-.5)/6,(_,event)=>frames.push(event))
 const p=testRace.current
 testRace.applySlowed(p);testRace.applySlowed(p)
 p.power=power
 const roll=testRace.roll()
 assert.equal(roll,base)
 testRace.play(roll,{})
 const result=frames.find(f=>f.kind==='result')
 assert.equal(result.d,expected)
 assert.equal(result.raw,die)
 assert.equal(p.stats.dizzyHits,1)
 assert.equal(p.stats.dizzyLoss,base-expected)
 assert.equal(p.power,0)
 assert(!p.slowed)
 if(expected===2)assert.equal(p.x,4)
}
{
 const r=new Race([3,4],()=>.99,()=>{},{enabled:true})
 const p=r.current
 r.slowed(p,'Honey')
 p.bag.push('Boost')
 r.use(p,0)
 assert.equal(p.x,3)
 assert(p.slowed)
 const roll=r.roll()
 for(const step of r.showRollSteps(roll)){}
 assert(p.slowed)
 assert(r.debug({command:'give',target:p.id,item:'Cleanse'}))
 r.use(p,0)
 assert(!p.slowed)
 r.play(roll)
 assert.equal(p.x,12) // Full six onto +3.
}
{
 const r=make([5,2])
 const p=r.current
 r.players[1].x=1
 r.applySlowed(p)
 r.play(3)
 assert.equal(p.x,4) // Land on 1, leap to 2, then take the +2.
}
{
 const r=make([3,2])
 const p=r.current
 const turn=r.playSteps(6,{})
 turn.next()
 r.applySlowed(p)
 for(const step of turn){}
 assert.equal(p.x,6)
 assert(p.slowed) // A hit after the roll starts affects the following move.
}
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
assert(highlights(series.results()).every(p=>p.award.title))
assert(highlights(series.results())[2].award.personal)
assert.equal(demo.players[4].stats.pulled,3)
assert.equal(demo.players[4].stats.pushed,2)
assert.equal(demo.players[5].stats.dizzyHits,1)
assert.equal(demo.players[2].stats.back,3)
// Penguin chooses before rolling. The selected move never draws a die.
for(const steps of [1,2,3,4]){
 const frames=[]
 const r=new Race([2,1],()=>assert.fail('Unexpected roll'),(_,event)=>frames.push(event))
 const p=r.current
 for(const invalid of [0,-1,5,1.5,'2',null])assert.equal(r.steady(invalid),null)
 r.play(r.steady(steps),{fixed:true})
 assert.equal(frames[0].kind,'result')
 assert.equal(frames[0].raw,null)
 assert.equal(frames[0].chosen,steps)
 assert.equal(frames[0].d,steps)
 assert.equal(p.x,steps===2?4:steps)
 assert.equal(p.stats.rolls,0)
 assert.equal(r.steady(2),null)
}
{
 const frames=[]
 const r=new Race([2,4],Math.random,(_,event)=>frames.push(event))
 const p=r.current
 p.power=2;p.slowed=3
 assert.equal(r.steady(3),4)
 r.play(r.steady(3),{fixed:true})
 assert.equal(frames[0].chosen,3)
 assert.equal(frames[0].base,4)
 assert.equal(frames[0].d,1)
 assert.equal(p.x,1)
 assert.equal(p.power,1)
 assert(!p.slowed)
}
// Only actual die faces count, including Raccoon's original roll before Sneaky Flip.
const dice=new Race([1,2,3,5],()=>0)
assert.equal(dice.roll(),2)
assert.equal(dice.current.stats.ones,1)
dice.current.slowed=3
assert.equal(dice.botMove(),2)
assert.equal(dice.current.stats.rolls,2)
dice.turn=1
assert.equal(dice.roll(),1)
assert.equal(dice.current.stats.rolls,1)
dice.turn=2
dice.random=()=>.99
assert.equal(dice.roll(),6)
dice.play(flippedRoll(dice.current))
assert.equal(dice.players[2].stats.sixes,1)
assert.equal(dice.players[2].stats.ones,0)
const lucky=highlights([[1,1,4],[1,1,6],[6,6,6],[1]].map(([...values])=>({
 ranks:[1],scores:[1],stats:{rolls:values.length,rollSum:values.reduce((a,b)=>a+b),ones:values.filter(v=>v===1).length,sixes:values.filter(v=>v===6).length}
})))
assert.equal(lucky[0].award.title,'Small Steps')
assert.equal(lucky[1].award.title,'Low Roller')
assert.equal(lucky[1].award.detail,'Rolled a 1 twice')
assert(lucky.every(p=>!('records' in p)))
assert.equal(lucky[2].award.title,'On a Roll')
assert(lucky[3].award.personal)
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
 assert(!plain.current.slowed)
 assert(!('bag' in plain.current))
}
const debugRace=new Race([0,0,1],()=>.2)
const subject=debugRace.players[1]
subject.x=10
const push={target:subject.id,command:'back',tiles:3}
for(const tiles of [-1,0,1.2,Infinity,'3'])assert(!debugRace.debug({...push,tiles}))
assert(debugRace.debug(push))
assert.equal(subject.x,7)
assert(subject.slowed)
assert(debugRace.debug({...push,tiles:1000}))
assert.equal(subject.x,0)
assert.equal(debugRace.moves,0)
assert(!debugRace.debug(push))

const {itemNames}=require('./race')
for(const name of itemNames){
 const game=new Race([2,1],()=>0,()=>{},{enabled:true,selected:[name]})
 assert.equal(game.tile(3),'box')
 game.current.slowed=name==='Cleanse'?3:0
 game.move(game.current,4)
 game.move(game.current,-1)
 assert.deepEqual(game.current.bag,[name])
 assert.equal(game.current.stats.pickups,1)
 assert(!game.debug({command:'give',target:game.current.id,slot:0,item:itemNames.find(n=>n!==name)}))
 game.use(game.current,0)
 assert.equal(game.current.stats.used,1)
}
{
 const game=new Race([5,2,1,4],undefined,undefined,undefined,{5:1})
 const [frog,a,b,c]=game.players
 a.x=2;b.x=3;c.x=4
 game.move(frog,2)
 assert.equal(frog.stats.leaps,3)
 assert.equal(frog.x,6) // The printed +1 still fires after the chain.
}
{
 const game=new Race([5,2],undefined,undefined,undefined,{5:-1})
 const [frog,a]=game.players
 a.x=4
 game.move(frog,4)
 assert.equal(frog.stats.leaps,1)
 assert.equal(frog.x,4) // Returning to the same racer ends this chain.
 game.move(frog,1)
 assert.equal(frog.stats.leaps,2) // A new move can use that racer again.
 assert.equal(frog.x,5)
}
const limited=new Race([2,1,4,5],()=>0,()=>{},{enabled:true,selected:['Catch up']})
limited.move(limited.current,3)
assert.deepEqual(limited.current.bag,[])
limited.draw(limited.players[3])
assert.deepEqual(limited.players[3].bag,['Catch up'])
for(const rules of [{enabled:false,selected:['Boost']},{enabled:true,selected:[]}]){
 const game=new Race([1,2],undefined,undefined,rules)
 assert.equal(game.tile(3),undefined)
 assert.equal(game.botItem(game.current),-1)
 assert(!game.debug({command:'give',target:1,item:'Boost'}))
}

// Tied records can only be revealed once. Even identical results get six titles.
function checkAwards(players){
 const before=JSON.stringify(players),stars=highlights(players)
 assert.equal(new Set(stars.map(p=>p.award.title)).size,players.length)
 for(const p of stars){
  assert.equal(typeof p.award.title,'string')
  assert(!('records' in p))
  assert(!/NaN|undefined|Infinity/.test(p.award.detail))
 }
 assert.deepEqual(stars,highlights(players))
 assert.equal(JSON.stringify(players),before)
 return stars
}
const twins=Array.from({length:6},(_,id)=>({id,ranks:[1,1,1],scores:[3,3,3],stats:{ones:3}}))
checkAwards(Array.from({length:10},(_,id)=>({id,ranks:[1],scores:[3],stats:{}})))
for(let n=7;n<=10;n++){
 const ids=Array.from({length:n},(_,id)=>id),season=new Series(ids,3)
 for(let round=0;round<3;round++){
  const race=new Race(ids,rand)
  while(!race.over&&race.moves<300)race.play(race.botMove())
  assert.equal(race.finished,Math.ceil(n/2))
  assert(season.record(race))
 }
 assert.equal(checkAwards(season.results()).length,n)
}
const tied=checkAwards(twins)
assert(tied.some(p=>p.award.title==="Like Clockwork"))
assert.equal(tied.filter(p=>p.award.personal).length,4)
checkAwards(twins.map(p=>({...p,stats:{}})))
const contested=checkAwards([{...twins[0],ranks:[1],stats:{ones:5,sixes:2}},{...twins[1],ranks:[2],stats:{ones:2}}])
assert.deepEqual(contested.map(p=>p.award.title),['High Roller','Low Roller'])
// Extra eligible records stay hidden, even for a dominant player.
const sweep=checkAwards([{...twins[0],stats:{maxChain:5,ones:4,sixes:3,used:6}}, {...twins[1],stats:{}}])
assert.equal(sweep[0].award.title,'Chaos Theory')
assert.equal(sweep[1].award.title,'Like Clockwork')
const improved=checkAwards([{...twins[0],ranks:[5,4,3],stats:{}}])
assert.equal(improved[0].award.detail,'Improved every round, from #5 to #4 to #3')
const scenic=new Series([0],1)
scenic.record({over:true,finish:20,standings:()=>[{id:0,x:20,rank:1,score:3,stats:{forward:27,back:7}}]})
assert.equal(highlights(scenic.results())[0].award.detail,'Travelled 34 tiles to finish a race · Round 1')
const swing=new Race([5,1,3,2],undefined,undefined,undefined,{4:3,7:3})
swing.players[1].x=3;swing.players[2].x=6
swing.play(3)
assert.equal(swing.players[0].stats.maxForward,10)
assert.equal(swing.players[0].stats.maxGain,2)
assert.equal(swing.players[0].stats.maxChain,3)
// Drawing level with a racer isn't an overtake.
const level=new Race([1,2],undefined,undefined,undefined,{})
level.players[1].x=3
level.play(3)
assert.equal(level.players[0].x,3)
assert.equal(level.players[0].stats.maxGain,0)
const passed=checkAwards([{...twins[0],ranks:[3,2,3],stats:{maxGain:4,ones:20}}])
assert.equal(passed[0].award.detail,'Overtook 4 players in one turn')
const regular=checkAwards([{...twins[0],ranks:[1],stats:{finishes:1}},{...twins[1],ranks:[2],stats:{finishes:0}}])
assert.equal(regular[0].award.title,'Finish Line Regular')
assert.equal(regular[1].award.title,'Best Finish')
const bounced=new Race([2,1])
bounced.current.x=8
bounced.play(3)
assert.equal(bounced.players[0].stats.maxBack,3)
assert.equal(bounced.players[0].stats.noProgress,6)
assert.equal(bounced.players[0].stats.badTiles,1)
const shove=new Race([0,1,2])
shove.players[1].x=8;shove.players[2].x=4
shove.play(1)
assert.equal(shove.players[0].stats.maxTargets,2)
assert.equal(shove.players[0].stats.hits,1)
assert.equal(shove.players[1].stats.forcedBack,1)
assert.equal(shove.players[1].stats.targeted,2)
const trap=new Race([2,1],()=>0,()=>{},{enabled:true})
trap.current.x=5;trap.current.bag=['Honey']
trap.use(trap.current,0)
trap.advance()
trap.play(4)
assert.equal(trap.players[0].stats.hits,1)
assert.equal(trap.players[1].stats.targeted,1)
const records=new Series([1,2],2)
for(const x of [16,18]){
 const close=new Race([1,2])
 close.players[1].x=x
 close.current.x=x===16?13:11
 close.play(8)
 records.record(close)
}
const [winner,runnerUp]=records.results()
assert.equal(winner.stats.maxForward,8)
assert.equal(winner.recordRounds.maxForward,2)
assert.equal(runnerUp.stats.finishGap,1)
assert.equal(runnerUp.stats.oneShort,1)
assert.equal(runnerUp.recordRounds.finishGap,2)
for(const enabled of [true,false]){
 for(let n=2;n<=6;n++){
  const ids=Array.from({length:n},(_,i)=>i)
  const series=new Series(ids,3)
  for(let i=0;i<3;i++){
   const race=new Race(ids,rand,()=>{},{enabled})
   for(let t=0;!race.over&&t<500;t++){
    const p=race.current,k=race.botItem(p)
    if(k<0)race.play(race.botMove())
    else{race.use(p,k);if(p.place)race.advance()}
   }
   assert(series.record(race))
   ids.push(ids.shift())
  }
  const stars=checkAwards(series.results())
  if(!enabled)assert(stars.every(p=>!['Quick Recovery','Treasure Hunter','Fully Equipped'].includes(p.award.title)))
 }
}

// Links only fire on landing and bypass every intervening pickup.
{
 const {classicBoard,snakesBoard,lapSnakesBoard,cleanBoard}=require('./race')
 assert.deepEqual(cleanBoard({0:1,20:-1,21:3,2:{to:4},3:{to:21},5:7,6:'junk',8:{to:1,id:'x'}}),{8:{to:1}})
 // Standard rows turn every five tiles. On laps, check both height and progress.
 assert.deepEqual(cleanBoard({4:{to:5},5:{to:9},10:{to:9},19:{to:20}}),{4:{to:5},10:{to:9}})
 assert.deepEqual(cleanBoard({4:{to:20},16:{to:20},19:-2}),{4:{to:19}})
 assert.equal(cleanBoard(undefined,true)[19],-2)
 assert.deepEqual(cleanBoard({1:{to:2},3:{to:1},4:{to:8},9:{to:13},15:{to:13},18:{to:8},19:{to:20}},true),{9:{to:13},15:{to:13},18:{to:8}})
 assert.deepEqual(cleanBoard(lapSnakesBoard,true),lapSnakesBoard)
 assert.deepEqual(cleanBoard(lapSnakesBoard),{...snakesBoard,1:{to:12},4:{to:10}})
 assert.deepEqual(cleanBoard({1:{to:11},8:{to:18}}),{1:{to:11},8:{to:18}})
 assert.deepEqual(cleanBoard({1:{to:12},4:{to:10}}),{1:{to:12},4:{to:10}})
 assert.deepEqual(cleanBoard({1:{to:10},4:{to:12}}),{1:{to:10},4:{to:12}})
 for(const x of Object.keys(classicBoard))assert.equal(snakesBoard[x],classicBoard[x])
 const events=[]
 const g=new Race([2,3],()=>0,(_,e)=>events.push(e),{enabled:true,selected:['Boost']},snakesBoard)
 const p=g.current
 g.move(p,1)
 assert.equal(p.x,10)
 assert.equal(p.stats.forward,10)
 assert.deepEqual(p.bag,[])
 assert.equal(events.filter(e=>e.kind==='hop').length,2)
 assert(events.find(e=>e.link&&e.from===1&&e.to===10))
 g.move(p,8)
 assert.equal(p.x,8)
 assert.equal(p.stats.back,10)
 assert.equal(p.stats.badTiles,1)
 assert.deepEqual(p.bag,['Boost'])
 const chain=new Race([2,3],undefined,undefined,undefined,{2:{to:10},10:{to:3},3:1,4:'slowed'})
 chain.move(chain.current,2)
 assert.equal(chain.current.x,4)
 assert(chain.current.slowed)
 const loop=new Race([2,3],undefined,undefined,undefined,{1:{to:7},7:{to:1}})
 loop.move(loop.current,1)
 assert.equal(loop.current.x,1)
 const win=new Race([2,3],undefined,undefined,undefined,{4:{to:20}})
 win.play(4)
 assert(win.over)
 const pass=new Race([2,3],undefined,undefined,undefined,snakesBoard)
 pass.play(3)
 assert.equal(pass.players[0].x,3)
}

// Double Trouble scales modifiers, never the base die, Gravity or Slowed.
{
 const frames=[]
 const race=new Race([6,1],()=>.99,(_,e)=>frames.push(e),{enabled:true},{2:3,8:-2})
 const max=race.current
 assert.equal(race.roll(),6)
 race.move(max,2)
 assert.equal(max.x,4)
 assert.deepEqual(frames.filter(e=>e.kind==='tile').map(e=>e.delta),[6,-4])
 for(const item of ['Power up','Boost']){
  race.debug({command:'give',target:max.id,item})
  race.use(max,0)
 }
 assert.equal(max.x,10)
 assert.equal(race.roll(),8)
 race.applySlowed(max)
 race.play(8)
 assert.equal(max.x,15) // 10 + 6 rolled + 2 Power up − 3 Slowed
 assert.equal(max.power,2)
 assert.equal(max.stats.dizzyLoss,3)
 const catchup=new Race([6,6],undefined,undefined,{enabled:true,selected:['Catch up']},{})
 assert.notEqual(catchup.current.id,catchup.players[1].id)
 catchup.draw(catchup.current)
 catchup.use(catchup.current,0)
 assert.equal(catchup.current.x,5)
 catchup.applySlowed(catchup.current)
 catchup.play(3)
 assert.equal(catchup.players[0].x,6)
}
{
 const race=new Race([0,4,6],undefined,undefined,{enabled:true},{})
 const [alice,edward,max]=race.players
 max.x=10
 race.play(2)
 assert.equal(max.x,8)
 race.play(3)
 assert.equal(max.x,7)
 race.debug({command:'give',target:max.id,item:'Grounded'})
 race.use(max,0)
 assert(max.grounded)
 race.play(1)
 assert(max.grounded)
 race.play(1)
 assert.equal(max.x,8)
 assert(max.grounded)
 race.play(1)
 assert.equal(max.x,8)
 assert(!max.grounded)
 assert.equal(max.stats.forcedBack,2)
 assert.equal(alice.stats.pushed,2) // Dragon on the first push and Bear on the second.
 assert.equal(edward.stats.pushed,1) // Only Dragon on the first pull.
}
for(const character of [0,4]){
 let frame
 const race=new Race([character,6],undefined,(_,e)=>frame=e,{enabled:true},{})
 const max=race.players[1]
 max.x=9
 race.debug({command:'give',target:max.id,item:'Grounded'})
 const turn=race.playSteps(3)
 while(frame.kind!==(character===0?'push':'skill'))assert(!turn.next().done)
 race.use(max,0)
 for(const step of turn){}
 assert.equal(max.x,9)
 assert.equal(max.stats.forcedBack,0)
 assert(!max.grounded)
}

for(let face=1;face<=6;face++){
 const r=new Race([3,1],()=>(face-.5)/6,undefined,undefined,{})
 const p=r.current
 assert.equal(r.roll(),face)
 assert.equal(flippedRoll(p),7-face)
 p.power=3
 assert.equal(flippedRoll(p),8-face)
 p.slowed=3
 r.play(flippedRoll(p))
 assert.equal(p.x,Math.max(1,8-face-3))
 assert.equal(p.stats.rolls,1)
 assert.equal(p.power,2)
}
{
 const r=new Race([2,1],undefined,undefined,undefined,require('./race').snakesBoard)
 r.current.x=13
 assert.equal(r.botSteady(),4)
 r.current.x=12
 assert.notEqual(r.botSteady(),2) // +1 to 15 slides back to 13.
}
for(const count of [0,1,2,3,4,5]){
 const r=new Race([4,1,1,1,1,1],undefined,undefined,undefined,{})
 const source=r.current
 source.x=10
 r.players.slice(1).forEach((p,i)=>{p.x=i<count?3:10})
 r.gravity(source)
 assert.equal(source.x,10+Math.min(3,count))
}

{
 const r=new Race([2,1],()=>0,undefined,{enabled:true,selected:['Cleanse']},{})
 const p=r.current
 r.draw(p)
 assert.deepEqual(p.bag,[])
 r.applySlowed(p)
 r.draw(p)
 assert.deepEqual(p.bag,['Cleanse'])
 r.play(r.steady(4))
 assert.deepEqual(p.bag,[])
 assert.deepEqual(p.itemIds,[])
 assert.equal(p.stats.used,0)
 assert.equal(p.x,1)
}
{
 const frames=[]
 const r=new Race([4,2,1,1,1,1],()=>0,(_,e)=>frames.push(e),{enabled:true},{})
 r.current.x=5
 r.players[1].grounded=true
 r.gravity(r.current)
 assert.deepEqual(frames.find(e=>e.kind==='hop').blocked,[2])
 assert.equal(frames.find(e=>e.kind==='gravityBonus').pulls,4)
 assert.equal(r.current.x,8)
 assert.equal(r.players[1].x,0)
}
for(const character of [0,4]){
 const frames=[]
 const r=new Race([character,1],()=>0,(_,e)=>frames.push(e),{enabled:true},{})
 r.players[1].x=5
 r.players[1].grounded=true
 r.play(2)
 assert.deepEqual(frames.find(e=>e.kind==='blocked').targets,[1])
 assert.equal(r.players[1].x,5)
 assert.equal(r.players[0].x,2)
}
{
 const frames=[]
 const r=new Race([2,1],()=>0,(_,e)=>frames.push(e),{enabled:true},{})
 r.random=()=>assert.fail('Honey must not roll')
 r.current.x=2
 r.dropHoney(r.current)
 assert.equal(frames[1].to,1)
 assert.deepEqual(r.puddles,[1])
 assert.equal(frames[1].kind,'puddle')
 assert.equal(frames.length,2)
 r.dropHoney(r.current)
 assert.deepEqual(r.puddles,[1,1])
 assert.equal(frames.at(-1).count,2)
 r.players[1].x=1
 r.land(r.players[1],new Set())
 assert.equal(r.players[1].slowed,2)
 assert.deepEqual(r.puddles,[])
 r.current.x=1
 r.dropHoney(r.current)
 r.dropHoney(r.players[1])
 assert.deepEqual(r.puddles,[0,0])
 r.players[1].x=0
 r.land(r.players[1],new Set())
 assert.equal(frames.at(-1).source,'Honey ×2')
 assert.equal(frames.at(-1).sourceId,undefined)
 assert.equal(r.players[1].slowed,4)
 assert.deepEqual(r.puddles,[])
 const count=frames.length
 r.land(r.players[1],new Set())
 assert.equal(frames.length,count)
}
{
 const fs=require('node:fs')
 const source=file=>fs.readFileSync(file,'utf8')
 const itemUI=enabled=>require('node:vm').runInNewContext(source('race.js')+'\n'+source('item-reveal.js')+'\n;({itemSummary,changeMarkup,itemDescription,classicBoard,snakesBoard})',{featureEnabled:key=>enabled&&key==='short-catch-up'})
 const ui=itemUI(false)
 const dev=itemUI(true)
 assert.equal(dev.itemDescription('Catch up',{character:6},{}),'+5 movement')
 assert.equal(dev.itemSummary('Catch up',{character:6}),'+5 movement')
 for(const board of [ui.classicBoard,{1:{to:10}},{}])
  assert.doesNotMatch(ui.itemDescription('Bubble',{},board),/snake|ladder/i)
 assert.match(ui.itemDescription('Bubble',{},ui.snakesBoard),/snake/)
 const user={id:1,character:2},max={id:0,character:6,name:'Sam'}
 assert.equal(ui.itemSummary('Power up',user),'+1 movement on your next 3 turns')
 assert.match(ui.changeMarkup(max,3),/\+3 .*Double Trouble.*×2.*= .*\+6/)
 assert.match(ui.changeMarkup(max,-3),/−3 .*Double Trouble.*×2.*= .*−6/)
 assert.match(ui.changeMarkup(user,3),/moveValue forward.*>\+3</)
 assert.equal(ui.itemSummary('Catch up',max),'+5 tiles')
 assert.equal(ui.itemSummary('Catch up',max,ui.changeMarkup),ui.changeMarkup(user,5)+' tiles')
 assert.equal(ui.itemSummary('Boost',max),'+3 × 2 → +6 tiles')
}

// Only committed rolls preview a destination. Crossing a box keeps the same route.
{
 const {movementRoute}=require('./race')
 const frames=[]
 const r=new Race([3,1],()=>.8,(_,event)=>frames.push({...event,players:structuredClone(r.players)}),{enabled:true},{3:'box'})
 for(const step of r.showRollSteps(5)){}
 assert.equal(movementRoute(frames.at(-1)),undefined)
 r.play(5,{fixed:false})
 assert.deepEqual(movementRoute(frames.filter(f=>f.kind==='result').at(-1)),{from:0,to:5})
 assert.deepEqual(movementRoute(frames.find(f=>f.kind==='pickup')),{from:0,to:5,link:false})
 const players=[{id:6,character:6,x:3}]
 assert.deepEqual(movementRoute({kind:'tile',targets:[6],players,delta:-6}),{from:3,to:0})
 assert.deepEqual(movementRoute({kind:'push',targets:[6],players}),{from:3,to:1})
 assert.deepEqual(movementRoute({kind:'tile',targets:[6],players:[{...players[0],x:11}],delta:-6}),{from:11,to:5})
 assert.deepEqual(movementRoute({kind:'item',item:'Catch up',targets:[6],players}),{from:3,to:8})
 assert.deepEqual(movementRoute({kind:'item',item:'Boost',targets:[6],players:[{...players[0],x:17}]}),{from:17,to:19})
 assert.equal(movementRoute({kind:'hop',gravity:4,ids:[6]}),undefined)
}

// New racers use automatic skills and preserve the raw die for the reveal.
{
 const rollFor=(id,raw=1)=>new Race([id,0],()=> (raw-.5)/6,()=>{},undefined,{})
 for(const [id,raw,want] of [[7,4,6],[7,3,3],[8,2,2],[9,1,4],[9,3,3],[15,5,8],[15,4,4],[16,1,3],[16,4,4],[16,5,7]]){
  const race=rollFor(id,raw)
  assert.equal(race.roll(),want)
  assert.equal(race.current.lastRoll,raw)
 }
 const pig=rollFor(8)
 pig.current.x=6
 for(const x of [4,5,6,7,8]){
  pig.players[1].x=x
  assert.equal(pig.roll(),Math.abs(x-6)>1?3:1)
 }
 const turtle=new Race([14,1],()=>.999,()=>{},{enabled:true},{})
 const t=turtle.current
 assert.equal(turtle.roll(),4)
 assert.equal(t.lastRoll,4)
 turtle.random=()=>0
 assert.equal(turtle.roll(true),1)
 turtle.play(1)
 turtle.play(1)
 turtle.move(t,2)
 assert.equal(turtle.roll(),2)
 assert.equal(turtle.roll(true),2)
 turtle.play(2)
 turtle.play(1)
 assert.equal(turtle.roll(),3)
 assert.equal(t.lastRoll,1)
 assert.equal(t.turnMoves,2)
 assert.equal(new Race([14,1],()=>0).roll(),1)
 const eagle=rollFor(11);eagle.players[1].x=3;assert.equal(eagle.roll(),3)
 const beaver=rollFor(13);assert.equal(beaver.roll(),5);assert.equal(beaver.roll(),1)
 const stampede=new Race([10,6,1,2,3],Math.random,()=>{},undefined,{})
 stampede.players.forEach((p,i)=>p.x=[0,6,7,6,8][i])
 stampede.players[3].grounded=true
 stampede.play(5)
 assert.deepEqual(stampede.players.map(p=>p.x),[5,2,5,6,8])
 const sting=rollFor(12);sting.players[1].x=4;sting.play(4)
 assert(sting.players[1].slowed)
}

{
 const frames=[]
 const r=new Race([2,6,4],()=>0,(_,e)=>frames.push(e),{enabled:true},{4:2,7:-3})
 const [p,max,ed]=r.players
 function use(q,item){q.bag=[item];r.use(q,0)}
 p.x=3
 use(p,'Feather')
 assert.equal(p.x,6)
 use(p,'Bubble')
 use(p,'Backstep')
 assert.equal(p.x,5)
 assert(p.bubble)
 r.move(p,2)
 assert.equal(p.x,7)
 assert(!p.bubble)
 r.move(p,-1)
 use(p,'Bubble')
 r.puddles.push(7)
 r.move(p,1)
 assert.equal(p.x,6) // Puddle pops Bubble, then −3 lands on +2.
 assert(!p.slowed)
 assert(!p.bubble)
 max.x=10
 use(max,'Backstep')
 assert.equal(max.x,8)
 use(max,'Feather')
 assert.equal(max.x,10)
 use(max,'Bubble')
 ed.x=6
 r.gravity(ed)
 assert.equal(max.x,10)
 assert(!max.bubble)
 use(p,'Reroll')
 r.play(r.steady(1))
 assert(p.reroll)
 r.turn=0
 r.roll()
 assert(p.retryChoice&&!p.reroll)
 r.roll(true)
 assert(!p.retryChoice)
}
{
 const rolls=[0,.8]
 const r=new Race([3,1],()=>rolls.shift(),()=>{},{enabled:true},{})
 const p=r.current
 p.bag=['Reroll']
 r.use(p,0)
 assert.equal(r.roll(),1)
 assert(p.retryChoice)
 assert.equal(r.roll(true),5)
 assert(!p.retryChoice)
 r.play(require('./race').flippedRoll(p))
 assert.equal(p.x,2)
 assert.equal(r.moves,1)
}

// Both pulled racers can act at the same landing. A defensive interrupt
// activates immediately without losing the queue or changing its order.
{
 const {Playback}=require('./race'),play=new Playback(),frames=[]
 const r=new Race([4,1,2,3],()=>0,(_,e)=>frames.push(e),{enabled:true},{})
 const [bear,dog,penguin,raccoon]=r.players
 bear.x=raccoon.x=8;dog.x=4;penguin.x=12
 for(const [p,item] of [[dog,'Feather'],[penguin,'Honey'],[raccoon,'Bubble'],[bear,'Boost']])
  r.debug({command:'give',target:p.id,item})
 play.start(r.gravitySteps(bear))
 assert(play.resume())
 assert.equal(frames.at(-1).kind,'hop')
 play.hopping=frames.at(-1).ids
 assert(!play.queueOnLanding(r,bear,0))
 assert(play.queueOnLanding(r,penguin,0))
 assert(play.queueOnLanding(r,dog,0))
 assert(!play.queueOnLanding(r,raccoon,0))
 play.start(r.useSteps(raccoon,0))
 assert(raccoon.bubble)
 assert.equal(penguin.stats.used,0)
 assert(play.resume())
 assert.equal(frames.at(-1).kind,'honey')
 assert.equal(frames.at(-1).origin,11)
 while(play.resume()){}
 assert.equal(dog.x,6)
 assert.equal(penguin.stats.used,1)
 assert.equal(dog.stats.used,1)
 assert.equal(bear.x,10)
}

{
 const r=new Race([1,2],()=>0,undefined,{enabled:true,selected:['Banana','Dizzy Leader','Slow Leader']},{2:'dizzy'})
 assert.deepEqual(r.itemPool,['Honey'])
 assert.equal(r.tile(2),'mud')
}
// Honey costs one per puddle, including for Dragon. Bonus movement
// preserves the penalty and the next committed move consumes it.
for(const stacks of [1,2,3,4]){
 const events=[]
 const r=new Race([6,2],()=>0,(_,f)=>events.push(f),{enabled:true},{})
 const [dragon,owner]=r.players
 owner.x=5;dragon.x=4
 for(let i=0;i<stacks;i++)r.dropHoney(owner)
 r.land(dragon,new Set())
 assert.equal(dragon.slowed,stacks)
 assert.equal(r.puddles.length,0)
 dragon.bag=['Feather']
 r.use(dragon,0)
 assert.equal(dragon.x,6)
 r.play(5,{})
 assert.equal(dragon.x,11-stacks)
 assert.equal(events.find(f=>f.kind==='result').slowed,stacks)
 assert.equal(dragon.slowed,0)
}
{
 const r=new Race([12,2],()=>0,undefined,{enabled:true},{4:'slowed'})
 const [scorpion,p]=r.players
 scorpion.x=5;p.x=4
 r.dropHoney(scorpion)
 r.dropHoney(scorpion)
 p.bubble=true
 r.land(p,new Set())
 assert.equal(p.bubble,false)
 assert.equal(p.slowed,2) // Bubble blocked Honey, then the tile applied.
 assert.deepEqual(r.puddles,[])
 p.bag=['Cleanse'];r.use(p,0)
 assert.equal(p.slowed,0)
 p.x=7;r.applySlowed(p,1)
 r.play(2)
 assert.equal(p.slowed,3) // Sting sets a flat penalty.
 r.play(2)
 assert.equal(p.x,8)
 assert.equal(p.slowed,0)
}

// Mud is permanent, stacks with Honey, and counts as one hit against Bubble.
{
 const r=new Race([6,2],()=>0,undefined,{enabled:true},{2:'mud'})
 const p=r.current
 r.move(p,2)
 assert.equal(p.slowed,2)
 r.play(5)
 assert.equal(p.x,5)
 assert.equal(p.slowed,0)
 p.bubble=true
 r.move(p,-3)
 assert.equal(p.bubble,false)
 assert.equal(p.slowed,0)
 r.puddles.push(2,2,5)
 r.land(p,new Set())
 assert.equal(p.slowed,4)
 assert.equal(r.tile(2),'mud')
 assert.deepEqual(r.puddles,[5])
 r.turn=0
 r.play(6)
 assert.equal(p.x,4)
 assert.equal(p.slowed,0)
}

// Single Slow rules in development. Legacy scoring and stacking remain covered above.
{
 const setup=(ids,board={})=>new Race(ids,()=>0,undefined,{enabled:true},board,false,true)
 const r=setup([12,2,3,6,7,8])
 const [scorpion,other,away,dragon,shield,anchored]=r.players
 for(const p of [other,dragon,shield,anchored])p.x=5
 away.x=6
 shield.bubble=true
 anchored.grounded=true
 r.play(5)
 assert.deepEqual(r.players.map(p=>p.x),[5,3,6,1,5,5])
 assert(!shield.bubble)
 assert.equal(scorpion.stats.pushed,2)
 assert(r.players.every(p=>!p.slowed))
 const chain=setup([12,2],{3:'mud'})
 chain.players[1].x=5
 chain.play(5)
 assert.equal(chain.players[1].x,3)
 assert.equal(chain.players[1].slowed,2)
 for(const mud of [false,true]){
  const g=setup([2,3,7],mud?{4:'mud'}:{})
  const [target,first,last]=g.players
  target.x=4
  first.x=last.x=5
  for(const owner of [first,last]){
   owner.bag=['Honey']
   g.use(owner,0)
   assert.equal(owner.bag.length,0)
  }
  assert.deepEqual(g.puddles,[4])
  g.land(target,new Set())
  assert.equal(target.slowed,2)
  assert.equal(first.stats.hits,1)
  assert.equal(last.stats.hits,0)
  assert.deepEqual(g.puddles,[])
  g.dropHoney(first)
  g.land(target,new Set())
  assert.equal(target.slowed,2)
  assert.equal(first.stats.hits,1)
  g.play(1)
  assert.equal(target.x,5)
  assert.equal(target.slowed,0)
 }
 const blocked=setup([2,3],{4:'mud'})
 blocked.current.x=4
 blocked.current.bubble=true
 blocked.players[1].x=5
 blocked.dropHoney(blocked.players[1])
 blocked.land(blocked.current,new Set())
 assert(!blocked.current.bubble&&!blocked.current.slowed)
 assert.deepEqual(blocked.puddles,[])
}

// The server and browser both opt into these rules at startup.
{
 require('./race').enableWildRacers()
 const setup=(ids,board={})=>new Race(ids,()=>0,undefined,{enabled:true},board,false,true)
 const flight=setup([1,18,2])
 const [dog,bat,penguin]=flight.players
 bat.x=2
 flight.move(dog,7)
 assert.equal(bat.x,3) // One long pass is still one pass.
 flight.move(penguin,3)
 assert.equal(bat.x,3)
 flight.move(penguin,1)
 assert.equal(bat.x,3) // Leaving a tie is not an overtake.
 flight.move(dog,-6)
 dog.bag.push('Boost')
 flight.use(dog,0)
 assert.equal(bat.x,6) // The second pass makes Bat land on Dog, triggering Good Boy.
 assert.equal(dog.x,6)
 const guard=setup([3,17,2])
 guard.players[1].x=3
 guard.move(guard.current,4)
 assert.equal(guard.current.x,3)
 guard.move(guard.players[2],6)
 assert.equal(guard.players[2].x,5)
 guard.advance()
 guard.players[0].x=0
 guard.move(guard.players[0],6)
 assert.equal(guard.players[0].x,5)
 guard.players[0].x=3
 guard.move(guard.players[0],2)
 assert.equal(guard.players[0].x,5) // Leaving a tie costs nothing.
 const jump=setup([19,3,2],{2:-1,5:1})
 jump.players[1].x=2
 jump.players[2].x=5
 jump.move(jump.current,2)
 assert.equal(jump.current.x,4) // The backward tile leads to a plain tile, then Boost.
 assert.equal(jump.current.stats.used,1)
 {
  const frames=[]
  const r=new Race([19,2],()=>0,(_,f)=>frames.push(f),{enabled:false},{2:'box'})
  const p=r.current
  r.move(p,2) // Disabled boxes look and play like plain tiles.
  assert.equal(p.x,5)
  assert.equal(p.bag,undefined)
  assert.deepEqual(r.itemPool,[])
  assert.deepEqual(frames.filter(f=>f.pouch).map(f=>f.item),['Boost'])
  r.move(p,1)
  assert.equal(p.x,9)
  assert.equal(p.stats.used,2)
 }
 {
  const r=new Race([19,2],()=>0,undefined,{enabled:true,selected:['Feather']},{1:'box',2:'mud'})
  const p=r.current
  r.move(p,1)
  r.move(p,1)
  r.puddles.push(3)
  r.move(p,1)
  assert.equal(p.stats.used,0)
  r.move(p,1)
  assert.equal(p.x,5)
  assert.deepEqual(p.bag,['Feather'])
  r.move(p,-5)
  assert.equal(p.stats.used,1)
 }
 {
  const r=new Race([19,2],()=>0,undefined,{enabled:true,selected:['Bubble']},{})
  r.draw(r.current)
  r.use(r.current,0)
  assert.equal(r.current.stats.used,1)
  r.move(r.current,1)
  assert.equal(r.current.stats.used,1) // No usable item in the pool.
 }
 const cat=setup([16,1],{2:'mud',4:-1})
 cat.move(cat.current,2)
 assert.equal(cat.current.x,2)
 assert.equal(cat.current.slowed,2)
 cat.move(cat.current,2)
 assert.equal(cat.current.x,3) // Cat no longer skips hazards.
 const scare=setup([2,16,3])
 scare.players[1].x=4
 scare.move(scare.current,4) // Passing through and landing alongside do not count.
 assert.equal(scare.players[1].x,4)
 scare.players[2].bag.push('Boost')
 scare.use(scare.players[2],0)
 assert.equal(scare.players[1].x,6)
 scare.move(scare.current,1)
 assert.equal(scare.players[1].x,8)
 const chainCat=setup([2,16],{3:2,6:1})
 chainCat.players[1].x=4
 chainCat.play(3)
 assert.deepEqual(chainCat.players.map(p=>p.x),[5,7])
 const catFinish=setup([2,16])
 catFinish.players[1].x=18
 catFinish.players[0].x=15
 catFinish.play(2)
 assert.equal(catFinish.players[1].place,1)
 const seal=setup([7,1],{2:2})
 seal.move(seal.current,2)
 assert.equal(seal.current.x,4) // No extra slide just for landing on +2.
 const slide=setup([7,1,2])
 slide.players[1].x=3
 slide.players[2].x=2
 slide.play(4)
 assert.deepEqual(slide.players.map(p=>p.x),[6,3,1])
 const response=setup([7,9],{6:2})
 response.players[1].x=2
 response.play(4)
 assert.deepEqual(response.players.map(p=>p.x),[5,1]) // Slide to 6, tile to 8, then kick.
 const finish=setup([7,9])
 finish.current.x=14
 finish.players[1].x=16
 finish.play(3)
 assert.equal(finish.players[0].place,1)
 assert.equal(finish.players[1].stats.pushed,0)
 // Record actual playback positions so identical final totals cannot hide wrong timing.
 const ordered=(ids,positions,d,board={})=>{
  const events=[]
  const race=new Race(ids,()=>0,(_,frame)=>{
   if(frame.kind==='skill')events.push([frame.id,...race.players.map(p=>p.x)])
  },undefined,board,false,true)
  race.players.forEach((p,i)=>p.x=positions[i])
  race.play(d)
  return events
 }
 assert.deepEqual(ordered([7,9,18],[0,2,3],4),[[7,4,2,3],[18,6,1,3],[9,6,1,4]])
 assert.deepEqual(ordered([10,9,2],[0,2,3],4),[[10,4,2,3]])
 assert.deepEqual(ordered([7,2,16],[0,3,5],4),[[7,4,3,5],[16,6,2,5]])
 assert.deepEqual(ordered([12,5,2],[0,4,2],4),[[12,4,4,2],[5,4,2,2]])
 // A single move can pass Bat twice via chained tiles. Both flights wait.
 assert.deepEqual(ordered([3,18],[0,2],4,{4:-3,1:3}),[[18,4,2],[18,4,3]])
 const stampede=setup([10,9])
 stampede.players[1].x=2
 stampede.play(4)
 assert.deepEqual(stampede.players.map(p=>p.x),[5,3])
 for(const protection of ['bubble','grounded']){
  const blocked=setup([12,9])
  blocked.players[1].x=4
  blocked.players[1][protection]=true
  blocked.play(4)
  assert.deepEqual(blocked.players.map(p=>p.x),[4,4])
 }
 const hazard=setup([9,1],{4:-2})
 hazard.players[1].x=5
 hazard.play(4)
 assert.deepEqual(hazard.players.map(p=>p.x),[2,5])
 const kick=setup([9,1,2])
 kick.players[1].x=6
 kick.players[2].x=4
 kick.play(kick.roll())
 assert.deepEqual(kick.players.map(p=>p.x),[1,6,1])
 const pack=setup([10,2,3,9])
 pack.players[1].x=1
 pack.players[2].x=1
 pack.players[3].x=3
 pack.players[3].grounded=true
 pack.play(4)
 assert.deepEqual(pack.players.map(p=>p.x),[6,2,2,3])
 const friends=setup([2,1])
 friends.players[1].x=3
 friends.play(3)
 assert.deepEqual(friends.players.map(p=>p.x),[5,5])
 const splash=setup([8,13,20],{4:'mud'})
 splash.puddles.push(4)
 splash.current.bubble=true
 splash.play(4)
 assert.deepEqual(splash.players.map(p=>p.x),[7,1,0])
 assert.equal(splash.players[0].slowed,0)
 assert(splash.players[0].bubble)
 assert.deepEqual(splash.puddles,[])
 const bounce=setup([21,2],{2:-3})
 bounce.move(bounce.current,2)
 assert.equal(bounce.current.x,5)
 bounce.current.bag.push('Backstep')
 bounce.use(bounce.current,0)
 assert.equal(bounce.current.x,6)
 const snakeBounce=setup([21,2],{10:{to:4}})
 snakeBounce.move(snakeBounce.current,10)
 assert.equal(snakeBounce.current.x,16)
 const turtle=setup([14,21])
 assert.equal(turtle.roll(),1)
 turtle.current.turnMoves=2
 assert.equal(turtle.roll(),3)
 const armor=setup([12,21])
 armor.players[1].x=4
 armor.play(4)
 assert.deepEqual(armor.players.map(p=>p.x),[4,6])
 // A turn starts with one drop, including the opening turn.
 const trail=setup([20,2])
 assert.deepEqual(trail.puddles,[1])
 trail.play(4)
 assert.deepEqual(trail.puddles,[1])
 trail.play(4)
 assert.deepEqual(trail.puddles,[1,2])
 assert.deepEqual(trail.beeHoney,{1:20,2:20})
 const collect=setup([20,2])
 collect.play(1)
 assert.equal(collect.players[0].x,3)
 assert.equal(collect.players[0].slowed,0)
 assert.deepEqual(collect.beeHoney,{})
 for(const chance of [0,.49999,.5,.99999]){
  const results=[]
  const r=new Race([20,2],()=>0,(_,f)=>{if(f.kind==='gamble')results.push(f.fly)},undefined,{},false,true)
  r.play(4)
  r.random=()=>chance
  r.move(r.current,1)
  assert.deepEqual(results,[chance<.5])
  assert.equal(r.current.slowed,chance<.5?0:2)
  assert.equal(r.players[0].x,chance<.5?6:4)
  assert.deepEqual(r.puddles,[])
  assert.deepEqual(r.beeHoney,{})
 }
 const immune=setup([20,8])
 immune.play(4)
 immune.random=()=>{throw Error('Piglet should not flip a coin')}
 immune.move(immune.current,1)
 assert.deepEqual(immune.players.map(p=>p.x),[4,4])
 const mud=setup([20,2],{1:'mud'})
 mud.play(4)
 mud.move(mud.current,1)
 assert.equal(mud.current.slowed,2)
 assert.equal(mud.players[0].x,6)
 const shield=setup([20,2])
 shield.play(4)
 shield.random=()=>.5
 shield.current.bubble=true
 shield.move(shield.current,1)
 assert(!shield.current.slowed&&!shield.current.bubble)
 const normal=setup([20,2])
 normal.play(4)
 normal.dropHoney(normal.players[0])
 normal.move(normal.current,3)
 assert.equal(normal.current.slowed,2)
 assert.equal(normal.players[0].x,4)
 const full=setup([2,20])
 full.puddles=Array.from({length:18},(_,i)=>i+1)
 full.advance()
 assert.equal(full.beeDrop,undefined)
 assert.equal(full.puddles.length,18)
 for(const id of [1,7,8,9,13,16]){
  const r=setup([id,1])
  for(let i=1;i<=6;i++){
   r.random=()=>(i-.5)/6
   assert.equal(r.roll(),i)
  }
 }
}
