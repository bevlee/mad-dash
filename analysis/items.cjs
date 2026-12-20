// node analysis/items.cjs 4 1000 > analysis/items-4.json
const {Race,racers,itemNames,classicBoard}=require('../race')
const {ROUNDS}=require('../series')
const assert=require('node:assert/strict')
const n=Number(process.argv[2]),blocks=Number(process.argv[3]||1000)
assert(Number.isInteger(n)&&n>=2&&n<=6&&Number.isInteger(blocks)&&blocks>0)
const old=['Dizzy Leader','Boost','Power up','Banana','Cleanse','Grounded','Catch up']
function rng(seed){
 return ()=>{
  seed=(seed+0x6D2B79F5)|0
  let t=Math.imul(seed^(seed>>>15),1|seed)
  t^=t+Math.imul(t^(t>>>7),61|t)
  return ((t^(t>>>14))>>>0)/4294967296
 }
}
const pool=[old,itemNames]
const result=pool.map(selected=>({selected,uses:{},rows:racers.map(([name])=>({name,wins:0,points:0,count:0}))}))
const size=racers.length
let pick=rng(1234+n)
for(let block=0;block<blocks;block++){
 if(n!==2&&block%250===0)pick=rng(1234+n+block*100)
 const order=racers.map((_,i)=>i)
 for(let i=size-1;i>0;i--){const j=Math.floor(pick()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 // Each character occupies every starting seat once per shuffled block.
 for(let offset=0;offset<size;offset++)for(const run of result){
  const roster=Array.from({length:n},(_,id)=>({id,character:order[(offset+id)%size]}))
  const totals=Array(n).fill(0)
  for(let round=0;round<ROUNDS;round++){
   const seed=((((block*size+offset)*ROUNDS+round)*31+n)*2654435761)>>>0
   const g=new Race(roster,rng(seed),undefined,{enabled:true,selected:run.selected},classicBoard)
   let steps=0
   while(!g.over){
    assert(++steps<1000)
    const p=g.current,slot=g.botItem(p)
    if(slot<0)g.play(g.botMove())
    else{
     const item=p.bag[slot]
     run.uses[item]=(run.uses[item]||0)+1
     g.use(p,slot)
     if(!g.over&&p.place)g.advance()
    }
   }
   for(const p of g.standings())totals[p.id]+=Math.round(p.score*60)
   roster.push(roster.shift())
  }
  const best=Math.max(...totals),tied=totals.filter(x=>x===best).length
  for(const {id,character} of roster){
   const row=run.rows[character]
   row.count++
   row.points+=totals[id]/60
   if(totals[id]===best)row.wins+=1/tied
  }
 }
}
for(const run of result){
 assert(run.rows.every(row=>row.count===blocks*n))
 assert(Math.abs(run.rows.reduce((s,r)=>s+r.wins,0)-blocks*size)<1e-5)
}
console.log(JSON.stringify({n,games:blocks*size,result}))
