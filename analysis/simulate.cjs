// for n in 2 3 4 5 6; do node analysis/simulate.cjs "$n" 4; done | python3 analysis/report.py
// Arguments: player count and repeats of all ordered lineups of the seven racers.
const {Race,racers,classicBoard,snakesBoard}=require('../race')
const {Series,ROUNDS}=require('../series')
const assert=require('node:assert/strict')
const n=Number(process.argv[2]), repeats=Number(process.argv[3]||4)
assert(n>=2&&n<=6&&Number.isInteger(n)&&Number.isInteger(repeats)&&repeats>0)
const ids=racers.map((_,i)=>i)
function permutations(a){
 if(!a.length)return [[]]
 return a.flatMap(id=>permutations(a.filter(x=>x!==id)).map(rest=>[id,...rest]))
}
const orders=permutations(ids)
function rng(seed){
 return ()=>{
  seed=(seed+0x6D2B79F5)|0
  let t=Math.imul(seed^(seed>>>15),1|seed)
  t^=t+Math.imul(t^(t>>>7),61|t)
  return ((t^(t>>>14))>>>0)/4294967296
 }
}
function simulate(board,enabled,duplicates=false){
 const random=rng(31337+n),pick=rng(10101+n)
 const rows=racers.map(([name])=>({name,count:0,wins:0,points:0,firsts:0,leaps:0,uses:0,dizzyLoss:0}))
 const seats=Array(n).fill(0)
 const games=orders.length*repeats
 let tied=0,stalled=0
 nextSeries:for(let i=0;i<games;i++){
  const roster=orders[i%orders.length].slice(0,n).map((character,id)=>({id,character:duplicates?Math.floor(pick()*ids.length):character}))
  const series=new Series(roster.map(p=>p.id),ROUNDS)
  for(let round=0;round<ROUNDS;round++){
   const g=new Race(roster,random,undefined,{enabled},board)
   let steps=0
   while(!g.over){
    if(++steps>1000){
     if(!stalled)console.error('First timeout',n,i,g.players.map(p=>[p.name,p.x,p.place]),g.current.name)
     stalled++
     continue nextSeries
    }
    const p=g.current,slot=g.botItem(p)
    if(slot<0)g.play(g.botMove())
    else{
     g.use(p,slot)
     if(!g.over&&p.place)g.advance()
    }
   }
   assert(series.record(g))
   roster.push(roster.shift())
  }
  const results=series.results()
  const winners=results.filter(q=>q.rank===1).length
  if(winners>1)tied++
  for(const q of results){
   const row=rows[q.character],win=q.rank===1?1/winners:0
   row.count++;row.wins+=win;row.points+=q.total
   row.firsts+=q.stats.wins;row.leaps+=q.stats.leaps;row.uses+=q.stats.used;row.dizzyLoss+=q.stats.dizzyLoss
   seats[q.id]+=win
  }
 }
 assert(Math.abs(rows.reduce((a,r)=>a+r.wins,0)-(games-stalled))<1e-5)
 assert.equal(rows.reduce((a,r)=>a+r.firsts,0),(games-stalled)*ROUNDS)
 if(!duplicates&&!stalled)assert(rows.every(r=>r.count===games*n/ids.length))
 return {n,board:board===classicBoard?'Classic':'Snakes & Ladders',enabled,duplicates,games,stalled,tied,seats,rows}
}
for(const board of [classicBoard,snakesBoard]){
 for(const enabled of [true,false])console.log(JSON.stringify(simulate(board,enabled)))
}
if(n===6)for(const enabled of [true,false])console.log(JSON.stringify(simulate(classicBoard,enabled,true)))
