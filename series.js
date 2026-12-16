const ROUNDS=3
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
  const rows=race.standings().map(({id,character,name,rank,score,stats})=>({id,character,name,rank,score,stats:{...stats}}))
  if(rows.length!==this.ids.length||rows.some(p=>!this.ids.includes(p.id)))throw Error('Roster changed')
  this.rounds.push({race,rows})
  return true
 }
 results(credited=this.ids.length){
  const cut=this.ids.length-credited
  const players=this.ids.map(id=>{
   const stats={wins:0},scores=[],ranks=[]
   let total=0
   this.rounds.forEach(({rows},i)=>{
    const index=rows.findIndex(p=>p.id===id),p=rows[index]
    if(i<this.rounds.length-1||index>=cut)total+=p.score
    scores.push(p.score);ranks.push(p.rank)
    if(p.rank===1)stats.wins++
    for(const [k,v] of Object.entries(p.stats))stats[k]=(stats[k]||0)+v
   })
   // One sixtieth covers every split for fields of two to six racers.
   const {character,name}=this.rounds[0].rows.find(p=>p.id===id)
   return {id,character,name,total:Math.round(total*60)/60,scores,ranks,stats}
  }).sort((a,b)=>b.total-a.total)
  return players.map(p=>({...p,rank:1+players.findIndex(q=>q.total===p.total)}))
 }
}
const awards=[
 ['ones','Low Roller','Rolled a 1','time'],
 ['sixes','High Roller','Rolled a 6','time'],
 ['pulled','Helping hand','Moved other racers forward','tile'],
 ['pushed','Push master','Sent other racers backward','tile'],
 ['stuns','Most disrupted','Got stunned','time'],
 ['hits','Leader catcher','Stunned the leader','time'],
 ['forward','Trailblazer','Travelled forward','tile'],
 ['back','Bumpy ride','Travelled backward','tile'],
 ['leaps','Leap of faith','Leapt over another racer','time'],
 ['cleanses','Quick recovery','Cleared a stun','time'],
 ['used','Gadget fan','Used items','time'],
 ['pickups','Treasure hunter','Picked up items','time'],
 ['wins','First across','Won a race','time']
]
function highlights(players){
 const eligible=players.filter(p=>p.stats.rolls>=3)
 const average=p=>p.stats.rollSum/p.stats.rolls
 const lowest=Math.min(...eligible.map(average))
 const unlucky=eligible.filter(p=>average(p)===lowest)
 return players.map(p=>{
  const best=awards.flatMap(([key,title,label,unit])=>{
   const n=p.stats[key]
   if(!n||players.some(q=>q.stats[key]>n))return []
   const tied=players.filter(q=>q.stats[key]===n).length>1
   return [{title,label,unit,n,tied}]
  })
  if(eligible.length>1&&unlucky.includes(p)){
   best.push({title:'Cold Dice',label:'Lowest average',detail:lowest.toFixed(2)+' across '+p.stats.rolls+' rolls',tied:unlucky.length>1})
  }
  if(!best.length){
   const bestRank=Math.min(...p.ranks)
   const i=p.ranks.indexOf(bestRank)
   best.push({title:'Best finish',label:'Round '+(i+1)+' · #'+bestRank,unit:'point',n:+p.scores[i].toFixed(2),personal:true})
  }
  return {...p,best}
 })
}
if(typeof module!=='undefined')module.exports={Series,highlights,ROUNDS}
