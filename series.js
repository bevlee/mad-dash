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
  const rows=race.standings().map(({id,character,name,rank,score,stats,x})=>({id,character,name,rank,score,stats:{...stats,oneShort:Number(x===19)}}))
  if(rows.length!==this.ids.length||rows.some(p=>!this.ids.includes(p.id)))throw Error('Roster changed')
  this.rounds.push({race,rows})
  return true
 }
 results(credited=this.ids.length){
  const cut=this.ids.length-credited
  const players=this.ids.map(id=>{
   const stats={wins:0},scores=[],ranks=[],recordRounds={}
   let total=0
   this.rounds.forEach(({rows},i)=>{
    const index=rows.findIndex(p=>p.id===id),p=rows[index]
    if(i<this.rounds.length-1||index>=cut)total+=p.score
    scores.push(p.score);ranks.push(p.rank)
    if(p.rank===1)stats.wins++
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
   // One sixtieth covers every split for fields of two to six racers.
   const {character,name}=this.rounds[0].rows.find(p=>p.id===id)
   return {id,character,name,total:Math.round(total*60)/60,scores,ranks,stats,recordRounds}
  }).sort((a,b)=>b.total-a.total)
  return players.map(p=>({...p,rank:1+players.findIndex(q=>q.total===p.total)}))
 }
}
const countText=(n,unit)=>n+' '+unit+(n===1?'':'s')
const tiles=n=>countText(n,'tile')
const times=n=>n===1?'once':n===2?'twice':n+' times'
const awards=[
 // Key, title, description, minimum qualifying value, preference.
 ['maxChain','Chaos Theory',n=>'Chained '+n+' effects from one move',2,90],
 ['maxGain','Comeback Kid',n=>'Gained '+countText(n,'place')+' in one turn',2,84],
 ['maxTargets','Collateral Damage',n=>'Affected '+n+' other racers in one turn',2,81],
 ['maxForward','Speed Demon',n=>'Moved forward '+tiles(n)+' in one turn',1,80],
 ['maxBack','Back to Square One',n=>'Moved back '+tiles(n)+' in one turn',1,78],
 ['noProgress','Going Nowhere',n=>'Travelled '+tiles(n)+' in one turn and ended where they started',2,89],
 ['oneShort','So Close',n=>'Ended '+countText(n,'round')+' one tile short of the finish',1,84],
 ['ones','Low Roller',n=>'Rolled a 1 '+times(n),1,78],
 ['sixes','High Roller',n=>'Rolled a 6 '+times(n),1,78],
 ['badTiles','Bad Day',n=>'Hit a backward or Dizzy tile '+times(n),1,64],
 ['pulled','Helping Hand',n=>'Pulled other racers forward '+tiles(n),1,74],
 ['pushed','Public Enemy',n=>'Pushed other racers back '+tiles(n),1,80],
 ['hits','Troublemaker',n=>'Made opponents dizzy '+times(n),1,82],
 ['forcedBack','Punching Bag',n=>'Got pushed back '+tiles(n)+' by other racers',1,68],
 ['targeted','Everyone Hates Me',n=>'Other racers pushed them or made them dizzy '+times(n),2,69],
 ['dizzyHits','Seeing Stars',n=>'Got dizzy '+times(n),1,72],
 ['dizzyLoss','Wobbly Wheels',n=>'Lost '+countText(n,'tile')+' to Dizzy',1,65],
 ['leaps','Leap of Faith',n=>'Leapt over another racer '+times(n),1,75],
 ['forward','Trailblazer',n=>'Travelled '+tiles(n)+' forward',1,34],
 ['back','Bumpy Ride',n=>'Travelled '+tiles(n)+' backward',1,35],
 ['cleanses','Quick Recovery',n=>'Cleared Dizzy '+times(n),1,57],
 ['used','Gadget Fan',n=>'Used '+countText(n,'item'),1,46],
 ['pickups','Treasure Hunter',n=>'Collected '+countText(n,'item'),1,45],
 ['wins','First Across',n=>'Won '+countText(n,'race'),1,40]
]
function highlights(players){
 const records=players.map(()=>[])
 // One bit per racer. Each title can be assigned once. Keep the highest
 // scoring assignment for each subset so earlier racers can't monopolise ties.
 let plans=new Map([[0,{score:0,picks:[]}]])
 function offer(title,candidates){
  const next=new Map(plans)
  for(const [mask,plan] of plans){
   for(const {i,weight,...award} of candidates){
    const bit=1<<i
    if(mask&bit)continue
    const key=mask|bit,score=plan.score+weight
    if(score<=(next.get(key)?.score??-1))continue
    const picks=plan.picks.slice()
    picks[i]={title,...award}
    next.set(key,{score,picks})
   }
  }
  plans=next
 }
 function record(title,values,describe,priority,lowest=false,key){
  const valid=values.filter(Number.isFinite)
  if(!valid.length)return
  const n=lowest?Math.min(...valid):Math.max(...valid)
  const tied=values.filter(v=>v===n).length>1
  offer(title,players.flatMap((p,i)=>{
   if(values[i]!==n)return []
   const round=p.recordRounds?.[key]
   const detail=describe(n,p)+(round?' · Round '+round:'')
   records[i].push({title,detail,tied})
   return [{i,n,detail,tied,weight:1000+priority+(tied?0:20)}]
  }))
 }
 for(const [key,title,describe,min,priority] of awards){
  record(title,players.map(p=>p.stats[key]>=min?p.stats[key]:null),describe,priority,false,key)
 }
 const averages=players.map(p=>p.stats.rolls>=3?p.stats.rollSum/p.stats.rolls:null)
 if(new Set(averages.filter(Number.isFinite)).size>1){
  for(const [title,low] of [['Cursed',true],['Blessed',false]]){
   record(title,averages,(n,p)=>(low?'Lowest':'Highest')+' average of '+n.toFixed(2)+' across '+p.stats.rolls+' rolls',74,low)
  }
 }
 record('Photo Finish',players.map(p=>p.stats.finishGap<=3?p.stats.finishGap:null),
  n=>'Just '+tiles(n)+' away when the winner crossed',77,true,'finishGap')

 // Personal milestones never claim a series lead. These also cover identical races.
 function personal(title,describe,weight){
  offer(title,players.map((p,i)=>({i,personal:true,detail:describe(p),weight})))
 }
 personal('Best Finish',p=>{
  const rank=Math.min(...p.ranks)
  return 'Placed #'+rank+' in round '+(p.ranks.indexOf(rank)+1)
 },18)
 personal('Big Payday',p=>'Earned '+countText(+Math.max(...p.scores).toFixed(2),'point')+' in a single round',16)
 personal('Opening Act',p=>'Started the series with a #'+p.ranks[0]+' finish',12)
 personal('Final Flourish',p=>'Finished the last race in place #'+p.ranks.at(-1),14)
 personal('Point Collector',p=>'Banked '+countText(+p.scores.reduce((a,b)=>a+b,0).toFixed(2),'point')+' overall',10)
 personal('Staying Power',p=>'Completed '+countText(p.ranks.length,'round'),5)
 const {picks}=plans.get((1<<players.length)-1)
 return players.map((p,i)=>({...p,best:[picks[i]],records:records[i]}))
}
if(typeof module!=='undefined')module.exports={Series,highlights,ROUNDS}
