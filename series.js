const ROUNDS=3
const peaks=new Set(['maxForward','maxBack','maxGain','maxTargets','maxChain','noProgress'])
// Races are snapshots. Replaying a tally never writes to a player's score.
class Series{
 constructor(ids,limit){
  this.ids=[...ids]
  this.limit=limit
  this.rounds=[]
 }
 get complete(){return this.rounds.length===this.limit}
 record(race){
  if(!race.over||this.complete||this.rounds.some(r=>r.race===race))return false
  const rows=race.standings().map(({id,character,name,rank,score,stats,x})=>({id,character,name,rank,score,stats:{...stats,finishes:Number(x===(race.finish??20)),oneShort:Number(x===(race.finish??20)-1)}}))
  if(rows.length!==this.ids.length||rows.some(p=>!this.ids.includes(p.id)))throw Error('Roster changed')
  this.rounds.push({race,rows})
  return true
 }
 results(credited=this.ids.length){
  const cut=this.ids.length-credited
  const players=this.ids.map(id=>{
   const stats={wins:0,longestRace:0},scores=[],ranks=[],recordRounds={}
   let total=0
   this.rounds.forEach(({rows},i)=>{
    const index=rows.findIndex(p=>p.id===id),p=rows[index]
    if(i<this.rounds.length-1||index>=cut)total+=p.score
    scores.push(p.score);ranks.push(p.rank)
    if(p.rank===1)stats.wins++
    const distance=p.stats.forward+p.stats.back
    if(p.stats.finishes&&distance>stats.longestRace){
     stats.longestRace=distance
     recordRounds.longestRace=i+1
    }
    for(const [k,v] of Object.entries(p.stats)){
     if(peaks.has(k)||k==='finishGap'){
      const better=k==='finishGap'?v<stats[k]:v>stats[k]
      if(stats[k]===undefined||better){
       stats[k]=v
       recordRounds[k]=i+1
      }
     }else stats[k]=(stats[k]||0)+v
    }
   })
   // 2520 is divisible by every possible tie size from 1 to 10.
   const {character,name}=this.rounds[0].rows.find(p=>p.id===id)
   return {id,character,name,total:Math.round(total*2520)/2520,scores,ranks,stats,recordRounds}
  }).sort((a,b)=>b.total-a.total)
  return players.map(p=>({...p,rank:1+players.findIndex(q=>q.total===p.total)}))
 }
}
const countText=(n,unit)=>n+' '+unit+(n===1?'':'s')
const tiles=n=>countText(n,'tile')
const times=n=>n===1?'once':n===2?'twice':n+' times'
// First eligible title takes precedence. Counts fill in the story, never boost its rank.
const moments=[
 ['improved','Finding a Rhythm',(_,p)=>'Improved every round, from '+p.ranks.map(r=>'#'+r).join(' to '),1],
 ['longestRace','The Scenic Route',n=>'Travelled '+tiles(n)+' to finish a race',30],
 ['maxChain','Chaos Theory',n=>'Chained '+n+' effects from one move',3],
 ['noProgress','Round Trip',n=>'Travelled '+tiles(n)+' in one turn and ended where they started',6],
 ['steady','Like Clockwork',(_,p)=>'Placed #'+p.ranks[0]+' in all '+p.ranks.length+' rounds',1],
 ['finishGap','Photo Finish',n=>'Just '+tiles(n)+' away when the winner crossed',1,1],
 ['maxGain','Moving Up',n=>'Overtook '+countText(n,'player')+' in one turn',4],
 ['oneShort','So Close',n=>'Ended '+countText(n,'round')+' one tile short of the finish',1],
 ['hits','Troublemaker',n=>'Made opponents dizzy '+times(n),2],
 ['maxTargets','Collateral Damage',n=>'Affected '+n+' other racers in one turn',2],
 ['maxForward','Speed Demon',n=>'Moved forward '+tiles(n)+' in one turn',10],
 ['pushed','Public Enemy',n=>'Pushed other players back '+times(n),2],
 ['average','Small Steps',(n,p)=>'Averaged '+n.toFixed(2)+' across '+p.stats.rolls+' rolls',1,2.5],
 ['average','On a Roll',(n,p)=>'Averaged '+n.toFixed(2)+' across '+p.stats.rolls+' rolls',4.5],
 ['maxBack','In Reverse',n=>'Moved back '+tiles(n)+' in one turn',3],
 ['ones','Low Roller',n=>'Rolled a 1 '+times(n),2],
 ['sixes','High Roller',n=>'Rolled a 6 '+times(n),2],
 ['leaps','Leap of Faith',n=>'Leapt over another racer '+times(n),1],
 ['pulled','Helping Hand',n=>'Pulled other racers forward '+tiles(n),1],
 ['dizzyHits','Seeing Stars',n=>'Got dizzy '+times(n),1],
 ['targeted','Centre of Attention',n=>'Other racers pushed them or made them dizzy '+times(n),2],
 ['forcedBack','Against the Current',n=>'Got pushed back by other players '+times(n),1],
 ['dizzyLoss','Wobbly Wheels',n=>'Lost '+countText(n,'tile')+' to Dizzy',1],
 ['badTiles','Obstacle Course',n=>'Hit a backward or Dizzy tile '+times(n),1],
 ['cleanses','Quick Recovery',n=>'Cleared Dizzy '+times(n),1],
 ['used','Fully Equipped',n=>'Used '+countText(n,'item'),1],
 ['pickups','Treasure Hunter',n=>'Collected '+countText(n,'item'),1],
 ['wins','Across the Line',n=>'Won '+countText(n,'race'),1],
 ['back','Bumpy Ride',n=>'Travelled '+tiles(n)+' backward',1],
 ['forward','Trailblazer',n=>'Travelled '+tiles(n)+' forward',1],
]
function highlights(players){
 // Keep the best assignment for each subset of up to ten players. Each bit
 // represents a title in list order, so later titles cannot outweigh an earlier one.
 let plans=new Map([[0,{priority:0n,picks:[]}]])
 function offer(title,details,personal=false){
  const next=new Map()
  for(const [mask,{priority,picks}] of plans){
   const skipped=priority<<1n
   if(!next.has(mask)||next.get(mask).priority<skipped)next.set(mask,{priority:skipped,picks})
   details.forEach((detail,i)=>{
    const bit=1<<i,key=mask|bit
    if(!detail||(mask&bit)||next.get(key)?.priority>=skipped+1n)return
    const copy=picks.slice()
    copy[i]={title,detail,personal}
    next.set(key,{priority:skipped+1n,picks:copy})
   })
  }
  plans=next
 }
 const values=players.map(({stats,ranks})=>({
  ...stats,
  improved:Number(ranks.length>=3&&ranks.every((r,i)=>!i||r<ranks[i-1])),
  steady:Number(ranks.length>=3&&new Set(ranks).size===1),
  average:stats.rolls>=3?stats.rollSum/stats.rolls:undefined
 }))
 for(const [key,title,describe,min,max=Infinity] of moments){
  const details=players.map((p,i)=>{
   const n=values[i][key],round=p.recordRounds?.[key]
   if(n>=min&&n<=max)return describe(n,p)+(round?' · Round '+round:'')
  })
  if(details.some(Boolean))offer(title,details)
 }

 // Compare actual finishes, since everyone participates in the same rounds.
 const finishes=players.map(p=>p.stats.finishes||0)
 const most=Math.max(...finishes)
 if(most>Math.min(...finishes)){
  const tied=finishes.filter(n=>n===most).length>1
  offer('Finish Line Regular',finishes.map(n=>n===most&&
   'Crossed the finish line in '+countText(n,'round')+(tied?', tied for most in the room':', more than anyone else')),true)
 }
 function backup(title,describe){offer(title,players.map(describe),true)}
 backup('Best Finish',p=>{
  const rank=Math.min(...p.ranks)
  return 'Placed #'+rank+' in round '+(p.ranks.indexOf(rank)+1)
 })
 const total=p=>p.scores.reduce((a,b)=>a+b,0)
 const best=Math.max(...players.map(total))
 backup('Chasing the Lead',p=>{
  const gap=+(best-total(p)).toFixed(2)
  return gap>0?'Finished '+countText(gap,'point')+' behind the leader':'Finished at the top of the standings'
 })
 backup('Opening Act',p=>'Started with a #'+p.ranks[0]+' finish out of '+players.length)
 backup('Final Flourish',p=>'Finished #'+p.ranks.at(-1)+' out of '+players.length+' in the last race')
 backup('In the Mix',p=>'Had '+countText(Math.min(...p.ranks)-1,'player')+' ahead at their best finish')
 backup('Round by Round',p=>'Placed '+p.ranks.map(r=>'#'+r).join(' → '))
 // Ensure a unique highlight even for ten identical, uneventful records.
 if(!plans.has((1<<players.length)-1)){
  backup('Points Haul',p=>'Earned '+countText(+total(p).toFixed(2),'point')+' overall')
  backup('Peak Score',p=>'Scored '+countText(+Math.max(...p.scores).toFixed(2),'point')+' in their best round')
  backup('Starting Line',p=>'Earned '+countText(+p.scores[0].toFixed(2),'point')+' in the first round')
  backup('Home Stretch',p=>'Earned '+countText(+p.scores.at(-1).toFixed(2),'point')+' in the final round')
 }
 const {picks}=plans.get((1<<players.length)-1)
 return players.map((p,i)=>({...p,award:picks[i]}))
}
if(typeof module!=='undefined')module.exports={Series,highlights,ROUNDS}
